import { describe, expect, it } from 'vitest';
import { CODES, MISSIONS, getCode, getMission, getMonthlyEvent } from '../data';
import type { CharacterInput, GameState } from '../types/game';
import {
  codeStatus,
  createActionState,
  doActivity,
  doMission,
  endYear,
  missionLockReason,
  pickMonthlyEvent,
  redeemCode,
  resolveMonthlyEvent,
} from './actions';
import { createNewGame, gameReducer } from './reducer';
import { RANKS, earnedRankIndex, promotionProgress, rankIndex, rankName } from './ranks';
import { parseSave, serializeState } from './save';

const INPUT: CharacterInput = {
  name: 'Arka',
  gender: 'male',
  appearance: { hairColor: '#2b1846', skinColor: '#e8c39e', eyeColor: '#4a2b74', hairStyle: 'short' },
  nature: 'brave',
  origin: 'commoner',
  attribute: 'fire',
};

function dashboard(seed = 7): GameState {
  const base = createNewGame(INPUT, seed, '2026-01-01T00:00:00.000Z');
  return {
    ...base,
    phase: 'dashboard',
    character: { ...base.character, age: 15, squad: 'black-bulls', rank: 'Junior Kelas 5' },
  };
}

/** Pindahkan pemain ke markas pasukan: beberapa misi/aktivitas mensyaratkan lokasi ini (tahap 8.3). */
function atMarkas(state: GameState): GameState {
  return { ...state, world: { ...state.world, locationId: 'markas-black-bulls' } };
}

describe('End Month memicu event bulanan', () => {
  it('endYear awal memunculkan event dan deterministik untuk seed sama', () => {
    const s = dashboard();
    const a = endYear(s);
    const b = endYear(s);
    expect(typeof a.actions.pendingEventId).toBe('string');
    expect(a.actions.pendingEventId).toBe(b.actions.pendingEventId);
    expect(a.rngState).toBe(b.rngState);
    expect(getMonthlyEvent(a.actions.pendingEventId!)).toBeTruthy();
  });

  it('pickMonthlyEvent menghormati minAge dan menghindari event yang sama berurutan', () => {
    const first = pickMonthlyEvent(99, 15, null).event;
    const next = pickMonthlyEvent(99, 15, first.id).event;
    expect(next.id).not.toBe(first.id);
    const young = Array.from({ length: 40 }, (_, i) => pickMonthlyEvent(1000 + i, 15, null).event);
    expect(young.every((e) => !e.minAge || e.minAge <= 15)).toBe(true);
  });

  it('event tidak ditumpuk: endYear berikutnya membiarkan event yang masih menunggu', () => {
    const s0 = dashboard();
    const s1 = endYear(s0);
    const s2 = endYear(s1);
    expect(s2.actions.pendingEventId).toBe(s1.actions.pendingEventId);
  });
});

describe('Menyelesaikan event bulanan', () => {
  it('resolveMonthlyEvent menerapkan efek, kebahagiaan, Clover, dan jurnal', () => {
    const s0 = dashboard();
    const s1 = endYear(s0);
    const ev = getMonthlyEvent(s1.actions.pendingEventId!)!;
    const choiceIdx = ev.pilihan.findIndex((p) => (p.kebahagiaan ?? 0) > 0);
    const idx = choiceIdx >= 0 ? choiceIdx : 0;
    const choice = ev.pilihan[idx]!;
    const next = resolveMonthlyEvent(s1, idx);
    expect(next.actions.pendingEventId).toBeNull();
    expect(next.actions.happiness).toBe(Math.max(0, Math.min(100, s1.actions.happiness + (choice.kebahagiaan ?? 0))));
    expect(next.actions.clovers).toBe((s1.actions.clovers ?? 0) + (choice.clovers ?? 0));
    expect(next.actions.spins).toBe((s1.actions.spins ?? 0) + (choice.spins ?? 0));
    expect(next.journal.length).toBeGreaterThan(s1.journal.length);
    expect(next.journal[next.journal.length - 1].judul).toBe(ev.judul);
    // setelah dijawab, tidak bisa dijawab dua kali
    expect(resolveMonthlyEvent(next, idx)).toBe(next);
  });

  it('indeks pilihan tidak valid ditolak', () => {
    const s1 = endYear(dashboard());
    expect(resolveMonthlyEvent(s1, 99)).toBe(s1);
    expect(resolveMonthlyEvent(s1, -1)).toBe(s1);
  });
});

