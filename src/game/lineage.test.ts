import { describe, expect, it } from 'vitest';
import { LINEAGES, LINEAGE_WEIGHT_TOTAL, RARITY_LABELS, RARITY_ORDER, getLineage, getOrigin } from '../data';
import type { CharacterInput, GameState, Rarity, StatKey } from '../types/game';
import { createNewGame } from './reducer';
import { buildInitialStats, defaultBaseStats } from './progression';

const INPUT: CharacterInput = {
  name: 'Arka',
  gender: 'male',
  appearance: { hairColor: '#2b1846', skinColor: '#e8c39e', eyeColor: '#4a2b74', hairStyle: 'short' },
  nature: 'brave',
  origin: 'commoner',
  attribute: 'fire',
};

function dashboard(): GameState {
  const base = createNewGame(INPUT, 21, '2026-01-01T00:00:00.000Z');
  return { ...base, phase: 'dashboard', character: { ...base.character, age: 16 } };
}

/** Kelangkaan yang muncul di data, urut menurut RARITY_ORDER. */
function presentRarities(): Rarity[] {
  const seen = new Set(LINEAGES.map((l) => l.rarity));
  return RARITY_ORDER.filter((r) => seen.has(r));
}

describe('Kelangkaan garis keturunan', () => {
  it('setiap garis keturunan punya id unik, nama, dan deskripsi', () => {
    expect(LINEAGES.length).toBeGreaterThanOrEqual(40);
    expect(new Set(LINEAGES.map((l) => l.id)).size).toBe(LINEAGES.length);
    for (const l of LINEAGES) {
      expect(l.name.length).toBeGreaterThan(1);
      expect(l.description.length).toBeGreaterThan(10);
      expect(l.weight).toBeGreaterThan(0);
      expect(RARITY_ORDER).toContain(l.rarity);
    }
  });

  it('keenam tingkat kelangkaan terisi, dari umum sampai mitos', () => {
    expect(presentRarities()).toEqual(['umum', 'tidak-biasa', 'langka', 'epik', 'legendaris', 'mitos']);
    for (const r of RARITY_ORDER) {
      expect(RARITY_LABELS[r].length).toBeGreaterThan(0);
    }
  });

  it('total bobot menjumlah seluruh garis keturunan', () => {
    const sum = LINEAGES.reduce((acc, l) => acc + l.weight, 0);
    expect(LINEAGE_WEIGHT_TOTAL).toBeCloseTo(sum, 6);
  });

  it('kelangkaan lebih tinggi selalu lebih jarang', () => {
    // Garis keturunan tersembunyi (Elf) dikecualikan: bobotnya sengaja tetap agar arc Elf terasa mustahil.
    const maxWeight = (rarity: Rarity): number =>
      Math.max(...LINEAGES.filter((l) => l.rarity === rarity && !l.hidden).map((l) => l.weight));
    for (let i = 1; i < RARITY_ORDER.length; i++) {
      const lower = RARITY_ORDER[i - 1]!;
      const higher = RARITY_ORDER[i]!;
      expect(maxWeight(higher)).toBeLessThan(maxWeight(lower));
      expect(LINEAGES.some((l) => l.rarity === higher)).toBe(true);
    }
  });

  /** Kekuatan efek: 20 Yul dinilai setara 1 poin statistik. */
  const power = (effects: Record<string, number | undefined>): number =>
    Object.entries(effects).reduce((a, [k, v]) => a + (k === 'yul' ? (v ?? 0) / 20 : (v ?? 0)), 0);

  it('kelangkaan tinggi memberi bonus statistik lebih besar daripada tingkatan di bawahnya', () => {
    const peak = (rarity: Rarity): number => {
      const defs = LINEAGES.filter((l) => l.rarity === rarity && !l.hidden);
      return Math.max(...defs.map((l) => power(l.effects)));
    };
    for (let i = 1; i < RARITY_ORDER.length; i++) {
      expect(peak(RARITY_ORDER[i]!)).toBeGreaterThan(peak(RARITY_ORDER[i - 1]!));
    }
  });

  it('rata-rata kekuatan naik seiring tingkat kelangkaan', () => {
    const average = (rarity: Rarity): number => {
      const defs = LINEAGES.filter((l) => l.rarity === rarity && !l.hidden);
      return defs.reduce((a, l) => a + power(l.effects), 0) / defs.length;
    };
    for (let i = 1; i < RARITY_ORDER.length; i++) {
      expect(average(RARITY_ORDER[i]!)).toBeGreaterThan(average(RARITY_ORDER[i - 1]!));
    }
  });

  it('setiap efek garis keturunan menunjuk statistik yang ada', () => {
    const base = defaultBaseStats();
    const known = new Set(Object.keys(base));
    for (const l of LINEAGES) {
      for (const key of Object.keys(l.effects)) {
        expect(known.has(key)).toBe(true);
      }
    }
  });

  it('hanya garis keturunan tersembunyi yang menyembunyikan identitasnya', () => {
    const hidden = LINEAGES.filter((l) => l.hidden);
    expect(hidden.length).toBe(1);
    expect(hidden[0]!.rarity).toBe('mitos');
    const game = dashboard();
    // Garis keturunan yang tampil normal membawa revealed = true.
    expect(game.character.lineage.revealed || game.character.lineage.hidden).toBe(true);
  });

  it('efek garis keturunan benar-benar mengubah statistik awal dibanding tanpa efek', () => {
    const royal = getLineage('silvamillion')!;
    const bare = buildInitialStats('commoner', 'brave', {});
    const blessed = buildInitialStats('commoner', 'brave', royal.effects);
    expect(blessed.magicPower).toBeGreaterThan(bare.magicPower);
    expect(blessed.luck).toBeGreaterThan(bare.luck);
    expect(blessed.maxMana).toBeGreaterThan(bare.maxMana);
  });

  it('garis keturunan epik mengungguli umum pada statistik yang sama', () => {
    const common = getLineage('ayunan')!;
    const epic = getLineage('silva')!;
    const fromCommon = buildInitialStats('commoner', 'brave', common.effects);
    const fromEpic = buildInitialStats('commoner', 'brave', epic.effects);
    expect(fromEpic.magicPower).toBeGreaterThan(fromCommon.magicPower);
    expect(fromEpic.maxMana).toBeGreaterThan(fromCommon.maxMana);
  });

  it('semua kelangkaan menghasilkan statistik valid (tak ada NaN atau negatif)', () => {
    for (const rarity of RARITY_ORDER) {
      const defs = LINEAGES.filter((l) => l.rarity === rarity);
      for (const l of defs) {
        const stats = buildInitialStats('commoner', 'brave', l.effects);
        for (const [key, value] of Object.entries(stats) as [StatKey, number][]) {
          expect(Number.isFinite(value), `${l.name}.${key}`).toBe(true);
          expect(value, `${l.name}.${key}`).toBeGreaterThanOrEqual(0);
        }
      }
    }
  });

  it('asal memberi bonus yang terukur dan EXP latihan mengikuti trainingExpBonus', () => {
    const commoner = getOrigin('commoner')!;
    const royal = getOrigin('royal')!;
    expect(royal.trainingExpBonus).toBe(0);
    expect(commoner.trainingExpBonus).toBeGreaterThan(0);
    const fromCommon = buildInitialStats('commoner', 'brave', {});
    const fromRoyal = buildInitialStats('royal', 'brave', {});
    expect(fromRoyal.maxMana).toBeGreaterThan(fromCommon.maxMana);
    expect(fromRoyal.yul).toBeGreaterThan(fromCommon.yul);
  });
});
