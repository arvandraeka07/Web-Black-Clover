import { describe, expect, it } from 'vitest';
import type { CharacterInput, GameState } from '../types/game';
import { WORLD_BRANCH_EVENTS, getShopItem, getWorldBranchEvent } from '../data';
import { canonRelationOf } from './canon';
import { createNewGame, gameReducer } from './reducer';
import { parseSave, serializeState } from './save';
import { shopItemCost } from './shop';
import { travelLockReason } from './travel';
import {
  advanceWorldBranches,
  applyWorldChoiceEffects,
  describeWorldChoice,
  dueWorldBranchEvent,
  resolveWorldBranchEvent,
  worldBranchEventEligible,
  worldBranchLockReason,
} from './worldEvents';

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
    character: { ...base.character, age: 15 },
  };
}

function atMonth(state: GameState, year: number, month: number): GameState {
  return { ...state, actions: { ...state.actions, year, month } };
}

function festivalPending(): GameState {
  const base = atMonth(dashboard(), 1, 3);
  return advanceWorldBranches({
    ...base,
    world: { ...base.world, flags: { ...base.world.flags, festivalPanenHage: true } },
  });
}

describe('data peristiwa dunia bercabang', () => {
  it('id unik, punya minimal dua pilihan dan fallback, label sumber sesuai', () => {
    expect(WORLD_BRANCH_EVENTS.length).toBeGreaterThanOrEqual(1);
    expect(new Set(WORLD_BRANCH_EVENTS.map((e) => e.id)).size).toBe(WORLD_BRANCH_EVENTS.length);
    for (const ev of WORLD_BRANCH_EVENTS) {
      expect(ev.id.length).toBeGreaterThan(0);
      expect(ev.judul.length).toBeGreaterThan(0);
      expect(ev.ringkasan.length).toBeGreaterThan(0);
      expect(ev.pilihan.length).toBeGreaterThanOrEqual(2);
      expect(ev.fallback.judul.length).toBeGreaterThan(0);
      expect(ev.sumber).toBe('[USULAN]');
      expect(ev.provisional).toBe(true);
    }
  });
});

