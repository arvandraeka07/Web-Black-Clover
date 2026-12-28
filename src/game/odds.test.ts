import { describe, expect, it } from 'vitest';
import { ATTRIBUTES, NATURES, ORIGINS, RARITY_LABELS } from '../data';
import {
  filterOdds,
  formatOddsChance,
  oddsTable,
  oddsTables,
  ODDS_RARITIES,
} from './odds';

describe('Peluang Takdir — tabel peluang (Tahap 21)', () => {
  it('menyusun tiga tabel sesuai jumlah data', () => {
    const tables = oddsTables();
    expect(tables.map((t) => t.key)).toEqual(['attribute', 'nature', 'origin']);
    expect(tables.map((t) => t.entries.length)).toEqual([ATTRIBUTES.length, NATURES.length, ORIGINS.length]);
    expect(tables[0]!.title).toBe('Grimoire (Atribut)');
    expect(tables[1]!.title).toBe('Sifat');
    expect(tables[2]!.title).toBe('Asal Keluarga');
  });

  it('total peluang tiap tabel mendekati 100% dan terurut menurun', () => {
    for (const table of oddsTables()) {
      const total = table.entries.reduce((sum, entry) => sum + entry.chance, 0);
      expect(total).toBeCloseTo(100, 5);
      for (let i = 1; i < table.entries.length; i++) {
        expect(table.entries[i - 1]!.chance).toBeGreaterThanOrEqual(table.entries[i]!.chance);
      }
      for (const entry of table.entries) {
        expect(entry.chance).toBeGreaterThan(0);
        expect(ODDS_RARITIES).toContain(entry.rarity);
      }
    }
  });

  it('asal keluarga seragam 25% dengan kelangkaan masing-masing', () => {
    const table = oddsTable('origin');
    expect(table.entries).toHaveLength(ORIGINS.length);
    for (const entry of table.entries) {
      expect(entry.chance).toBeCloseTo(100 / ORIGINS.length, 5);
    }
    expect(table.entries.find((e) => e.id === 'royal')!.rarity).toBe('legendaris');
    expect(table.entries.find((e) => e.id === 'commoner')!.rarity).toBe('umum');
  });

  it('rekap kelangkaan menjumlah ke 100% dan hitungannya cocok', () => {
    for (const table of oddsTables()) {
      const sum = table.rarityTotals.reduce((acc, r) => acc + r.chance, 0);
      expect(sum).toBeCloseTo(100, 5);
      expect(table.rarityTotals.reduce((acc, r) => acc + r.count, 0)).toBe(table.entries.length);
      for (const r of table.rarityTotals) {
        expect(r.label).toBe(RARITY_LABELS[r.rarity]);
        expect(r.count).toBeGreaterThan(0);
        expect(r.chance).toBeGreaterThan(0);
      }
    }
  });

  it('filterOdds menyaring sesuai kelangkaan dan "semua" mengembalikan utuh', () => {
    const table = oddsTable('attribute');
    expect(filterOdds(table.entries, 'semua')).toHaveLength(table.entries.length);
    const recap = table.rarityTotals.find((r) => r.rarity !== 'umum')!;
    const filtered = filterOdds(table.entries, recap.rarity);
    expect(filtered.length).toBe(recap.count);
    expect(filtered.every((e) => e.rarity === recap.rarity)).toBe(true);
    const total = filtered.reduce((sum, e) => sum + e.chance, 0);
    expect(total).toBeCloseTo(recap.chance, 5);
    expect(filterOdds(table.entries, 'mitos')).toHaveLength(table.rarityTotals.find((r) => r.rarity === 'mitos')?.count ?? 0);
  });

  it('formatOddsChance memakai koma desimal dan presisi adaptif', () => {
    expect(formatOddsChance(100)).toBe('100%');
    expect(formatOddsChance(50)).toBe('50%');
    expect(formatOddsChance(12.345)).toBe('12,3%');
    expect(formatOddsChance(7.5)).toBe('7,5%');
    expect(formatOddsChance(1.234)).toBe('1,23%');
    expect(formatOddsChance(0.0123)).toBe('0,012%');
    expect(formatOddsChance(Number.NaN)).toBe('0%');
  });
});
