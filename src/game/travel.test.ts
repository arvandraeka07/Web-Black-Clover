import { describe, expect, it } from 'vitest';
import { MONTHLY_EVENTS, SQUADS, WORLD_KINGDOMS, WORLD_LOCATIONS, getLocation, getMission, getMonthlyEvent } from '../data';
import type { CharacterInput, GameState } from '../types/game';
import { createNewGame } from './reducer';
import { missionLockReason, pickMonthlyEvent, requirementLabels } from './actions';
import {
  CROSS_KINGDOM_AP,
  DANGER_LABELS,
  gateChecklist,
  hasVisited,
  localActivities,
  localMissions,
  locationName,
  locationsOfKingdom,
  pickTravelEvent,
  travel,
  travelApCost,
  travelLockReason,
} from './travel';

const INPUT: CharacterInput = {
  name: 'Arka',
  gender: 'male',
  appearance: { hairColor: '#2b1846', skinColor: '#e8c39e', eyeColor: '#4a2b74', hairStyle: 'short' },
  nature: 'brave',
  origin: 'commoner',
  attribute: 'fire',
};

function life(overrides: Partial<GameState> = {}): GameState {
  const base = createNewGame(INPUT, 5, '2026-01-01T00:00:00.000Z');
  return {
    ...base,
    phase: 'dashboard',
    character: { ...base.character, age: 16, squad: 'black-bulls', rank: 'Junior Kelas 5' },
    ...overrides,
  };
}

function withYul(state: GameState, yul: number): GameState {
  return { ...state, character: { ...state.character, stats: { ...state.character.stats, yul } } };
}

describe('peta dunia', () => {
  it('memuat 4 kerajaan dan minimal 8 lokasi', () => {
    expect(WORLD_KINGDOMS.map((k) => k.id)).toEqual(['clover', 'diamond', 'heart', 'spade']);
    expect(WORLD_LOCATIONS.length).toBeGreaterThanOrEqual(8);
    for (const loc of WORLD_LOCATIONS) {
      expect(WORLD_KINGDOMS.some((k) => k.id === loc.kingdom)).toBe(true);
      expect(loc.biaya.yul).toBeGreaterThanOrEqual(0);
    }
  });

  it('setiap lokasi bisa dirujuk aktivitas/misi lokalnya', () => {
    for (const loc of WORLD_LOCATIONS) {
      for (const id of loc.misiLokal ?? []) {
        expect(getLocation(loc.id)).toBeTruthy();
        expect(id.length).toBeGreaterThan(0);
      }
    }
  });

  it(' Desa Hage adalah lokasi awal dan gratis', () => {
    expect(getLocation('hage')?.biaya.yul).toBe(0);
    expect(locationName('hage')).toBe('Desa Hage');
    expect(locationName('tidak-ada')).toBe('tidak-ada');
  });

  it('minimal satu lokasi terkunci dengan alasan jelas', () => {
    const locked = WORLD_LOCATIONS.filter((l) => l.gerbang);
    expect(locked.length).toBeGreaterThanOrEqual(1);
    const state = life();
    // Cari lokasi yang benar-benar belum lolos gerbang pada state awal.
    const blocked = locked.find((l) => gateChecklist(state, l).some((item) => !item.met));
    expect(blocked).toBeTruthy();
    const reason = travelLockReason(state, blocked!.id);
    expect(reason).toContain('Terkunci');
    const failed = gateChecklist(state, blocked!).filter((item) => !item.met);
    expect(reason).toContain(failed[0]!.label);
  });

  it('locationsOfKingdom hanya mengembalikan lokasi kerajaan itu', () => {
    const clover = locationsOfKingdom('clover');
    expect(clover.length).toBeGreaterThan(0);
    expect(clover.every((l) => l.kingdom === 'clover')).toBe(true);
    expect(locationsOfKingdom('spade')).toHaveLength(1);
  });
});

describe('gerbang lokasi', () => {
  it('gateChecklist mencatat setiap syarat beserta statusnya', () => {
    const def = getLocation('markas-black-bulls')!;
    const withoutSquad = { ...life(), character: { ...life().character, squad: null } } as GameState;
    const failed = gateChecklist(withoutSquad, def);
    expect(failed).toHaveLength(1);
    expect(failed[0]!.met).toBe(false);

    const withSquad = gateChecklist(life(), def);
    expect(withSquad[0]!.met).toBe(true);
  });

  it('lokasi tanpa gerbang punya checklist kosong', () => {
    expect(gateChecklist(life(), getLocation('hage')!)).toEqual([]);
  });

  it('gerbang reputasi, misi, dan izin diperiksa terpisah', () => {
    const def = getLocation('hutan-penyihir')!;
    const state = life();
    const items = gateChecklist(state, def);
    const labels = items.map((i) => i.label);
    expect(labels.some((l) => l.startsWith('Pangkat'))).toBe(true);
    expect(labels.some((l) => l.startsWith('Izin'))).toBe(true);
  });
});