describe('peristiwa dunia bercabang', () => {
  it('dua pilihan festival menghasilkan state & Kronik alternatif berbeda, keduanya persisten setelah save/load', () => {
    const pending = festivalPending();
    expect(pending.actions.pendingWorldEventId).toBe('festival-panen-hage-pilihan');
    expect(worldBranchLockReason(pending)).toBeNull();
    expect(dueWorldBranchEvent(atMonth(dashboard(), 1, 1))).toBeNull();

    const first = resolveWorldBranchEvent(pending, 0);
    const second = resolveWorldBranchEvent(pending, 1);

    expect(first).not.toBe(second);
    expect(first.actions.pendingWorldEventId).toBeNull();
    expect(second.actions.pendingWorldEventId).toBeNull();

    // Pilihan pertama: juara festival, pengaruh Clover naik, Asta dekat, toko diskon.
    expect(first.world.flags.festivalJuara).toBe(true);
    expect(first.world.flags.festivalPeduliWarga).toBeUndefined();
    expect(first.world.factionStandings.clover).toBe(5);
    expect(first.canonRelations.asta).toMatchObject({ affinity: 6, trust: 4, alive: true, met: true });
    expect(first.flags.kenal_warga_hage).toBeUndefined();
    expect(first.world.flags.hargaToko).toBe(-15);
    const apItem = getShopItem('ap')!;
    expect(shopItemCost(first, apItem)).toBeLessThan(shopItemCost(second, apItem));

    // Pilihan kedua: bantu warga, Sister Lily dekat, tanpa diskon.
    expect(second.world.flags.festivalPeduliWarga).toBe(true);
    expect(second.world.flags.festivalJuara).toBeUndefined();
    expect(second.world.factionStandings.clover).toBe(3);
    expect(second.canonRelations['sister-lily']).toMatchObject({ affinity: 5, trust: 4, met: true });
    expect(second.flags.kenal_warga_hage).toBe(true);
    expect(second.world.flags.hargaToko).toBeUndefined();

    // Kronik alternatif menyebut sebab (pilihan pemain) & id deterministik.
    const c1 = first.world.chronicle.find((e) => e.id === 'world-branch-festival-panen-hage-pilihan-0');
    const c2 = second.world.chronicle.find((e) => e.id === 'world-branch-festival-panen-hage-pilihan-1');
    expect(c1).toMatchObject({ jenis: 'alternatif', tahun: 1, bulan: 3 });
    expect(c1?.sebab).toBe('festival-panen-hage-pilihan: Ikut lomba kendali mana di alun-alun');
    expect(c2).toMatchObject({ jenis: 'alternatif', tahun: 1, bulan: 3 });
    expect(c2?.sebab).toBe('festival-panen-hage-pilihan: Bantu warga mengemas hasil panen');
    expect(first.world.firedWorldEvents).toContain('festival-panen-hage-pilihan');

    // Persisten setelah save/load.
    for (const next of [first, second]) {
      const res = parseSave(serializeState(next));
      expect(res.ok).toBe(true);
      if (!res.ok) continue;
      expect(res.state.actions.pendingWorldEventId).toBeNull();
      expect(res.state.world.flags).toEqual(next.world.flags);
      expect(res.state.world.factionStandings).toEqual(next.world.factionStandings);
      expect(res.state.world.chronicle).toEqual(next.world.chronicle);
      expect(res.state.canonRelations).toEqual(next.canonRelations);
      expect(res.state.flags).toEqual(next.flags);
    }
  });

  it('fallback berjalan bila syarat utama tidak terpenuhi dan tidak diulang', () => {
    const base = atMonth(dashboard(), 1, 3);
    const away: GameState = {
      ...base,
      world: {
        ...base.world,
        locationId: 'ibu-kota',
        flags: { ...base.world.flags, festivalPanenHage: true },
      },
    };
    const def = getWorldBranchEvent('festival-panen-hage-pilihan')!;
    expect(worldBranchEventEligible(def, away)).toBe(false);

    const next = advanceWorldBranches(away);
    expect(next.actions.pendingWorldEventId).toBeNull();
    expect(next.world.firedWorldEvents).toContain('festival-panen-hage-pilihan');
    const entry = next.world.chronicle.find((e) => e.id === 'world-fallback-festival-panen-hage-pilihan');
    expect(entry).toMatchObject({ jenis: 'terjadi', judul: 'Festival Panen Tanpa Pemain' });
    expect(entry?.sebab).toContain('syarat tidak terpenuhi');

    // Pemanggilan ulang tidak menduplikasi apa pun.
    expect(advanceWorldBranches(next)).toBe(next);
    expect(next.world.chronicle.filter((e) => e.id === 'world-fallback-festival-panen-hage-pilihan')).toHaveLength(1);
  });

  it('event kalender memeriksa pengaruh faksi dan relasi kanon lalu membuka akses lokasi', () => {
    const base = atMonth(dashboard(), 1, 10);
    const def = getWorldBranchEvent('pencarian-hutan-penyihir')!;
    expect(worldBranchEventEligible(def, base)).toBe(false);

    const low: GameState = {
      ...base,
      world: { ...base.world, factionStandings: { clover: 5 } },
    };
    expect(worldBranchEventEligible(def, low)).toBe(false);

    const trusted: GameState = {
      ...low,
      canonRelations: { asta: { ...canonRelationOf(low, 'asta'), affinity: 10, trust: 6, met: true } },
    };
    expect(worldBranchEventEligible(def, trusted)).toBe(true);

    // Pemain masih di Hage: Hutan Penyihir terkunci sebelum izin latihan.
    expect(travelLockReason(trusted, 'hutan-penyihir')).toContain('Terkunci');

    const pending = advanceWorldBranches(trusted);
    expect(pending.actions.pendingWorldEventId).toBe('pencarian-hutan-penyihir');

    const joined = resolveWorldBranchEvent(pending, 0);
    const stayed = resolveWorldBranchEvent(pending, 1);
    expect(joined.flags['akses_latihan-asta']).toBe(true);
    expect(joined.world.flags.hutanAlternatif).toBe(true);
    expect(joined.world.factionStandings.clover).toBe(9);
    expect(stayed.flags['akses_latihan-asta']).toBeUndefined();
    expect(stayed.world.flags.hutanDijagaPemain).toBe(true);
    expect(stayed.canonRelations['magna-swing']).toMatchObject({ affinity: 4, trust: 2 });
    expect(joined.world.chronicle.some((e) => e.id === 'world-branch-pencarian-hutan-penyihir-0' && e.jenis === 'alternatif')).toBe(true);
    expect(stayed.world.chronicle.some((e) => e.id === 'world-branch-pencarian-hutan-penyihir-1' && e.jenis === 'alternatif')).toBe(true);
  });

  it('event tertunda tidak ditimpa event lain dan reducer menolak indeks tidak valid', () => {
    const pending = festivalPending();
    const later = atMonth(pending, 1, 10);
    expect(advanceWorldBranches(later)).toBe(later);

    expect(resolveWorldBranchEvent(pending, 9)).toBe(pending);
    expect(resolveWorldBranchEvent(pending, -1)).toBe(pending);
    expect(resolveWorldBranchEvent(pending, 0.5)).toBe(pending);
    expect(worldBranchLockReason(dashboard())).toContain('Tidak ada');
    expect(worldBranchLockReason({ ...pending, phase: 'childhood' })).toContain('fase kehidupan');

    const viaReducer = gameReducer(pending, { type: 'RESOLVE_WORLD_EVENT', choiceIndex: 0 });
    expect(viaReducer.world.flags.festivalJuara).toBe(true);
    expect(viaReducer.actions.pendingWorldEventId).toBeNull();

    // Efek langsung juga idempoten terhadap kronik.
    const def = getWorldBranchEvent('festival-panen-hage-pilihan')!;
    const twice = applyWorldChoiceEffects(pending, def, 0);
    expect(twice.world.chronicle.filter((e) => e.id.startsWith('world-branch-'))).toHaveLength(1);
  });

  it('describeWorldChoice merangkum chip efek pilihan', () => {
    const def = getWorldBranchEvent('pencarian-hutan-penyihir')!;
    const chips = describeWorldChoice(def.pilihan[0]!);
    expect(chips).toContain('Pengaruh Clover +4');
    expect(chips).toContain('Asta +5');
    expect(chips).toContain('Kepercayaan Asta +3');
    expect(chips.some((c) => c.startsWith('Akses:'))).toBe(true);
  });
});
