import { describe, expect, it } from 'vitest';
import { FATE_CARDS, SHOP_ITEMS, getShopItem } from '../data';
import type { CharacterInput, GameState } from '../types/game';
import { doActivity } from './actions';
import {
  BLESSED_MIN_RANK,
  FATE_SIFAT_SLOT,
  PITY_LIMIT,
  blessedSpinLockReason,
  fateBlessedSpin,
  fateCardAt,
  fateChance,
  fateLockToggleReason,
  fateRarityRank,
  fateSpin,
  fateSpinLockReason,
  isNoManaSifat,
  sifatRarityBonus,
  toggleFateLock,
} from './fate';
import { createNewGame, gameReducer } from './reducer';
import { buyItem, shopLockReason } from './shop';
import { parseSave, serializeState } from './save';
import { timingMultiplier, timingPosition } from './timing';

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

function withActions(state: GameState, patch: Partial<GameState['actions']>): GameState {
  return { ...state, actions: { ...state.actions, ...patch } };
}

const ROLLED = (cards: number[]) => withActions(dashboard(), { fateCards: cards });

describe('mini-game Timing', () => {
  it('pengali: d<8 → 2×, d<22 → 1×, selain itu 0.5×', () => {
    expect(timingMultiplier(0)).toBe(2);
    expect(timingMultiplier(7.99)).toBe(2);
    expect(timingMultiplier(-8)).toBe(1);
    expect(timingMultiplier(21.99)).toBe(1);
    expect(timingMultiplier(22)).toBe(0.5);
    expect(timingMultiplier(-60)).toBe(0.5);
  });

  it('posisi penanda berbentuk segitiga 0..100 dengan periode 1800 ms', () => {
    expect(timingPosition(0)).toBe(0);
    expect(timingPosition(450)).toBe(50);
    expect(timingPosition(900)).toBe(100);
    expect(timingPosition(1350)).toBe(50);
    expect(timingPosition(1800)).toBe(0);
  });
});