describe('biaya & perjalanan', () => {
  it('perjalanan dalam kerajaan yang sama tidak memakai AP', () => {
    const state = life();
    expect(travelApCost(state, getLocation('menara-grimoire')!)).toBe(0);
  });

  it('menyeberang kerajaan memakai AP (bawaan 1)', () => {
    const state = life();
    const def = getLocation('benteng-diamond')!;
    expect(travelApCost(state, def)).toBe(def.biaya.ap ?? CROSS_KINGDOM_AP);
    expect(travelApCost(state, def)).toBeGreaterThanOrEqual(1);
  });

  it('Yul kurang menolak perjalanan', () => {
    const state = withYul(life(), 0);
    expect(travelLockReason(state, 'menara-grimoire')).toContain('Yul');
  });

  it('AP habis menolak perjalanan antar-kerajaan', () => {
    const base = withYul(life(), 9999);
    const state: GameState = { ...base, actions: { ...base.actions, ap: 0 } };
    const reason = travelLockReason(state, 'benteng-diamond');
    expect(reason).not.toBeNull();
  });

  it('gerbang belum terpenuhi menolak perjalanan', () => {
    const noSquad: GameState = { ...life(), character: { ...life().character, squad: null } };
    const reason = travelLockReason(noSquad, 'markas-black-bulls');
    expect(reason).toContain('pasukan');
  });

  it('tidak bisa pergi ke lokasi yang sama', () => {
    expect(travelLockReason(life(), 'hage')).toContain('sudah berada');
  });

  it('travel memotong Yul, memindahkan lokasi, mencatat kunjungan dan jurnal', () => {
    const state = withYul(life(), 100);
    const before = state.character.stats.yul;
    const next = travel(state, 'menara-grimoire');
    expect(next.world.locationId).toBe('menara-grimoire');
    expect(next.character.stats.yul).toBe(before - getLocation('menara-grimoire')!.biaya.yul);
    expect(next.world.visitedLocations).toContain('menara-grimoire');
    expect(next.world.visitedLocations).toContain('hage');
    const last = next.journal[next.journal.length - 1]!;
    expect(last.yang).toBe('Perjalanan');
    expect(last.judul).toContain('Menara Grimoire');
    expect(hasVisited(next, 'menara-grimoire')).toBe(true);
  });

  it('travel antar-kerajaan memotong AP dan tidak lompati bulan', () => {
    const base = withYul(life(), 9999);
    const state: GameState = {
      ...base,
      character: { ...base.character, rank: 'Wizard King' },
      actions: { ...base.actions, ap: 3, missionsDone: 50 },
    };
    state.character.stats.reputation = 300;
    const next = travel(state, 'benteng-diamond');
    expect(next.world.locationId).toBe('benteng-diamond');
    expect(next.actions.ap).toBeLessThan(3);
    expect(next.actions.month).toBe(state.actions.month);
    expect(next.actions.year).toBe(state.actions.year);
  });

  it('travel yang terkunci mengembalikan state yang sama', () => {
    const state = life();
    expect(travel(state, 'istana-spade')).toBe(state);
  });

  it('kunjungan tidak dobel', () => {
    const state = withYul(life(), 500);
    const once = travel(state, 'menara-grimoire');
    const twice = travel({ ...once, world: { ...once.world, locationId: 'akademi' } }, 'menara-grimoire');
    expect(twice.world.visitedLocations.filter((id) => id === 'menara-grimoire')).toHaveLength(1);
  });
});

describe('isi lokasi', () => {
  it('misi & aktivitas lokal dibaca dari data lokasi', () => {
    const def = getLocation('markas-black-bulls')!;
    expect(localMissions(def).map((m) => m.id)).toContain('latihan-bersama-asta');
    expect(localActivities(getLocation('hage')!).map((a) => a.id)).toContain('bantu-warga');
    expect(localMissions(undefined)).toEqual([]);
    expect(localActivities(undefined)).toEqual([]);
  });

  it('misi mematikan baru tampil di lokasi yang tercantum pada daftar lokasinya', () => {
    const reruntuhan = localMissions(getLocation('reruntuhan-kuno')!).map((m) => m.id);
    expect(reruntuhan).toContain('golem-batu-reruntuhan');
    expect(reruntuhan).toContain('arwah-kabut-reruntuhan');
    expect(localMissions(getLocation('pelabuhan-raque')!).map((m) => m.id)).toContain('bandit-jalanan-pelabuhan');
    expect(localMissions(getLocation('hutan-penyihir')!).map((m) => m.id)).toContain('serigala-abu-hutan');
    for (const loc of WORLD_LOCATIONS) {
      const ids = localMissions(loc).map((m) => m.id);
      expect(new Set(ids).size, loc.id).toBe(ids.length);
    }
  });

  it('label bahaya tersedia untuk setiap tingkat', () => {
    expect(DANGER_LABELS.aman).toBe('Aman');
    expect(DANGER_LABELS.tinggi).toBe('Bahaya tinggi');
  });
});

