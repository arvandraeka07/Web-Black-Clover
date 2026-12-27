import { describe, expect, it } from 'vitest';
import { MARKET_GOODS, WORLD_LOCATIONS, getMarketGood } from '../data';
import type { CharacterInput, GameState } from '../types/game';
import { createNewGame, gameReducer } from './reducer';
import {
  buyMarketGood,
  marketGoodBought,
  marketGoodLockReason,
  marketGoodRemaining,
  marketGoodSummary,
  marketGoodsAt,
} from './market';
import { endYear } from './actions';

const INPUT: CharacterInput = {
  name: 'Arka',
  gender: 'male',
  appearance: { hairColor: '#2b1846', skinColor: '#e8c39e', eyeColor: '#4a2b74', hairStyle: 'short' },
  nature: 'brave',
  origin: 'commoner',
  attribute: 'fire',
};

function at(
  locationId: string,
  overrides: Partial<GameState['actions']> = {},
  character: Partial<GameState['character']> = {},
): GameState {
  const base = createNewGame(INPUT, 5, '2026-01-01T00:00:00.000Z');
  return {
    ...base,
    phase: 'dashboard',
    character: { ...base.character, age: 18, stats: { ...base.character.stats, yul: 100 }, ...character },
    actions: { ...base.actions, ap: 12, apMax: 12, year: 1, ...overrides },
    world: { ...base.world, locationId },
  };
}

describe('Data pasar (Tahap 15)', () => {
  it('17 barang valid: 3 barang dasar + 14 barang khas untuk tiap lokasi', () => {
    expect(MARKET_GOODS).toHaveLength(17);
    expect(new Set(MARKET_GOODS.map((g) => g.id)).size).toBe(MARKET_GOODS.length);
    for (const def of MARKET_GOODS) {
      expect(getMarketGood(def.id)).toBe(def);
      expect(def.harga).toBeGreaterThan(0);
      expect(def.batasPerTahun).toBeGreaterThanOrEqual(1);
      expect(def.name.length).toBeGreaterThan(0);
      expect(marketGoodSummary(def).length).toBeGreaterThan(0);
      for (const loc of def.lokasi ?? []) {
        expect(WORLD_LOCATIONS.some((l) => l.id === loc), `${def.id}: ${loc}`).toBe(true);
      }
    }
    const local = MARKET_GOODS.filter((g) => g.lokasi && g.lokasi.length > 0);
    const global = MARKET_GOODS.filter((g) => !g.lokasi || g.lokasi.length === 0);
    expect(global).toHaveLength(3);
    expect(local).toHaveLength(14);
    for (const loc of WORLD_LOCATIONS) {
      const khas = local.filter((g) => g.lokasi!.includes(loc.id));
      expect(khas, loc.id).toHaveLength(1);
      expect(marketGoodsAt(at(loc.id))).toHaveLength(4);
    }
  });
});