describe('Takdir: undian kartu', () => {
  it('state awal dashboard: 30 tiket, pity 0, belum ada kartu, 4 kunci false', () => {
    const s = dashboard();
    expect(s.actions.tickets).toBe(30);
    expect(s.actions.pity).toBe(0);
    expect(s.actions.fateCards).toEqual([]);
    expect(s.actions.fateLocks).toEqual([false, false, false, false]);
    expect(s.actions.gear).toEqual([]);
  });

  it('fateSpin mengisi 4 slot, memakai 1 tiket, dan mencatat jurnal', () => {
    const s = dashboard();
    const next = fateSpin(s);
    expect(next.actions.fateCards).toHaveLength(FATE_CARDS.length);
    next.actions.fateCards.forEach((idx, i) => {
      expect(idx).toBeGreaterThanOrEqual(0);
      expect(idx).toBeLessThan(FATE_CARDS[i]!.cards.length);
    });
    expect(next.actions.tickets).toBe(29);
    expect(next.actions.pity).toBeLessThanOrEqual(1);
    expect(next.journal[next.journal.length - 1]!.yang).toBe('Takdir');
    expect(next.journal[next.journal.length - 1]!.judul).toBe('Putaran Takdir');
  });

  it('token Putaran Takdir dipakai lebih dulu; tiket tetap', () => {
    const s = withActions(dashboard(), { spins: 2 });
    const next = fateSpin(s);
    expect(next.actions.spins).toBe(1);
    expect(next.actions.tickets).toBe(30);
  });

  it('ditolak bila tiket & putaran habis, semua terkunci, atau di luar fase kehidupan', () => {
    const noTokens = withActions(dashboard(), { tickets: 0, spins: 0 });
    expect(fateSpinLockReason(noTokens)).toContain('habis');
    expect(fateSpin(noTokens)).toBe(noTokens);

    const allLocked = withActions(dashboard(), { fateLocks: [true, true, true, true] });
    expect(fateSpinLockReason(allLocked)).toContain('terkunci');
    expect(fateSpin(allLocked)).toBe(allLocked);

    const child = createNewGame(INPUT, 1);
    expect(fateSpinLockReason(child)).toContain('fase');
    expect(fateSpin(child)).toBe(child);
  });

  it('jaminan pity: pada pity 9 hasil selalu punya Epik+ dan pity kembali 0', () => {
    for (let seed = 1; seed <= 15; seed++) {
      const s = withActions(dashboard(seed), { pity: PITY_LIMIT - 1 });
      const next = fateSpin(s);
      const hasRare = next.actions.fateCards.some((idx, i) => {
        const card = FATE_CARDS[i]!.cards[idx]!;
        return fateRarityRank(card.rarity) >= 3;
      });
      expect(hasRare).toBe(true);
      expect(next.actions.pity).toBe(0);
    }
  });

  it('kartu terkunci tidak ikut berubah saat putar ulang', () => {
    let s = fateSpin(dashboard());
    const first = [...s.actions.fateCards];
    s = toggleFateLock(s, 0);
    expect(s.actions.fateLocks).toEqual([true, false, false, false]);
    s = fateSpin(s);
    expect(s.actions.fateCards[0]).toBe(first[0]);
    expect(s.actions.fateCards).toHaveLength(4);
  });

  it('kunci butuh kartu pada slot dan slot valid', () => {
    const s = dashboard();
    expect(fateLockToggleReason(s, 0)).toContain('Putar');
    expect(toggleFateLock(s, 0)).toBe(s);
    const rolled = fateSpin(s);
    expect(fateLockToggleReason(rolled, 9)).toContain('tidak dikenal');
    expect(toggleFateLock(rolled, 9)).toBe(rolled);
    expect(fateLockToggleReason(rolled, 1)).toBeNull();
  });

  it('tabel peluang berjumlah 100% per kategori', () => {
    for (let i = 0; i < FATE_CARDS.length; i++) {
      const total = fateChance(i).reduce((sum, row) => sum + row.percent, 0);
      expect(total).toBeCloseTo(100, 0);
    }
  });

  it('kartu Sifat memberi bonus +10% per tingkat kelangkaan', () => {
    const s0 = dashboard();
    expect(sifatRarityBonus(s0)).toBe(0);
    const s1 = ROLLED([0, 0, 0, 1]); // Penasaran — tidak biasa
    expect(sifatRarityBonus(s1)).toBeCloseTo(0.1);
    const s2 = ROLLED([0, 0, 0, 4]); // Dicintai Roh — legendaris
    expect(sifatRarityBonus(s2)).toBeCloseTo(0.4);
    expect(fateCardAt(s1, FATE_SIFAT_SLOT)?.name).toBe('Penasaran');
  });
});

describe('Takdir: Putaran Diberkati', () => {
  it('tanpa Putaran Diberkati ditolak; dengan 1 menghasilkan Legendaris/Mitos', () => {
    const s = dashboard();
    expect(blessedSpinLockReason(s)).toContain('Diberkati');
    expect(fateBlessedSpin(s)).toBe(s);

    const next = fateBlessedSpin(withActions(s, { blessedSpins: 1 }));
    expect(next.actions.blessedSpins).toBe(0);
    expect(next.actions.fateCards).toHaveLength(FATE_CARDS.length);
    // Hanya satu slot yang diundi oleh Putaran Berkah; slot lain tetap kosong (-1).
    const rolled = next.actions.fateCards
      .map((idx, i) => ({ idx, i }))
      .filter(({ idx }) => idx >= 0);
    expect(rolled).toHaveLength(1);
    const high = rolled.filter(
      ({ idx, i }) => fateRarityRank(FATE_CARDS[i]!.cards[idx]!.rarity) >= BLESSED_MIN_RANK,
    );
    expect(high).toHaveLength(1);
    expect(next.actions.pity).toBe(s.actions.pity);
    expect(next.journal[next.journal.length - 1]!.judul).toBe('Putaran Berkah');
  });

  it('semua terkunci menolak Putaran Diberkati', () => {
    const s = withActions(dashboard(), { blessedSpins: 1, fateLocks: [true, true, true, true] });
    expect(blessedSpinLockReason(s)).toContain('terkunci');
    expect(fateBlessedSpin(s)).toBe(s);
  });
});