describe('Tahap 15 — encounter perjalanan', () => {
  it('travel memicu peristiwa perjalanan (perjalanan: true) bila belum ada peristiwa tertunda', () => {
    const state = withYul(life(), 100);
    const next = travel(state, 'menara-grimoire');
    expect(typeof next.actions.pendingEventId).toBe('string');
    const ev = getMonthlyEvent(next.actions.pendingEventId!)!;
    expect(ev.perjalanan).toBe(true);
    expect(next.flags.monthlyLastEventId).toBe(ev.id);
    // Jurnal perjalanan tetap menjadi entri terakhir; peristiwa dicatat saat dijawab.
    expect(next.journal[next.journal.length - 1]!.yang).toBe('Perjalanan');
  });

  it('travel tidak menimpa peristiwa yang sudah menunggu', () => {
    const base = withYul(life(), 100);
    const s: GameState = { ...base, actions: { ...base.actions, pendingEventId: 'pasar-pagi' } };
    const next = travel(s, 'menara-grimoire');
    expect(next.actions.pendingEventId).toBe('pasar-pagi');
  });

  it('pickTravelEvent hanya memilih event perjalanan yang syaratnya terpenuhi dan menghindari pengulangan', () => {
    const noSquad: GameState = { ...life(), character: { ...life().character, squad: null } };
    for (let seed = 1; seed <= 40; seed++) {
      const picked = pickTravelEvent(seed, noSquad);
      expect(picked).not.toBeNull();
      expect(picked!.event.perjalanan).toBe(true);
      expect(picked!.event.id).not.toBe('kereta-pasokan');
    }
    const first = pickTravelEvent(11, life())!.event;
    const second = pickTravelEvent(11, { ...life(), flags: { ...life().flags, monthlyLastEventId: first.id } })!.event;
    expect(second.id).not.toBe(first.id);
  });

  it('pool event tahunan tidak pernah memilih event perjalanan', () => {
    const travelIds = new Set(MONTHLY_EVENTS.filter((e) => e.perjalanan).map((e) => e.id));
    for (let seed = 1; seed <= 80; seed++) {
      for (const age of [15, 18, 25, 40]) {
        const picked = pickMonthlyEvent(seed * 31, age, null, life());
        expect(travelIds.has(picked.event.id), `${picked.event.id}`).toBe(false);
        expect(travelIds.has(pickMonthlyEvent(seed * 31, age, null).event.id)).toBe(false);
      }
    }
  });
});

describe('Tahap 15 — misi & syarat pasukan', () => {
  it('misi pasukan hanya bisa diambil anggota pasukan yang sesuai', () => {
    const base = withYul(life(), 100);
    const state: GameState = {
      ...base,
      character: { ...base.character, rank: 'Knight Elit' },
      world: { ...base.world, locationId: 'markas-golden-dawn' },
    };
    expect(getMission('antar-surat')!.squad).toBe('golden-dawn');
    expect(missionLockReason(state, 'antar-surat')).toContain('Golden Dawn');
    const golden: GameState = { ...state, character: { ...state.character, squad: 'golden-dawn' } };
    expect(missionLockReason(golden, 'antar-surat')).toBeNull();
  });

  it('requirementLabels menampilkan syarat pasukan', () => {
    const labels = requirementLabels({ syarat: { perluPasukan: true, squad: ['black-bulls'] } });
    expect(labels).toContain('Anggota Magic Knights');
    expect(labels).toContain('Pasukan: Black Bulls');
  });

  it('setiap pasukan punya rekan anggota dengan nama, peran, dan kutipan', () => {
    for (const squad of SQUADS) {
      expect(squad.anggota && squad.anggota.length > 0, squad.id).toBe(true);
      for (const m of squad.anggota!) {
        expect(m.nama.length).toBeGreaterThan(0);
        expect(m.peran.length).toBeGreaterThan(0);
        expect(m.kutipan.length).toBeGreaterThan(0);
      }
    }
  });
});
