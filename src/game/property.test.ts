import { describe, expect, it } from 'vitest';
import { PROPERTIES, getProperty } from '../data';
import { endYear } from './actions';
import {
  PROPERTY_SELL_RATIO,
  applyPropertyHappiness,
  buyProperty,
  ownedProperties,
  ownsProperty,
  propertyLockReason,
  propertySellValue,
  propertySummaryLines,
  propertyYearlyHappiness,
  propertyYearlyIncome,
  sellProperty,
} from './property';
import { createNewGame, gameReducer } from './reducer';
import { SAVE_VERSION, parseSave, serializeState } from './save';
import type { CharacterInput, GameState } from '../types/game';

const INPUT: CharacterInput = {
  name: 'Arka',
  gender: 'male',
  appearance: { hairColor: '#2b1846', skinColor: '#e8c39e', eyeColor: '#4a2b74', hairStyle: 'short' },
  nature: 'brave',
  origin: 'commoner',
  attribute: 'fire',
};

/** State dashboard usia 16 dengan Yul bebas dan tanpa karier/pasangan. */
function dash(yul: number): GameState {
  const base = createNewGame(INPUT, 5, '2026-01-01T00:00:00.000Z');
  return {
    ...base,
    phase: 'dashboard',
    character: {
      ...base.character,
      age: 16,
      stats: { ...base.character.stats, yul, reputation: 10 },
    },
  };
}

const KAMAR = 'kamar-sewa-hage';
const RUMAH = 'rumah-kayu-hage';
const VILA = 'vila-bangsawan';

