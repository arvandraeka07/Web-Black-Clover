import { describe, expect, it } from 'vitest';
import type { CharacterInput, GameState } from '../types/game';
import { MISSIONS, getMission } from '../data';
import {
  AP_MAX,
  HAPPINESS_START,
  activityLockReason,
  calendarLabel,
  createActionState,
  doActivity,
  doMission,
  endYear,
  missionLockReason,
  missionNumber,
} from './actions';
import { rankName } from './ranks';
import { createNewGame, gameReducer } from './reducer';

const INPUT: CharacterInput = {
  name: 'Arka',
  gender: 'male',
  appearance: { hairColor: '#2b1846', skinColor: '#e8c39e', eyeColor: '#4a2b74', hairStyle: 'short' },
  nature: 'brave',
  origin: 'commoner',
  attribute: 'fire',
};

function dashboard(seed = 7): GameState {
  return {
    ...createNewGame(INPUT, seed, '2026-01-01T00:00:00.000Z'),
    phase: 'dashboard',
    character: { ...createNewGame(INPUT, seed, '2026-01-01T00:00:00.000Z').character, age: 15 },
  };
}

describe('Actions tahunan (Tahap 9)', () => {
  it('state awal: Tahun 1, AP penuh 12 per tahun', () => {
    expect(createActionState()).toEqual({
      year: 1,
      month: 1,
      ap: 12,
      apMax: 12,
      recent: [],
      happiness: HAPPINESS_START,
      pendingEventId: null,
      pendingWorldEventId: null,
      clovers: 0,
      spins: 0,
      blessedSpins: 0,
      missionsDone: 0,
      codesRedeemed: [],
      tickets: 30,
      pity: 0,
      fateCards: [],
      fateLocks: [false, false, false, false],
      gear: [],
      clearedMissions: [],
      apPurchases: 0,
      wounds: 0,
      ownedEquipment: [],
      equipment: { weapon: null, zirah: null, sepatu: null, jimat: null },
      careerId: null,
      careerOvertimeYear: null,
      marketBought: {},
      properties: [],
      businesses: [],
      tradeStock: {},
      tradeBought: {},
    });
    expect(AP_MAX).toBe(12);
    expect(calendarLabel(createActionState())).toBe('Tahun 1');
  });

  it('doActivity mengurangi AP, menerapkan efek, mencatat jurnal & recent', () => {
    const s = dashboard();
    const yulBefore = s.character.stats.yul;
    const repBefore = s.character.stats.reputation;
    const expBefore = s.character.exp;
    const journalBefore = s.journal.length;
    const next = doActivity(s, 'bantu-warga');
    expect(next.actions.ap).toBe(11);
    expect(next.character.stats.yul).toBe(yulBefore + 5);
    expect(next.character.stats.reputation).toBe(repBefore + 2);
    expect(next.character.exp >= expBefore + 6 || next.character.level > s.character.level).toBe(true);
    expect(next.actions.recent[0]).toEqual({ activityId: 'bantu-warga', year: 1, month: 1 });
    expect(next.journal.length).toBeGreaterThanOrEqual(journalBefore + 1);
    expect(next.journal[next.journal.length - 1].judul).toBe('Bantu Warga');
    expect(next.journalCounter).toBe(s.journalCounter + 1);
  });

  it('AP habis menolak aktivitas tanpa mengubah state', () => {
    const base = dashboard();
    // baca-buku hanya bisa di Menara Grimoire/Akademi (syarat lokasi tahap 8.3).
    const atAkademi: GameState = { ...base, world: { ...base.world, locationId: 'akademi' } };
    const s: GameState = { ...atAkademi, actions: { ...atAkademi.actions, ap: 1 } };
    const spent = doActivity(s, 'baca-buku');
    expect(spent.actions.ap).toBe(0);
    const blocked = doActivity(spent, 'baca-buku');
    expect(blocked).toBe(spent);
    expect(activityLockReason(spent, 'baca-buku')).toContain('AP');
  });

  it('ditolak bila fase bukan dashboard atau id tidak dikenal', () => {
    const childhood = createNewGame(INPUT, 1);
    expect(doActivity(childhood, 'baca-buku')).toBe(childhood);
    expect(activityLockReason(childhood, 'baca-buku')).toContain('fase');
    const s = dashboard();
    expect(doActivity(s, 'tidak-ada')).toBe(s);
    expect(activityLockReason(s, 'tidak-ada')).toContain('tidak dikenal');
    expect(activityLockReason(s, 'baca-buku')).toContain('Menara Grimoire');
    expect(activityLockReason({ ...s, world: { ...s.world, locationId: 'akademi' } }, 'baca-buku')).toBeNull();
  });

  it('tidur cukup menaikkan HP tetapi tidak melebihi maxHp', () => {
    const base = dashboard();
    const s: GameState = {
      ...base,
      character: {
        ...base.character,
        stats: { ...base.character.stats, hp: base.character.stats.maxHp - 5, mana: base.character.stats.maxMana - 2 },
      },
    };
    const next = doActivity(s, 'tidur-cukup');
    expect(next.character.stats.hp).toBe(next.character.stats.maxHp);
    expect(next.character.stats.mana).toBe(next.character.stats.maxMana);
  });

  it('endYear: satu giliran = satu tahun — Tahun +1, usia +1, AP penuh, jurnal tonggak, event tahunan', () => {
    const s0 = dashboard();
    const s = { ...s0, actions: { ...s0.actions, year: 1, ap: 2 } };
    const next = endYear(s);
    expect(next.actions).toMatchObject({ year: 2, month: 1, ap: s.actions.apMax, apMax: s.actions.apMax });
    expect(next.character.age).toBe(s.character.age + 1);
    expect(next.journal[next.journal.length - 1].judul).toContain('Usia');
    expect(typeof next.actions.pendingEventId).toBe('string');
  });

  it('endYear mencatat seluruh peristiwa dunia bertanggal pada tahun yang selesai, berurutan', () => {
    const next = endYear(dashboard());
    const year1 = next.world.chronicle.filter((e) => e.tahun === 1 && e.jenis !== 'alternatif');
    expect(year1).toHaveLength(8);
    expect(year1[0]).toMatchObject({ tahun: 1, bulan: 2, jenis: 'kanon', judul: 'Misi Pertama Asta dan Yuno' });
    expect(year1.map((e) => e.bulan)).toEqual([2, 3, 4, 6, 8, 9, 10, 12]);
    expect(next.world.firedWorldEvents).toContain('misi-pertama-asta-yuno');
    expect(next.world.flags.festivalPanenHage).toBe(true);
    expect(next.world.factionStandings.clover).toBe(1);
    // Peristiwa bercabang festival (pemicu flag) langsung menunggu pilihan setelah tahun 1 berakhir.
    expect(next.actions.pendingWorldEventId).toBe('festival-panen-hage-pilihan');
  });

  it('tahun ke-2 memicu peristiwa dunia tahun ke-2 saja, tanpa mengulang tahun sebelumnya', () => {
    const y2 = endYear(endYear(dashboard()));
    expect(y2.actions.year).toBe(3);
    const year2 = y2.world.chronicle.filter((e) => e.tahun === 2);
    expect(year2.map((e) => e.judul)).toEqual([
      'Kebangkitan Kaum Elf',
      'Gelombang Pengungsi di Perbatasan',
      'Latihan di Kerajaan Heart',
      'Operasi Penyelamatan Spade',
    ]);
    expect(y2.world.firedWorldEvents.filter((id) => id === 'misi-pertama-asta-yuno')).toHaveLength(1);
  });

  it('misi memberi Clover tetap plus bonus pertama sekali per kehidupan', () => {
    const base = dashboard();
    const def = getMission('patroli-perbatasan')!;
    const s: GameState = {
      ...base,
      character: { ...base.character, squad: 'golden-dawn' },
      actions: { ...base.actions, clovers: 0, ap: 3, apMax: 4 },
      // Misi ini hanya bisa diambil di markas pasukan (syarat lokasi tahap 8.3).
      world: { ...base.world, locationId: 'markas-golden-dawn' },
    };
    // Cukup AP untuk dua misi berturut-turut (def.apCost = 2).
    const first = doMission({ ...s, actions: { ...s.actions, ap: 4 } }, def.id);
    expect(first.actions.clovers).toBe((def.clovers ?? 0) + (def.firstClearBonus ?? 0));
    expect(first.actions.clearedMissions).toContain(def.id);
    expect(first.journal[first.journal.length - 1]!.teks).toContain('bonus pertama');

    expect(first.actions.ap).toBe(2);
    // Tanpa AP yang cukup, misi berikutnya ditolak dan state tidak berubah.
    expect(doMission({ ...first, actions: { ...first.actions, ap: 1 } }, def.id)).toMatchObject({
      actions: { clovers: first.actions.clovers },
    });
    const second = doMission({ ...first, actions: { ...first.actions, ap: 2 } }, def.id);
    expect(second.actions.clovers).toBe(first.actions.clovers + (def.clovers ?? 0));
    expect(second.actions.clearedMissions.filter((m) => m === def.id)).toHaveLength(1);
    expect(second.journal[second.journal.length - 1]!.teks).not.toContain('bonus pertama');
  });

  it('misi tanpa firstClearBonus tidak mengubah daftar clearedMissions', () => {
    const base = dashboard();
    const bare = MISSIONS.find((m) => !m.firstClearBonus);
    if (!bare) return;
    const s: GameState = {
      ...base,
      character: { ...base.character, squad: 'golden-dawn', rank: rankName(Math.max(0, bare.minRank)) },
      actions: { ...base.actions, clovers: 0, ap: 3 },
      world: { ...base.world, locationId: bare.lokasi?.[0] ?? base.world.locationId },
    };
    const next = doMission(s, bare.id);
    expect(next.actions.clovers).toBe(bare.clovers ?? 0);
    expect(next.actions.clearedMissions).toEqual([]);
  });

  it('misi butuh pasukan dan AP yang cukup', () => {
    const base = dashboard();
    expect(missionLockReason(base, 'patroli-perbatasan')).toContain('pasukan');
    const withSquad: GameState = {
      ...base,
      character: { ...base.character, squad: 'golden-dawn' },
      world: { ...base.world, locationId: 'markas-golden-dawn' },
    };
    expect(missionLockReason(withSquad, 'patroli-perbatasan')).toBeNull();
    const noAp: GameState = { ...withSquad, actions: { ...withSquad.actions, ap: 0 } };
    expect(missionLockReason(noAp, 'patroli-perbatasan')).toContain('AP');
    expect(doMission(noAp, 'patroli-perbatasan')).toBe(noAp);
  });

  it('nomor misi mengikuti urutan daftar, bukan peringkat minimum', () => {
    expect(missionNumber(MISSIONS[0]!.id)).toBe(1);
    expect(missionNumber(MISSIONS[MISSIONS.length - 1]!.id)).toBe(MISSIONS.length);
    expect(missionNumber('misi-tidak-ada')).toBe(0);
    const nomor = MISSIONS.map((m) => missionNumber(m.id));
    expect(new Set(nomor).size).toBe(MISSIONS.length);
    const seperingkat = MISSIONS.filter((m) => m.minRank === MISSIONS[0]!.minRank);
    expect(seperingkat.length).toBeGreaterThan(1);
    expect(new Set(seperingkat.map((m) => missionNumber(m.id))).size).toBe(seperingkat.length);
  });

  it('endYear mereset apPurchases', () => {
    const base = dashboard();
    const s: GameState = { ...base, actions: { ...base.actions, apPurchases: 3 } };
    expect(endYear(s).actions.apPurchases).toBe(0);
  });

  it('reducer DO_ACTIVITY & END_YEAR memanggil logika murni', () => {
    const base = dashboard();
    const s: GameState = { ...base, world: { ...base.world, locationId: 'akademi' } };
    const a = gameReducer(s, { type: 'DO_ACTIVITY', activityId: 'latih-mantra' });
    expect(a.actions.ap).toBe(11);
    expect(a.character.stats.magicPower).toBe(s.character.stats.magicPower + 1);
    const b = gameReducer(a, { type: 'END_YEAR' });
    expect(b.actions.year).toBe(2);
    expect(b.actions.ap).toBe(12);
  });
});
