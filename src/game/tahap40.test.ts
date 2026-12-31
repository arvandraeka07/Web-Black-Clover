import { describe, expect, it } from 'vitest';
import { BUSINESSES, TRADE_GOODS, getBusiness, getTradeGood } from '../data';
import { endYear } from './actions';
import {
  BUSINESS_SELL_RATIO,
  applyBusinessHappiness,
  businessLockReason,
  businessNetIncome,
  businessSellValue,
  businessSummaryLines,
  businessYearlyCost,
  businessYearlyGross,
  businessYearlyHappiness,
  businessYearlyIncome,
  buyBusiness,
  ownedBusinesses,
  ownsBusiness,
  sellBusiness,
} from './business';
import { createNewGame, gameReducer } from './reducer';
import { SAVE_VERSION, parseSave, serializeState } from './save';
import {
  buyTradeGood,
  sellTradeGood,
  tradeBought,
  tradeBuyLockReason,
  tradeBuyRemaining,
  tradeGoodsBuyableAt,
  tradeGoodsSellableAt,
  tradeProfitPerUnit,
  tradeSellLockReason,
  tradeStockOf,
  tradeSummaryLines,
} from './trade';
import type { CharacterInput, GameState } from '../types/game';

const INPUT: CharacterInput = {
  name: 'Arka',
  gender: 'male',
  appearance: { hairColor: '#2b1846', skinColor: '#e8c39e', eyeColor: '#4a2b74', hairStyle: 'short' },
  nature: 'brave',
  origin: 'commoner',
  attribute: 'fire',
};

const KEDAI = 'kedai-roti-hage';
const KIOS = 'kios-pasar-ibu-kota';
const KAIN = 'kain-tenun-hage';
const REMPAH = 'rempah-pelabuhan-raque';

function dash(overrides: Partial<GameState> = {}, opts: { level?: number; reputation?: number; yul?: number; location?: string } = {}): GameState {
  const base = createNewGame(INPUT, 21, '2026-01-01T00:00:00.000Z');
  return {
    ...base,
    phase: 'dashboard',
    character: {
      ...base.character,
      age: 25,
      level: opts.level ?? 40,
      stats: {
        ...base.character.stats,
        reputation: opts.reputation ?? 100,
        yul: opts.yul ?? 100000,
      },
    },
    world: { ...base.world, locationId: opts.location ?? 'hage' },
    ...overrides,
  };
}