describe('Pasar lokal', () => {
  it('barang dasar selalu ada; barang khas hanya di lokasinya', () => {
    const hage = marketGoodsAt(at('hage')).map((g) => g.id);
    expect(hage).toEqual(expect.arrayContaining(['roti-hangat', 'teh-herbal', 'ramuan-tabib', 'kue-madu-hage']));
    expect(hage).not.toContain('buku-catatan-menara');
    const menara = marketGoodsAt(at('menara-grimoire')).map((g) => g.id);
    expect(menara).toContain('buku-catatan-menara');
    expect(menara).not.toContain('kue-madu-hage');
    expect(marketGoodLockReason(at('hage'), 'buku-catatan-menara')).toContain('Hanya dijual di');
    expect(marketGoodLockReason(at('menara-grimoire'), 'buku-catatan-menara')).toBeNull();
  });

  it('alasan terkunci: fase, tak dikenal, kuota, Yul', () => {
    expect(marketGoodLockReason(createNewGame(INPUT, 5), 'roti-hangat')).toContain('fase');
    expect(marketGoodLockReason(at('hage'), 'tidak-ada')).toContain('tidak dikenal');
    expect(marketGoodLockReason(at('hage', {}, { stats: { ...at('hage').character.stats, yul: 3 } }), 'roti-hangat')).toContain('Yul');
    const maxed = at('hage', { marketBought: { 'roti-hangat': 3 } });
    expect(marketGoodBought(maxed, 'roti-hangat')).toBe(3);
    expect(marketGoodRemaining(maxed, getMarketGood('roti-hangat')!)).toBe(0);
    expect(marketGoodLockReason(maxed, 'roti-hangat')).toContain('Batas pembelian');
    expect(buyMarketGood(maxed, 'roti-hangat')).toBe(maxed);
  });

  it('membeli roti: potong Yul, HP, kebahagiaan, kuota, dan jurnal', () => {
    const base = at('hage', { happiness: 60 }, { stats: { ...at('hage').character.stats, hp: 80, yul: 100 } });
    const next = buyMarketGood(base, 'roti-hangat');
    expect(next.character.stats.yul).toBe(94);
    expect(next.character.stats.hp).toBe(88);
    expect(next.actions.happiness).toBe(64);
    expect(next.actions.marketBought).toEqual({ 'roti-hangat': 1 });
    expect(next.journal[next.journal.length - 1]!.yang).toBe('Pasar');
    expect(next.journal[next.journal.length - 1]!.judul).toContain('Roti Hangat');

    // HP tidak melewati maxHp; kebahagiaan terjepit 0..100.
    const maxHp = at('hage').character.stats.maxHp;
    const full = at('hage', { happiness: 99 }, { stats: { ...at('hage').character.stats, hp: maxHp, yul: 100 } });
    const after = buyMarketGood(full, 'roti-hangat');
    expect(after.character.stats.hp).toBe(maxHp);
    expect(after.actions.happiness).toBe(100);
  });

  it('ramuan tabib menyembuhkan satu luka dan memulihkan HP sampai plafon luka', () => {
    const base = at(
      'hage',
      { wounds: 2, apPurchases: 0 },
      { stats: { ...at('hage').character.stats, hp: 40, maxHp: 100, yul: 50 } },
    );
    const next = buyMarketGood(base, 'ramuan-tabib');
    expect(next.actions.wounds).toBe(1);
    expect(next.character.stats.hp).toBe(56);
    expect(next.character.stats.yul).toBe(36);

    // Plafon luka baru dihormati: hp 80 + 16 = 96, luka 2 → 1 (plafon 85) sehingga HP dijepit ke 85.
    const luka2 = at('hage', { wounds: 2 }, { stats: { ...at('hage').character.stats, hp: 80, maxHp: 100, yul: 50 } });
    const healed = buyMarketGood(luka2, 'ramuan-tabib');
    expect(healed.actions.wounds).toBe(1);
    expect(healed.character.stats.hp).toBe(85);

    // Tanpa luka, ramuan tetap memulihkan HP tetapi wounds tetap 0.
    const sehat = at('hage', { wounds: 0 }, { stats: { ...at('hage').character.stats, hp: 50, maxHp: 100, yul: 50 } });
    const minum = buyMarketGood(sehat, 'ramuan-tabib');
    expect(minum.actions.wounds).toBe(0);
    expect(minum.character.stats.hp).toBe(66);
  });

  it('barang khas memberi efek lokal (buku catatan menara: Intelligence +2, EXP +10)', () => {
    const base = at('menara-grimoire', {}, { stats: { ...at('menara-grimoire').character.stats, yul: 100 } });
    const next = buyMarketGood(base, 'buku-catatan-menara');
    expect(next.character.stats.yul).toBe(82);
    expect(next.character.stats.intelligence).toBe(base.character.stats.intelligence + 2);
    expect(next.character.exp > base.character.exp || next.character.level > base.character.level).toBe(true);
    expect(marketGoodLockReason(next, 'buku-catatan-menara')).toContain('Batas pembelian');
  });

  it('endYear mereset kuota pembelian tahunan', () => {
    let s = at('hage');
    for (let i = 0; i < 3; i++) s = buyMarketGood(s, 'roti-hangat');
    expect(marketGoodLockReason(s, 'roti-hangat')).toContain('Batas pembelian');
    const next = endYear(s);
    expect(next.actions.marketBought).toEqual({});
    expect(marketGoodLockReason({ ...next, world: { ...next.world, locationId: 'hage' } }, 'roti-hangat')).toBeNull();
  });

  it('reducer BUY_MARKET_GOOD memanggil logika murni', () => {
    const s = at('hage');
    const next = gameReducer(s, { type: 'BUY_MARKET_GOOD', goodId: 'teh-herbal' });
    expect(next.character.stats.yul).toBe(s.character.stats.yul - 5);
    expect(next.actions.marketBought['teh-herbal']).toBe(1);
    expect(next.actions.happiness).toBe(s.actions.happiness + 3);
  });
});