describe('Tahap 25 — Properti (v19)', () => {
  it('katalog properti valid: id unik, harga & sewa masuk akal, terurut termurah', () => {
    expect(PROPERTIES.length).toBeGreaterThanOrEqual(5);
    expect(new Set(PROPERTIES.map((p) => p.id)).size).toBe(PROPERTIES.length);
    for (let i = 0; i < PROPERTIES.length; i++) {
      const p = PROPERTIES[i]!;
      expect(p.harga).toBeGreaterThan(0);
      expect(p.pendapatanTahunan).toBeGreaterThan(0);
      expect(p.kebahagiaanTahunan).toBeGreaterThanOrEqual(0);
      expect(p.reputasi).toBeGreaterThanOrEqual(0);
      expect(p.deskripsi.length).toBeGreaterThan(20);
      if (i > 0) expect(p.harga).toBeGreaterThan(PROPERTIES[i - 1]!.harga);
      expect(getProperty(p.id)?.name).toBe(p.name);
    }
    expect(getProperty('tidak-ada')).toBeUndefined();
  });

  it('membeli properti memotong Yul, memberi reputasi sekali, dan mencatat jurnal', () => {
    const state = dash(5000);
    const def = getProperty(KAMAR)!;
    expect(propertyLockReason(state, KAMAR)).toBeNull();
    const next = buyProperty(state, KAMAR);
    expect(ownsProperty(next, KAMAR)).toBe(true);
    expect(next.character.stats.yul).toBe(5000 - def.harga);
    expect(next.character.stats.reputation).toBe(10 + def.reputasi);
    expect(next.actions.properties).toEqual([KAMAR]);
    expect(next.journal[next.journal.length - 1]!.yang).toBe('Properti');
    expect(next.journal[next.journal.length - 1]!.judul).toContain(def.name);
    // Tidak bisa dibeli dua kali.
    expect(propertyLockReason(next, KAMAR)).toContain('sudah');
    expect(buyProperty(next, KAMAR)).toBe(next);
    // Reputasi hanya sekali saat pembelian.
    const rumah = buyProperty(next, RUMAH);
    expect(rumah.character.stats.reputation).toBe(10 + getProperty(KAMAR)!.reputasi + getProperty(RUMAH)!.reputasi);
  });

  it('menolak pembelian saat Yul kurang, properti tak dikenal, atau di luar fase kehidupan', () => {
    const poor = dash(10);
    expect(propertyLockReason(poor, KAMAR)).toContain('Butuh');
    expect(buyProperty(poor, KAMAR)).toBe(poor);
    expect(propertyLockReason(poor, 'tidak-ada')).toBe('Properti tidak dikenal.');
    expect(buyProperty(poor, 'tidak-ada')).toBe(poor);
    const { phase: _phase, ...childhoodLike } = dash(1000);
    const notDashboard = { ...childhoodLike, phase: 'childhood' } as GameState;
    expect(propertyLockReason(notDashboard, KAMAR)).toContain('fase kehidupan');
    expect(buyProperty(notDashboard, KAMAR)).toBe(notDashboard);
  });

  it('Akhiri Tahun membayar pendapatan sewa + kebahagiaan properti dan mencatat jurnal', () => {
    let state = dash(5000);
    state = buyProperty(state, KAMAR);
    state = buyProperty(state, RUMAH);
    expect(propertyYearlyIncome(state)).toBe(getProperty(KAMAR)!.pendapatanTahunan + getProperty(RUMAH)!.pendapatanTahunan);
    expect(propertyYearlyHappiness(state)).toBe(getProperty(RUMAH)!.kebahagiaanTahunan);
    expect(ownedProperties(state).map((p) => p.id)).toEqual([KAMAR, RUMAH]);

    const yulBefore = state.character.stats.yul;
    const happyBefore = state.actions.happiness;
    const next = endYear(state);
    expect(next.actions.year).toBe(2);
    expect(next.character.stats.yul).toBe(yulBefore + propertyYearlyIncome(state));
    expect(next.actions.happiness).toBe(Math.min(100, happyBefore + propertyYearlyHappiness(state)));
    const propertyJournal = next.journal.filter((j) => j.yang === 'Properti' && j.judul.includes('Pendapatan'));
    expect(propertyJournal).toHaveLength(1);
    expect(propertyJournal[0]!.teks).toContain(`+${propertyYearlyIncome(state)} Yul`);
  });

  it('menjual properti mengembalikan 70% harga dan menghentikan pendapatannya', () => {
    let state = dash(1000);
    state = buyProperty(state, KAMAR);
    const def = getProperty(KAMAR)!;
    const sellValue = propertySellValue(def);
    expect(sellValue).toBe(Math.floor(def.harga * PROPERTY_SELL_RATIO));
    const yulBefore = state.character.stats.yul;
    const sold = sellProperty(state, KAMAR);
    expect(ownsProperty(sold, KAMAR)).toBe(false);
    expect(sold.character.stats.yul).toBe(yulBefore + sellValue);
    expect(sold.actions.properties).toEqual([]);
    expect(sold.journal[sold.journal.length - 1]!.judul).toContain('Menjual');
    // Reputasi tidak ditarik kembali.
    expect(sold.character.stats.reputation).toBe(10 + def.reputasi);
    // Menjual lagi atau menjual yang bukan milik tidak mengubah apa pun.
    expect(sellProperty(sold, KAMAR)).toBe(sold);
    expect(sellProperty(state, VILA)).toBe(state);
    // Tahun berikutnya tanpa properti: tidak ada pemasukan sewa.
    const yulAfterSale = sold.character.stats.yul;
    const next = endYear(sold);
    expect(next.character.stats.yul).toBe(yulAfterSale);
    expect(next.journal.some((j) => j.judul.includes('Pendapatan Properti'))).toBe(false);
  });

  it('reducer meneruskan BUY_PROPERTY / SELL_PROPERTY dan ringkasan efek benar', () => {
    const state = dash(50000);
    const bought = gameReducer(state, { type: 'BUY_PROPERTY', propertyId: VILA });
    expect(ownsProperty(bought, VILA)).toBe(true);
    expect(bought.character.stats.yul).toBe(50000 - getProperty(VILA)!.harga);
    const sold = gameReducer(bought, { type: 'SELL_PROPERTY', propertyId: VILA });
    expect(ownsProperty(sold, VILA)).toBe(false);
    expect(sold.character.stats.yul).toBe(50000 - getProperty(VILA)!.harga + propertySellValue(getProperty(VILA)!));

    const lines = propertySummaryLines(getProperty(RUMAH)!);
    expect(lines.some((l) => l.includes('Sewa'))).toBe(true);
    expect(lines.some((l) => l.includes('Bahagia'))).toBe(true);
    expect(lines.some((l) => l.includes('Reputasi'))).toBe(true);
    // Properti tanpa kebahagiaan/reputasi tidak menampilkan chip nol.
    expect(propertySummaryLines(getProperty(KAMAR)!)).toHaveLength(1);
    expect(applyPropertyHappiness(99, bought)).toBe(100);
  });

  it('simpan v18 dimigrasi ke v19: properti kosong, id asing dibuang, catatan jurnal ditambahkan', () => {
    const base = dash(1000);
    const v18 = JSON.parse(JSON.stringify(base)) as Record<string, unknown>;
    v18.version = 18;
    const actions = v18.actions as Record<string, unknown>;
    delete actions.properties;
    const journalBefore = (v18.journal as unknown[]).length;
    const res = parseSave({ version: 18, savedAt: '2026-02-01T00:00:00.000Z', state: v18 });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.migratedFrom).toBe(18);
      expect(res.state.version).toBe(SAVE_VERSION);
      expect(res.state.actions.properties).toEqual([]);
      expect(res.state.journal).toHaveLength(journalBefore + 16);
      expect(res.state.journal[res.state.journal.length - 5]!.judul).toBe('Rekan & Roh Iblis Tersedia');
      expect(res.state.journal[res.state.journal.length - 5]!.yang).toBe('Party');
      expect(res.state.journal[res.state.journal.length - 16]!.judul).toBe('Properti Tersedia');
      expect(res.state.journal[res.state.journal.length - 16]!.yang).toBe('Properti');
      expect(res.state.journal[res.state.journal.length - 15]!.judul).toBe('Chapter 2 Tersedia');
      expect(res.state.journal[res.state.journal.length - 15]!.yang).toBe('Cerita');
      expect(res.state.journal[res.state.journal.length - 14]!.judul).toBe('Chapter 3 Tersedia');
      expect(res.state.journal[res.state.journal.length - 14]!.yang).toBe('Cerita');
      expect(res.state.journal[res.state.journal.length - 13]!.judul).toBe('Chapter 4 Tersedia');
      expect(res.state.journal[res.state.journal.length - 13]!.yang).toBe('Cerita');
      expect(res.state.journal[res.state.journal.length - 12]!.judul).toBe('Chapter 5 Tersedia');
      expect(res.state.journal[res.state.journal.length - 12]!.yang).toBe('Cerita');
      expect(res.state.journal[res.state.journal.length - 11]!.judul).toBe('Chapter 6 Tersedia');
      expect(res.state.journal[res.state.journal.length - 11]!.yang).toBe('Cerita');
      expect(res.state.journal[res.state.journal.length - 10]!.judul).toBe('Chapter 7 Tersedia');
      expect(res.state.journal[res.state.journal.length - 10]!.yang).toBe('Cerita');
      expect(res.state.journal[res.state.journal.length - 9]!.judul).toBe('Chapter 8 Tersedia');
      expect(res.state.journal[res.state.journal.length - 9]!.yang).toBe('Cerita');
      expect(res.state.journal[res.state.journal.length - 8]!.judul).toBe('Chapter 9 Tersedia');
      expect(res.state.journal[res.state.journal.length - 8]!.yang).toBe('Cerita');
      expect(res.state.journal[res.state.journal.length - 7]!.judul).toBe('Chapter 10 Tersedia');
      expect(res.state.journal[res.state.journal.length - 7]!.yang).toBe('Cerita');
      expect(res.state.journal[res.state.journal.length - 6]!.judul).toBe('Chapter 11 Tersedia');
      expect(res.state.journal[res.state.journal.length - 6]!.yang).toBe('Cerita');
    }

    // Id asing pada simpan lama dibuang, id valid dipertahankan.
    const mixed = JSON.parse(JSON.stringify(base)) as Record<string, unknown>;
    mixed.version = 18;
    (mixed.actions as Record<string, unknown>).properties = [KAMAR, 'rumah-hantu', RUMAH];
    const filtered = parseSave({ version: 18, savedAt: 'x', state: mixed });
    expect(filtered.ok).toBe(true);
    if (filtered.ok) expect(filtered.state.actions.properties).toEqual([KAMAR, RUMAH]);
  });

  it('simpan v19 mempertahankan properti dan menolak daftar properti rusak', () => {
    const state = buyProperty(dash(5000), KAMAR);
    const parsed = parseSave(serializeState(state, 'x'));
    expect(parsed.ok).toBe(true);
    if (parsed.ok) expect(parsed.state.actions.properties).toEqual([KAMAR]);

    const bad = (properties: unknown) =>
      parseSave({
        version: SAVE_VERSION,
        savedAt: 'x',
        state: { ...dash(1000), actions: { ...dash(1000).actions, properties } },
      });
    expect(bad(['tidak-ada']).ok).toBe(false);
    expect(bad('kamar-sewa-hage').ok).toBe(false);
    expect(bad([123]).ok).toBe(false);
  });
});