describe('Tahap 40 — Ekonomi lanjutan: usaha & pasar lanjutan (v34)', () => {
  it('katalog usaha valid: id unik, terurut termurah, pendapatan bersih positif, syarat wajar', () => {
    expect(BUSINESSES.length).toBeGreaterThanOrEqual(5);
    expect(new Set(BUSINESSES.map((b) => b.id)).size).toBe(BUSINESSES.length);
    for (let i = 0; i < BUSINESSES.length; i++) {
      const b = BUSINESSES[i]!;
      expect(b.harga).toBeGreaterThan(0);
      expect(b.pendapatanTahunan).toBeGreaterThan(b.biayaTahunan);
      expect(businessNetIncome(b)).toBe(b.pendapatanTahunan - b.biayaTahunan);
      expect(b.kebahagiaanTahunan).toBeGreaterThanOrEqual(0);
      expect(b.reputasi).toBeGreaterThanOrEqual(0);
      expect(b.syarat.minLevel).toBeGreaterThan(0);
      expect(b.syarat.minReputation).toBeGreaterThan(0);
      if (i > 0) expect(b.harga).toBeGreaterThan(BUSINESSES[i - 1]!.harga);
      expect(getBusiness(b.id)?.name).toBe(b.name);
    }
    expect(getBusiness('tidak-ada')).toBeUndefined();
  });

  it('katalog komoditas valid: harga jual di atas harga beli, lokasi sumber & tujuan dikenal', () => {
    expect(TRADE_GOODS.length).toBeGreaterThanOrEqual(5);
    expect(new Set(TRADE_GOODS.map((g) => g.id)).size).toBe(TRADE_GOODS.length);
    for (const g of TRADE_GOODS) {
      expect(g.hargaBeli).toBeGreaterThan(0);
      expect(g.hargaJual).toBeGreaterThan(g.hargaBeli);
      expect(tradeProfitPerUnit(g)).toBe(g.hargaJual - g.hargaBeli);
      expect(g.lokasiBeli.length).toBeGreaterThan(0);
      expect(g.lokasiJual.length).toBeGreaterThan(0);
      expect(g.batasBeliPerTahun).toBeGreaterThan(0);
      expect(tradeSummaryLines(g).some((l) => l.includes('Untung'))).toBe(true);
      expect(getTradeGood(g.id)?.name).toBe(g.name);
    }
    expect(getTradeGood('tidak-ada')).toBeUndefined();
  });

  it('membuka usaha memotong Yul, memberi reputasi sekali, dan mencatat jurnal', () => {
    const state = dash({}, { yul: 5000, reputation: 10 });
    const def = getBusiness(KEDAI)!;
    expect(businessLockReason(state, KEDAI)).toBeNull();
    const next = buyBusiness(state, KEDAI);
    expect(ownsBusiness(next, KEDAI)).toBe(true);
    expect(next.character.stats.yul).toBe(5000 - def.harga);
    expect(next.character.stats.reputation).toBe(10 + def.reputasi);
    expect(next.actions.businesses).toEqual([KEDAI]);
    expect(next.journal[next.journal.length - 1]!.yang).toBe('Usaha');
    expect(next.journal[next.journal.length - 1]!.judul).toContain(def.name);
    expect(businessLockReason(next, KEDAI)).toContain('sudah');
    expect(buyBusiness(next, KEDAI)).toBe(next);
  });

  it('menolak usaha saat level, reputasi, atau Yul kurang, usaha tak dikenal, dan di luar fase kehidupan', () => {
    const lowLevel = dash({}, { level: 5 });
    expect(businessLockReason(lowLevel, KEDAI)).toBe('Butuh Level 16 (levelmu 5).');
    expect(buyBusiness(lowLevel, KEDAI)).toBe(lowLevel);

    const lowRep = dash({}, { reputation: 2 });
    expect(businessLockReason(lowRep, KEDAI)).toBe('Butuh Reputasi 10 (punyamu 2).');

    const poor = dash({}, { yul: 10 });
    expect(businessLockReason(poor, KIOS)).toContain('Butuh 2600 Yul');
    expect(buyBusiness(poor, KIOS)).toBe(poor);

    expect(businessLockReason(poor, 'tidak-ada')).toBe('Usaha tidak dikenal.');
    const notDashboard = { ...poor, phase: 'story' } as GameState;
    expect(businessLockReason(notDashboard, KEDAI)).toContain('fase kehidupan');
    expect(buyBusiness(notDashboard, KEDAI)).toBe(notDashboard);
  });

  it('Akhiri Tahun membayar pendapatan bersih + kebahagiaan usaha dan mencatat jurnal', () => {
    let state = dash({}, { yul: 10000, reputation: 100 });
    state = buyBusiness(state, KEDAI);
    state = buyBusiness(state, KIOS);
    const gross = getBusiness(KEDAI)!.pendapatanTahunan + getBusiness(KIOS)!.pendapatanTahunan;
    const cost = getBusiness(KEDAI)!.biayaTahunan + getBusiness(KIOS)!.biayaTahunan;
    expect(businessYearlyGross(state)).toBe(gross);
    expect(businessYearlyCost(state)).toBe(cost);
    expect(businessYearlyIncome(state)).toBe(gross - cost);
    expect(businessYearlyHappiness(state)).toBe(
      getBusiness(KEDAI)!.kebahagiaanTahunan + getBusiness(KIOS)!.kebahagiaanTahunan,
    );
    expect(ownedBusinesses(state).map((b) => b.id)).toEqual([KEDAI, KIOS]);

    const yulBefore = state.character.stats.yul;
    const happyBefore = state.actions.happiness;
    const next = endYear(state);
    expect(next.character.stats.yul).toBe(yulBefore + businessYearlyIncome(state));
    expect(next.actions.happiness).toBe(Math.min(100, happyBefore + businessYearlyHappiness(state)));
    const usahaJournal = next.journal.filter((j) => j.yang === 'Usaha' && j.judul.includes('Pendapatan'));
    expect(usahaJournal).toHaveLength(1);
    expect(usahaJournal[0]!.teks).toContain(`+${businessYearlyIncome(state)} Yul`);
  });

  it('menjual usaha mengembalikan 60% harga dan menghentikan pendapatannya', () => {
    let state = dash({}, { yul: 5000, reputation: 10 });
    state = buyBusiness(state, KEDAI);
    const def = getBusiness(KEDAI)!;
    const value = businessSellValue(def);
    expect(value).toBe(Math.floor(def.harga * BUSINESS_SELL_RATIO));
    const yulBefore = state.character.stats.yul;
    const sold = sellBusiness(state, KEDAI);
    expect(ownsBusiness(sold, KEDAI)).toBe(false);
    expect(sold.character.stats.yul).toBe(yulBefore + value);
    expect(sold.actions.businesses).toEqual([]);
    expect(sold.journal[sold.journal.length - 1]!.judul).toContain('Menjual');
    expect(sold.character.stats.reputation).toBe(10 + def.reputasi);
    expect(sellBusiness(sold, KEDAI)).toBe(sold);
    const yulAfter = sold.character.stats.yul;
    expect(endYear(sold).character.stats.yul).toBe(yulAfter);
    const lines = businessSummaryLines(def);
    expect(lines.some((l) => l.includes('Bersih'))).toBe(true);
    expect(applyBusinessHappiness(99, state)).toBe(100);
  });

  it('reducer meneruskan BUY_BUSINESS / SELL_BUSINESS', () => {
    const state = dash({}, { yul: 5000, reputation: 10 });
    const bought = gameReducer(state, { type: 'BUY_BUSINESS', businessId: KEDAI });
    expect(ownsBusiness(bought, KEDAI)).toBe(true);
    expect(bought.character.stats.yul).toBe(5000 - getBusiness(KEDAI)!.harga);
    const sold = gameReducer(bought, { type: 'SELL_BUSINESS', businessId: KEDAI });
    expect(ownsBusiness(sold, KEDAI)).toBe(false);
    expect(sold.character.stats.yul).toBe(5000 - getBusiness(KEDAI)!.harga + businessSellValue(getBusiness(KEDAI)!));
  });

  it('pasar lanjutan: beli komoditas di kota sumber, kuota tahunan, lalu jual untung di kota tujuan', () => {
    let state = dash({}, { location: 'hage', yul: 1000 });
    expect(tradeGoodsBuyableAt(state).map((g) => g.id)).toContain(KAIN);
    expect(tradeGoodsSellableAt(state).map((g) => g.id)).toHaveLength(0);
    const def = getTradeGood(KAIN)!;
    expect(tradeBuyLockReason(state, KAIN)).toBeNull();
    expect(tradeBuyLockReason(state, REMPAH)).toContain('Hanya dibeli di');
    expect(tradeBuyRemaining(state, def)).toBe(3);

    // Beli 3 unit (kuota penuh), unit ke-4 ditolak.
    state = buyTradeGood(state, KAIN);
    state = buyTradeGood(state, KAIN);
    state = buyTradeGood(state, KAIN);
    expect(tradeStockOf(state, KAIN)).toBe(3);
    expect(tradeBought(state, KAIN)).toBe(3);
    expect(tradeBuyRemaining(state, def)).toBe(0);
    expect(state.character.stats.yul).toBe(1000 - def.hargaBeli * 3);
    expect(state.journal[state.journal.length - 1]!.judul).toContain('Membeli');
    expect(tradeBuyLockReason(state, KAIN)).toContain('Kuota');
    expect(buyTradeGood(state, KAIN)).toBe(state);

    // Di Hage komoditas tidak bisa dijual.
    expect(tradeSellLockReason(state, KAIN)).toContain('Hanya dijual di');
    expect(sellTradeGood(state, KAIN)).toBe(state);

    // Pindah ke ibu kota: jual 2 unit untung.
    const atCity = { ...state, world: { ...state.world, locationId: 'ibu-kota' } };
    expect(tradeGoodsSellableAt(atCity).map((g) => g.id)).toContain(KAIN);
    expect(tradeSellLockReason(atCity, KAIN, 1)).toBeNull();
    expect(tradeSellLockReason(atCity, KAIN, 4)).toContain('tidak cukup');
    const yulBefore = atCity.character.stats.yul;
    const sold = sellTradeGood(atCity, KAIN, 2);
    expect(sold.character.stats.yul).toBe(yulBefore + def.hargaJual * 2);
    expect(tradeStockOf(sold, KAIN)).toBe(1);
    expect(sold.journal[sold.journal.length - 1]!.judul).toContain('Menjual');
    expect(sellTradeGood(sold, KAIN, 0)).toBe(sold);

    // Akhiri Tahun mereset kuota beli (stok tetap tersimpan).
    const nextYear = endYear({ ...state, world: { ...state.world, locationId: 'hage' } });
    expect(nextYear.actions.tradeBought).toEqual({});
    expect(tradeStockOf(nextYear, KAIN)).toBe(3);
    expect(tradeBought(nextYear, KAIN)).toBe(0);
  });

  it('pasar lanjutan menolak pembelian saat Yul kurang, komoditas tak dikenal, atau di luar fase kehidupan', () => {
    const poor = dash({}, { location: 'hage', yul: 5 });
    expect(tradeBuyLockReason(poor, KAIN)).toContain('Butuh 25 Yul');
    expect(buyTradeGood(poor, KAIN)).toBe(poor);
    expect(tradeBuyLockReason(poor, 'tidak-ada')).toBe('Komoditas tidak dikenal.');
    expect(tradeSellLockReason(poor, 'tidak-ada')).toBe('Komoditas tidak dikenal.');
    const notDashboard = { ...poor, phase: 'battle' } as GameState;
    expect(tradeBuyLockReason(notDashboard, KAIN)).toContain('fase kehidupan');
    expect(buyTradeGood(notDashboard, KAIN)).toBe(notDashboard);
  });

  it('reducer meneruskan BUY_TRADE_GOOD / SELL_TRADE_GOOD', () => {
    const start = dash({}, { location: 'hage', yul: 500 });
    const bought = gameReducer(start, { type: 'BUY_TRADE_GOOD', goodId: KAIN });
    expect(tradeStockOf(bought, KAIN)).toBe(1);
    const city = { ...bought, world: { ...bought.world, locationId: 'ibu-kota' } };
    const sold = gameReducer(city, { type: 'SELL_TRADE_GOOD', goodId: KAIN, amount: 1 });
    expect(tradeStockOf(sold, KAIN)).toBe(0);
    expect(sold.character.stats.yul).toBe(500 - getTradeGood(KAIN)!.hargaBeli + getTradeGood(KAIN)!.hargaJual);
  });

  it('save v34: usaha & stok dagang tervalidasi, round-trip, dan migrasi v33 → v34', () => {
    expect(SAVE_VERSION).toBe(34);
    let state = dash({}, { yul: 50000, reputation: 100, location: 'hage' });
    state = buyBusiness(state, KEDAI);
    state = buyTradeGood(state, KAIN);
    const parsed = parseSave(serializeState(state, 'x'));
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.state.actions.businesses).toEqual([KEDAI]);
      expect(parsed.state.actions.tradeStock).toEqual({ [KAIN]: 1 });
      expect(parsed.state.actions.tradeBought).toEqual({ [KAIN]: 1 });
    }

    const bad = (actions: Record<string, unknown>) =>
      parseSave({
        version: SAVE_VERSION,
        savedAt: 'x',
        state: { ...dash(), actions: { ...dash().actions, ...actions } },
      });
    expect(bad({ businesses: ['tidak-ada'] }).ok).toBe(false);
    expect(bad({ businesses: 'kedai-roti-hage' }).ok).toBe(false);
    expect(bad({ tradeStock: { palsu: 1 } }).ok).toBe(false);
    expect(bad({ tradeStock: { [KAIN]: -1 } }).ok).toBe(false);
    expect(bad({ tradeStock: { [KAIN]: 1.5 } }).ok).toBe(false);
    expect(bad({ tradeBought: { palsu: 1 } }).ok).toBe(false);
    expect(bad({ tradeBought: 'x' }).ok).toBe(false);

    const base = dash();
    const v33 = JSON.parse(JSON.stringify(base)) as Record<string, unknown>;
    v33.version = 33;
    const actions = v33.actions as Record<string, unknown>;
    delete actions.businesses;
    delete actions.tradeStock;
    delete actions.tradeBought;
    const journalBefore = (v33.journal as unknown[]).length;
    const migrated = parseSave({ version: 33, savedAt: 'x', state: v33 });
    expect(migrated.ok).toBe(true);
    if (migrated.ok) {
      expect(migrated.migratedFrom).toBe(33);
      expect(migrated.state.version).toBe(SAVE_VERSION);
      expect(migrated.state.actions.businesses).toEqual([]);
      expect(migrated.state.actions.tradeStock).toEqual({});
      expect(migrated.state.actions.tradeBought).toEqual({});
      expect(migrated.state.journal).toHaveLength(journalBefore + 1);
      const last = migrated.state.journal[migrated.state.journal.length - 1]!;
      expect(last.judul).toBe('Usaha & Pasar Lanjutan Tersedia');
      expect(last.yang).toBe('Ekonomi');
    }

    // Id asing pada simpan v33 dibuang, id valid dipertahankan.
    const mixed = JSON.parse(JSON.stringify(base)) as Record<string, unknown>;
    mixed.version = 33;
    const mixedActions = mixed.actions as Record<string, unknown>;
    mixedActions.businesses = [KEDAI, 'usaha-hantu', KIOS];
    mixedActions.tradeStock = { [KAIN]: 2, palsu: 5 };
    mixedActions.tradeBought = { [KAIN]: 1, palsu: 3 };
    const filtered = parseSave({ version: 33, savedAt: 'x', state: mixed });
    expect(filtered.ok).toBe(true);
    if (filtered.ok) {
      expect(filtered.state.actions.businesses).toEqual([KEDAI, KIOS]);
      expect(filtered.state.actions.tradeStock).toEqual({ [KAIN]: 2 });
      expect(filtered.state.actions.tradeBought).toEqual({ [KAIN]: 1 });
    }
  });
});
