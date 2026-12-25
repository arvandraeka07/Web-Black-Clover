import { describe, expect, it } from 'vitest';
import type { CharacterInput, GameState, LegacyState } from '../types/game';
import { createNewGame } from './reducer';
import {
  LEGACY_MAX_LIVES,
  OLD_AGE_LIMIT,
  canInherit,
  emptyLegacy,
  legacyBonus,
  legacyBonusLabel,
  legacyFromState,
  legacyRankBonus,
  retireLife,
} from './legacy';
import { endMonth } from './actions';

const INPUT: CharacterInput = {
  name: 'Arka',
  gender: 'male',
  appearance: { hairColor: '#3b2a1e', skinColor: '#e8c39e', eyeColor: '#2f8f74', hairStyle: 'short' },
  nature: 'brave',
  origin: 'commoner',
  attribute: 'fire',
};

function newState(seed = 7): GameState {
  return createNewGame(INPUT, seed, '2026-01-01T00:00:00.000Z');
}

const LEGACY: LegacyState = { lives: 2, bestRank: 'Knight Senior', totalReputation: 120, names: ['Aria', 'Baku'] };

describe('warisan lintas kehidupan', () => {
  it('emptyLegacy tidak memberi bonus sama sekali', () => {
    expect(legacyBonus(emptyLegacy())).toEqual({ maxHp: 0, maxMana: 0, magicPower: 0, luck: 0, yul: 0 });
    expect(legacyBonusLabel(emptyLegacy())).toBe('Belum ada warisan');
  });

  it('legacyFromState menambah satu kehidupan, menyimpan pangkat, dan mencatat nama', () => {
    const base = newState();
    const state: GameState = {
      ...base,
      phase: 'dashboard',
      character: { ...base.character, name: 'Lumi', rank: 'Knight Elit', stats: { ...base.character.stats, reputation: 44 } },
    };
    const legacy = legacyFromState(state);
    expect(legacy.lives).toBe(1);
    expect(legacy.bestRank).toBe('Knight Elit');
    expect(legacy.totalReputation).toBe(44);
    expect(legacy.names).toEqual(['Lumi']);
  });

  it('legacyFromState mengakumulasi reputasi dan membatasi jejak nama 8 terakhir', () => {
    const base = newState();
    const prev: LegacyState = { lives: 9, bestRank: 'Junior Kelas 5', totalReputation: 500, names: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'] };
    const state: GameState = {
      ...base,
      phase: 'dashboard',
      legacy: prev,
      character: { ...base.character, name: 'I', stats: { ...base.character.stats, reputation: 10 } },
    };
    const legacy = legacyFromState(state);
    expect(legacy.lives).toBe(10);
    expect(legacy.totalReputation).toBe(510);
    expect(legacy.names).toEqual(['B', 'C', 'D', 'E', 'F', 'G', 'H', 'I']);
  });

  it('nama yang sama tidak dicatat dua kali', () => {
    const base = newState();
    const state: GameState = {
      ...base,
      phase: 'dashboard',
      legacy: { ...LEGACY, names: ['Aria'] },
      character: { ...base.character, name: 'Aria' },
    };
    expect(legacyFromState(state).names).toEqual(['Aria']);
  });

  it('bonus per generasi berskala linear dan dibatasi LEGACY_MAX_LIVES', () => {
    expect(legacyBonus({ ...emptyLegacy(), lives: 3 })).toMatchObject({ maxHp: 18, maxMana: 9, magicPower: 3, luck: 3 });
    const capped = legacyBonus({ ...emptyLegacy(), lives: LEGACY_MAX_LIVES + 5 });
    const atCap = legacyBonus({ ...emptyLegacy(), lives: LEGACY_MAX_LIVES });
    expect(capped).toEqual(atCap);
    expect(atCap.maxHp).toBe(LEGACY_MAX_LIVES * 6);
  });

  it('pangkat terbaik memberi bonus bertingkat; pangkat rendah tanpa bonus', () => {
    expect(legacyRankBonus({ ...emptyLegacy(), bestRank: 'Junior Kelas 5' })).toEqual({
      maxHp: 0, maxMana: 0, magicPower: 0, luck: 0, yul: 0,
    });
    const senior = legacyRankBonus({ ...emptyLegacy(), bestRank: 'Knight Senior' });
    expect(senior.maxMana).toBeGreaterThan(0);
    const wk = legacyRankBonus({ ...emptyLegacy(), bestRank: 'Wizard King' });
    expect(wk.yul).toBeGreaterThan(senior.yul);
    expect(wk.maxMana).toBeGreaterThan(senior.maxMana);
  });

  it('legacyBonusLabel memuat Yul hanya bila ada bonus pangkat', () => {
    expect(legacyBonusLabel({ ...emptyLegacy(), lives: 1 })).not.toContain('Yul');
    expect(legacyBonusLabel({ ...emptyLegacy(), lives: 1, bestRank: 'Wizard King' })).toContain('Yul');
  });

  it('canInherit hanya untuk fase kehidupan lanjut', () => {
    const base = newState();
    expect(canInherit(base)).toBe(false);
    expect(canInherit({ ...base, phase: 'dashboard' })).toBe(true);
    expect(canInherit({ ...base, phase: 'epilogue' })).toBe(false);
  });

  it('retireLife membawa ke fase epilog dan mencatat jurnal', () => {
    const base = newState();
    const state: GameState = { ...base, phase: 'dashboard' };
    const next = retireLife(state, 'pensiun');
    expect(next.phase).toBe('epilogue');
    expect(next.legacy.lives).toBe(1);
    expect(next.actions.pendingEventId).toBeNull();
    const last = next.journal[next.journal.length - 1];
    expect(last.yang).toBe('Warisan');
    expect(last.judul).toContain('Kehidupan 1');
    expect(next.journal.length).toBe(state.journal.length + 1);
  });

  it('endMonth menutup kehidupan secara otomatis pada usia tua', () => {
    const base = newState();
    const old: GameState = {
      ...base,
      phase: 'dashboard',
      character: { ...base.character, age: OLD_AGE_LIMIT },
      actions: { ...base.actions, month: 12 },
    };
    const next = endMonth(old);
    expect(next.phase).toBe('epilogue');
    expect(next.legacy.lives).toBe(1);
    expect(next.journal[next.journal.length - 1].teks).toContain('menutup usia');
  });

  it('endMonth tetap berjalan normal sebelum usia tua', () => {
    const base = newState();
    const state: GameState = {
      ...base,
      phase: 'dashboard',
      character: { ...base.character, age: OLD_AGE_LIMIT - 2 },
      actions: { ...base.actions, month: 12 },
    };
    const next = endMonth(state);
    expect(next.phase).toBe('dashboard');
    expect(next.character.age).toBe(OLD_AGE_LIMIT - 1);
  });

  it('bonus warisan terpakai pada statistik awal karakter baru', () => {
    const plain = createNewGame(INPUT, 5, '2026-01-01T00:00:00.000Z');
    const heir = createNewGame(INPUT, 5, '2026-01-01T00:00:00.000Z', { ...emptyLegacy(), lives: 3 });
    expect(heir.character.stats.maxHp).toBe(plain.character.stats.maxHp + 18);
    expect(heir.character.stats.maxMana).toBe(plain.character.stats.maxMana + 9);
    expect(heir.legacy.lives).toBe(3);
  });
});