describe('Kebahagiaan dari aktivitas', () => {
  it('istirahat menaikkan, pekerjaan menurunkan, nilai tetap 0..100', () => {
    const s = dashboard();
    const rest = doActivity(s, 'tidur-cukup');
    expect(rest.actions.happiness).toBe(Math.min(100, s.actions.happiness + 4));
    const work = doActivity(s, 'jaga-kedai');
    expect(work.actions.happiness).toBe(Math.max(0, s.actions.happiness - 2));
    const high: GameState = { ...s, actions: { ...s.actions, happiness: 99 } };
    expect(doActivity(high, 'tidur-cukup').actions.happiness).toBe(100);
    const low: GameState = { ...s, actions: { ...s.actions, happiness: 1 } };
    expect(doActivity(low, 'jaga-kedai').actions.happiness).toBe(0);
  });
});

describe('Misi pasukan & pangkat menuju Wizard King', () => {
  it('semua id misi valid dan pangkat minimum menaik', () => {
    const ids = new Set(MISSIONS.map((m) => m.id));
    expect(ids.size).toBe(MISSIONS.length);
    expect(MISSIONS.length).toBeGreaterThanOrEqual(6);
    for (const m of MISSIONS) {
      expect(getMission(m.id)).toBeTruthy();
      expect(m.minRank).toBeGreaterThanOrEqual(0);
      expect(m.minRank).toBeLessThanOrEqual(RANKS.length - 1);
      expect(m.apCost).toBeGreaterThanOrEqual(1);
      expect(m.apCost).toBeLessThanOrEqual(3);
    }
  });

  it('tanpa pasukan atau AP kurang, misi ditolak', () => {
    const atBase = atMarkas(dashboard());
    const noSquad: GameState = { ...atBase, character: { ...atBase.character, squad: null } };
    expect(missionLockReason(noSquad, 'patroli-perbatasan')).toContain('pasukan');
    expect(doMission(noSquad, 'patroli-perbatasan')).toBe(noSquad);
    const noAp: GameState = { ...atBase, actions: { ...atBase.actions, ap: 1 } };
    expect(missionLockReason(noAp, 'patroli-perbatasan')).toContain('AP');
    expect(doMission(noAp, 'patroli-perbatasan')).toBe(noAp);
  });

  it('misi junior terkunci di pangkat rendah; yang boleh mengurangi AP & menambah misi', () => {
    // jaga-desa hanya bisa diambil di Hage/Ibu Kota, jadi cek pangkatnya dari sana.
    const s: GameState = { ...dashboard(), world: { ...dashboard().world, locationId: 'ibu-kota' } };
    expect(missionLockReason(s, 'jaga-desa')).toContain('pangkat');
    // Misi bersyarat lokasi: dari Ibu Kota ditolak, dari markas pasukan boleh.
    const def = MISSIONS[0]!;
    expect(doMission(s, def.id)).toBe(s);
    const runnable = atMarkas(s);
    const next = doMission(runnable, def.id);
    expect(next.actions.ap).toBe(runnable.actions.ap - def.apCost);
    expect(next.actions.missionsDone).toBe(1);
    expect(next.character.stats.reputation).toBeGreaterThan(s.character.stats.reputation);
    expect(next.journal.some((j) => j.judul === def.name)).toBe(true);
  });

  it('tiga misi + reputasi cukup menaikkan pangkat ke Junior Kelas 4 dan tercatat di jurnal', () => {
    const base = atMarkas(dashboard());
    let s: GameState = {
      ...base,
      character: { ...base.character, stats: { ...base.character.stats, reputation: 20 } },
    };
    for (let i = 0; i < 3; i++) {
      s = { ...s, actions: { ...s.actions, ap: 3 } };
      s = doMission(s, 'patroli-perbatasan');
    }
    expect(s.actions.missionsDone).toBe(3);
    expect(s.character.rank).toBe('Junior Kelas 4');
    expect(s.journal.some((j) => j.judul.includes('Junior Kelas 4'))).toBe(true);
  });

  it('tangga pangkat: Wizard King hanya bila misi & reputasi cukup', () => {
    expect(rankIndex('Junior Kelas 5')).toBe(0);
    expect(rankName(99)).toBe('Wizard King');
    expect(earnedRankIndex(0, 0)).toBe(0);
    expect(earnedRankIndex(45, 200)).toBeLessThan(RANKS.length - 1);
    const top = RANKS[RANKS.length - 1]!;
    expect(earnedRankIndex(top.missions, top.reputation)).toBe(RANKS.length - 1);
    expect(rankName(earnedRankIndex(top.missions, top.reputation))).toBe('Wizard King');
    const prog = promotionProgress('Junior Kelas 5', 1, 10);
    expect(prog.next?.name).toBe('Junior Kelas 4');
    expect(prog.ratio).toBeGreaterThan(0);
    expect(promotionProgress('Wizard King', 99, 999)).toEqual({ next: null, ratio: 1 });
  });

  it('reducer DO_MISSION memanggil logika murni', () => {
    const s = atMarkas(dashboard());
    const next = gameReducer(s, { type: 'DO_MISSION', missionId: MISSIONS[0]!.id });
    expect(next.actions.missionsDone).toBe(1);
  });

  it('misi terkunci bila pemain jauh dari markas (syarat lokasi tahap 8.3)', () => {
    const s = dashboard();
    expect(missionLockReason(s, 'patroli-perbatasan')).toContain('Markas');
    expect(doMission(s, 'patroli-perbatasan')).toBe(s);
  });
});