describe('Tubuh Tanpa Mana & pengali aktivitas', () => {
  it('kartu Sifat Tubuh Tanpa Mana memblokir kenaikan Mana saat aktivitas', () => {
    const s = ROLLED([0, 0, 0, 5]);
    expect(isNoManaSifat(s)).toBe(true);
    const next = doActivity(s, 'latihan-sihir');
    expect(next.character.stats.mana).toBe(s.character.stats.mana);
    expect(next.character.stats.maxMana).toBe(s.character.stats.maxMana);
    // Bonus kelangkaan Sifat tetap berlaku (+50% untuk kartu Mitos).
    expect(next.character.stats.magicPower).toBe(s.character.stats.magicPower + Math.round(2 * 1.5));
  });

  it('pengali Timing 2× dan 0.5× menskalakan efek positif aktivitas', () => {
    const s = dashboard();
    const double = doActivity(s, 'latihan-fisik', 2);
    expect(double.character.stats.strength).toBe(s.character.stats.strength + 4);
    expect(double.character.stats.defense).toBe(s.character.stats.defense + 2);
    const half = doActivity(s, 'latihan-fisik', 0.5);
    expect(half.character.stats.strength).toBe(s.character.stats.strength + 1);
    const weird = doActivity(s, 'latihan-fisik', 99);
    expect(weird.character.stats.strength).toBe(s.character.stats.strength + 2);
  });

  it('bonus kartu Sifat ikut mengalikan hasil positif', () => {
    const s = ROLLED([0, 0, 0, 4]); // legendaris → +40%
    const next = doActivity(s, 'latihan-fisik');
    expect(next.character.stats.strength).toBe(s.character.stats.strength + Math.round(2 * 1.4));
    expect(next.character.stats.defense).toBe(s.character.stats.defense + Math.round(1 * 1.4));
  });
});

describe('Toko Clover', () => {
  it('katalog berisi 12 barang dengan biaya dasar sesuai', () => {
    expect(SHOP_ITEMS).toHaveLength(13);
    expect(SHOP_ITEMS.map((i) => i.id)).toEqual([
      'ap',
      'ramuan-obat',
      'tiket',
      'tiket-besar',
      'berkah',
      'berkah-tiga',
      'ramuan',
      'pedang',
      'pedang-perak',
      'zirah',
      'zirah-baja',
      'sepatu',
      'jimat',
    ]);
    expect(SHOP_ITEMS.map((i) => i.cost)).toEqual([5, 6, 15, 40, 60, 150, 10, 25, 60, 25, 60, 30, 35]);
  });

  it('membeli tiket menambah 10 Putaran Takdir dan mengurangi Clover', () => {
    const s = withActions(dashboard(), { clovers: 20 });
    const next = buyItem(s, 'tiket');
    expect(next.actions.clovers).toBe(5);
    expect(next.actions.spins).toBe(10);
    expect(next.journal[next.journal.length - 1]!.yang).toBe('Toko');
  });

  it('AP Ekstra menambah 1 AP tetapi ditolak saat AP penuh', () => {
    const full = withActions(dashboard(), { clovers: 10 });
    expect(shopLockReason(full, 'ap')).toContain('penuh');
    expect(buyItem(full, 'ap')).toBe(full);
    const drained = withActions(full, { ap: 1 });
    const next = buyItem(drained, 'ap');
    expect(next.actions.ap).toBe(2);
    expect(next.actions.clovers).toBe(5);
  });

  it('Putaran Berkah memberi 1 blessedSpins', () => {
    const s = withActions(dashboard(), { clovers: 60 });
    const next = buyItem(s, 'berkah');
    expect(next.actions.blessedSpins).toBe(1);
    expect(next.actions.clovers).toBe(0);
  });

  it('Pedang & Zirah menambah stat permanen dan hanya bisa dibeli sekali', () => {
    let s = withActions(dashboard(), { clovers: 100 });
    const str0 = s.character.stats.strength;
    s = buyItem(s, 'pedang');
    expect(s.character.stats.strength).toBe(str0 + 10);
    expect(s.actions.gear).toContain('pedang');
    const again = buyItem(s, 'pedang');
    expect(again).toBe(s);
    expect(shopLockReason(s, 'pedang')).toContain('sekali');

    const def0 = s.character.stats.defense;
    s = buyItem(s, 'zirah');
    expect(s.character.stats.defense).toBe(def0 + 10);
    expect(getShopItem('zirah')?.stat).toBe('defense');
  });

  it('Clover kurang atau di luar fase kehidupan ditolak', () => {
    const poor = withActions(dashboard(), { clovers: 4 });
    expect(shopLockReason(poor, 'ap')).toContain('kurang');
    expect(buyItem(poor, 'ap')).toBe(poor);
    const child = createNewGame(INPUT, 1);
    expect(shopLockReason(child, 'tiket')).toContain('fase');
    expect(buyItem(child, 'tiket')).toBe(child);
  });
});

