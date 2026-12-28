import { describe, expect, it } from 'vitest';
import type { CharacterInput, GameState } from '../types/game';
import { endYear } from './actions';
import { createNewGame } from './reducer';
import {
  buildYearRecap,
  isYearRollover,
  recapChangeLabel,
  recapChangeTone,
} from './recap';

const INPUT: CharacterInput = {
  name: 'Arka',
  gender: 'male',
  appearance: { hairColor: '#3b2a1e', skinColor: '#e8c39e', eyeColor: '#2f8f74', hairStyle: 'short' },
  nature: 'brave',
  origin: 'commoner',
  attribute: 'fire',
};

function living(): GameState {
  const base = createNewGame(INPUT, 7, '2026-01-01T00:00:00.000Z');
  return {
    ...base,
    phase: 'dashboard',
    character: {
      ...base.character,
      age: 15,
      level: 3,
      exp: 10,
      attrPoints: 2,
      skillPoints: 1,
      rank: 'Junior Kelas 5',
    },
    actions: { ...base.actions, year: 2, ap: 0 },
  };
}

describe('ringkasan tahun: isYearRollover', () => {
  it('hanya true untuk dashboard → dashboard dengan tahun +1', () => {
    const before = living();
    const after = endYear(before);
    expect(isYearRollover(before, after)).toBe(true);
    expect(isYearRollover(null, after)).toBe(false);
    expect(isYearRollover(before, before)).toBe(false);
    expect(isYearRollover(before, { ...after, phase: 'epilogue' })).toBe(false);
  });
});

describe('ringkasan tahun: buildYearRecap', () => {
  it('mencatat tahun, usia, dan catatan jurnal baru dari Akhiri Tahun', () => {
    const before = living();
    const after = endYear(before);
    const recap = buildYearRecap(before, after);
    expect(recap.completedYear).toBe(2);
    expect(recap.nextYear).toBe(3);
    expect(recap.ageBefore).toBe(15);
    expect(recap.ageAfter).toBe(16);
    expect(recap.name).toBe('Arka');
    expect(recap.journal.length).toBe(after.journal.length - before.journal.length);
    expect(recap.journal.some((j) => j.judul === 'Usia 16 Tahun')).toBe(true);
    expect(recap.notable).toBe(true);
  });

  it('menghitung perubahan statistik dan mengecualikan hp/mana berjalan', () => {
    const before = living();
    const after: GameState = {
      ...before,
      character: {
        ...before.character,
        stats: {
          ...before.character.stats,
          maxHp: before.character.stats.maxHp + 8,
          magicPower: before.character.stats.magicPower + 2,
          reputation: before.character.stats.reputation - 3,
          hp: before.character.stats.hp - 40,
          mana: before.character.stats.mana + 10,
        },
      },
      actions: { ...before.actions, year: before.actions.year + 1 },
    };
    const recap = buildYearRecap(before, after);
    const keys = recap.changes.map((c) => c.key);
    expect(keys).toContain('maxHp');
    expect(keys).toContain('magicPower');
    expect(keys).toContain('reputation');
    expect(keys).not.toContain('hp');
    expect(keys).not.toContain('mana');
    const rep = recap.changes.find((c) => c.key === 'reputation')!;
    expect(recapChangeLabel(rep)).toBe('Reputasi -3');
    expect(recapChangeTone(rep)).toBe('turun');
    expect(recapChangeTone(recap.changes.find((c) => c.key === 'maxHp')!)).toBe('naik');
  });

  it('mendeteksi kenaikan level, poin atribut/skill, dan promosi pangkat', () => {
    const before = living();
    const after: GameState = {
      ...before,
      character: {
        ...before.character,
        level: 5,
        attrPoints: before.character.attrPoints + 6,
        skillPoints: before.character.skillPoints + 2,
        rank: 'Junior Kelas 4',
      },
      actions: { ...before.actions, year: before.actions.year + 1 },
    };
    const recap = buildYearRecap(before, after);
    expect(recap.levelsGained).toBe(2);
    expect(recap.levelBefore).toBe(3);
    expect(recap.levelAfter).toBe(5);
    expect(recap.attrPointsGained).toBe(6);
    expect(recap.skillPointsGained).toBe(2);
    expect(recap.promoted).toBe(true);
    expect(recap.rankAfter).toBe('Junior Kelas 4');
  });

  it('tahun tanpa perubahan tetap valid dengan changes kosong', () => {
    const before = living();
    const same = { ...before };
    const recap = buildYearRecap(before, same);
    expect(recap.changes).toEqual([]);
    expect(recap.journal).toEqual([]);
    expect(recap.levelsGained).toBe(0);
    expect(recap.promoted).toBe(false);
  });
});