describe('Kode hadiah', () => {
  it('kode valid & unik; kode tidak dikenal atau kosong ditolak', () => {
    expect(new Set(CODES.map((c) => c.code)).size).toBe(CODES.length);
    const s = dashboard();
    expect(codeStatus(s, '')).toContain('Masukkan');
    expect(codeStatus(s, 'TIDAKADA')).toContain('tidak dikenal');
    expect(codeStatus(s, 'kitabdiri')).toBeNull();
    expect(redeemCode(s, 'TIDAKADA')).toBe(s);
  });

  it('menukar kode memberi hadiah sekali dan mencatat jurnal', () => {
    const s = dashboard();
    const def = CODES[0]!;
    const next = redeemCode(s, `  ${def.code.toLowerCase()}  `);
    expect(next.actions.codesRedeemed).toContain(def.code);
    expect(next.actions.clovers).toBe(def.hadiah.clovers ?? 0);
    expect(next.actions.spins).toBe(def.hadiah.spins ?? 0);
    expect(next.character.stats.yul).toBe(s.character.stats.yul + (def.hadiah.yul ?? 0));
    expect(next.journal[next.journal.length - 1].judul).toContain(def.code);
    // kedua kali ditolak
    expect(codeStatus(next, def.code)).toContain('sudah pernah');
    expect(redeemCode(next, def.code)).toBe(next);
    // kode tidak peka huruf
    expect(getCode(def.code.toLowerCase())?.code).toBe(def.code);
  });

  it('kode tidak bisa ditukar di luar fase dashboard', () => {
    const child = createNewGame(INPUT, 1);
    expect(codeStatus(child, CODES[0]!.code)).toContain('fase');
  });

  it('reducer REDEEM_CODE memanggil logika murni', () => {
    const s = dashboard();
    const next = gameReducer(s, { type: 'REDEEM_CODE', code: CODES[0]!.code });
    expect(next.actions.codesRedeemed).toHaveLength(1);
  });
});

describe('Migrasi simpan v2 → v3', () => {
  it('mempertahankan kalender lama dan melengkapi field baru', () => {
    const s = dashboard();
    const legacyActions = {
      year: 2,
      month: 4,
      ap: 1,
      apMax: 3,
      recent: [{ activityId: 'baca-buku', year: 1, month: 3 }],
    };
    const legacyState = { ...s, version: 2, actions: legacyActions };
    const res = parseSave({ version: 2, savedAt: '2026-01-01T00:00:00.000Z', state: legacyState });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.migratedFrom).toBe(2);
      expect(res.state.actions.year).toBe(2);
      // v14: kalender tahunan — bulan dinormalkan ke 1 dan AP memakai AP tahunan (12).
      expect(res.state.actions.month).toBe(1);
      expect(res.state.actions.apMax).toBe(12);
      expect(res.state.actions.ap).toBe(1);
      expect(res.state.actions.recent).toHaveLength(1);
      expect(res.state.actions.happiness).toBe(createActionState().happiness);
      expect(res.state.actions.pendingEventId).toBeNull();
      expect(res.state.actions.codesRedeemed).toEqual([]);
    }
  });

  it('state v3 hasil serialize lolos parseSave', () => {
    const s = endYear(dashboard());
    const res = parseSave(serializeState(s));
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.state.actions.pendingEventId).toBe(s.actions.pendingEventId);
  });

  it('field aksi v3 yang rusak ditolak', () => {
    const s = endYear(dashboard());
    const bad = { ...s, actions: { ...s.actions, happiness: 200 } };
    expect(parseSave(serializeState(bad)).ok).toBe(false);
    const bad2 = { ...s, actions: { ...s.actions, spins: -1 } };
    expect(parseSave(serializeState(bad2)).ok).toBe(false);
  });
});