describe('Reducer & simpan untuk fitur Takdir/Toko', () => {
  it('aksi reducer FATE_SPIN, TOGGLE_FATE_LOCK, FATE_BLESSED_SPIN, BUY_ITEM, DO_ACTIVITY multiplier', () => {
    let s = dashboard();
    s = gameReducer(s, { type: 'FATE_SPIN' });
    expect(s.actions.tickets).toBe(29);
    const before = s.actions.fateCards[0];
    s = gameReducer(s, { type: 'TOGGLE_FATE_LOCK', slot: 0 });
    expect(s.actions.fateLocks[0]).toBe(true);
    s = gameReducer(s, { type: 'FATE_SPIN' });
    expect(s.actions.fateCards[0]).toBe(before);

    const blessed = gameReducer(withActions(s, { blessedSpins: 1 }), { type: 'FATE_BLESSED_SPIN' });
    expect(blessed.actions.blessedSpins).toBe(0);

    const bought = gameReducer(withActions(s, { clovers: 15 }), { type: 'BUY_ITEM', itemId: 'tiket' });
    expect(bought.actions.spins).toBe(10);

    const trained = gameReducer(dashboard(), { type: 'DO_ACTIVITY', activityId: 'latihan-fisik', multiplier: 2 });
    expect(trained.character.stats.strength).toBe(dashboard().character.stats.strength + 4);
  });

  it('simpan v4 dengan field baru lolos roundtrip', () => {
    let s = dashboard();
    s = fateSpin(s);
    s = toggleFateLock(s, 2);
    s = buyItem(withActions(s, { clovers: 30 }), 'pedang');
    const res = parseSave(serializeState(s));
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.state.actions.fateCards).toEqual(s.actions.fateCards);
      expect(res.state.actions.fateLocks).toEqual(s.actions.fateLocks);
      expect(res.state.actions.tickets).toBe(s.actions.tickets);
      expect(res.state.actions.gear).toEqual(['pedang']);
    }
  });

  it('simpan v3 (tanpa field Takdir/Toko) dimigrasi dengan default baru', () => {
    const s = dashboard();
    const legacyActions: Record<string, unknown> = { ...s.actions };
    delete legacyActions.tickets;
    delete legacyActions.pity;
    delete legacyActions.fateCards;
    delete legacyActions.fateLocks;
    delete legacyActions.gear;
    const legacyState = { ...s, version: 3, actions: legacyActions };
    const res = parseSave({ version: 3, savedAt: '2026-01-01T00:00:00.000Z', state: legacyState });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.migratedFrom).toBe(3);
      expect(res.state.actions.tickets).toBe(30);
      expect(res.state.actions.fateCards).toEqual([]);
      expect(res.state.actions.fateLocks).toEqual([false, false, false, false]);
      expect(res.state.actions.gear).toEqual([]);
      expect(res.state.actions.year).toBe(s.actions.year);
    }
  });

  it('field Takdir yang rusak ditolak', () => {
    const s = fateSpin(dashboard());
    expect(parseSave(serializeState({ ...s, actions: { ...s.actions, tickets: -1 } })).ok).toBe(false);
    expect(parseSave(serializeState({ ...s, actions: { ...s.actions, pity: 99 } })).ok).toBe(false);
    expect(parseSave(serializeState({ ...s, actions: { ...s.actions, fateCards: [99, 0, 0, 0] } })).ok).toBe(false);
    expect(parseSave(serializeState({ ...s, actions: { ...s.actions, fateCards: [0, 0] } })).ok).toBe(false);
    expect(parseSave(serializeState({ ...s, actions: { ...s.actions, fateLocks: [true] } })).ok).toBe(false);
    expect(parseSave(serializeState({ ...s, actions: { ...s.actions, gear: [1] as unknown as string[] } })).ok).toBe(false);
  });
});
