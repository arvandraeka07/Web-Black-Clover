import { describe, expect, it } from 'vitest';
import { ATTRIBUTES, NATURES, ORIGINS } from '../data';
import { OLD_AGE_LIMIT } from './actions';
import { MAX_LEVEL } from './progression';
import { FINAL_RANK_INDEX, RANKS, rankName } from './ranks';
import { createNewGame } from './reducer';
import {
  SANDBOX_DEFAULT_SQUAD,
  SANDBOX_MAX_YUL,
  SANDBOX_MIN_AGE,
  createSandboxState,
  defaultSandboxConfig,
  isSandbox,
  sandboxSummary,
  sanitizeSandboxConfig,
} from './sandbox';
import {
  AUTOSAVE_KEY,
  createMemoryStorage,
  loadAutosave,
  loadSandbox,
  peekSandbox,
  saveAutosave,
  saveSandbox,
  clearSandbox,
} from './storage';
import type { CharacterInput } from '../types/game';

const INPUT: CharacterInput = {
  name: 'Arka',
  gender: 'male',
  appearance: { hairColor: '#2b1846', skinColor: '#e8c39e', eyeColor: '#4a2b74', hairStyle: 'short' },
  nature: 'brave',
  origin: 'commoner',
  attribute: 'fire',
};

describe('Mode Sandbox — logika murni (Tahap 23)', () => {
  it('konfigurasi bawaan valid dan lolos sanitasi tanpa berubah', () => {
    const def = defaultSandboxConfig();
    expect(sanitizeSandboxConfig(def)).toEqual(def);
    expect(def.age).toBeGreaterThanOrEqual(SANDBOX_MIN_AGE);
    expect(def.level).toBeGreaterThanOrEqual(1);
    expect(def.level).toBeLessThanOrEqual(MAX_LEVEL);
  });

  it('sanitasi membatasi angka, nama kosong, dan id asing', () => {
    const clean = sanitizeSandboxConfig({
      name: '   ',
      attribute: 'tidak-ada',
      nature: 'entah',
      origin: 'mars',
      age: 999,
      level: -5,
      rankIndex: 999,
      yul: 10_000_000,
    });
    expect(clean.name).toBe('Pengembara');
    expect(clean.attribute).toBe(ATTRIBUTES[0]!.id);
    expect(clean.nature).toBe(NATURES[0]!.id);
    expect(clean.origin).toBe('commoner');
    expect(clean.age).toBe(OLD_AGE_LIMIT - 1);
    expect(clean.level).toBe(1);
    expect(clean.rankIndex).toBe(FINAL_RANK_INDEX);
    expect(clean.yul).toBe(SANDBOX_MAX_YUL);

    const low = sanitizeSandboxConfig({ age: 1, level: 999, rankIndex: -3, yul: -50, name: 'Nama Yang Sangat Panjang Sekali Sampai Terpotong' });
    expect(low.age).toBe(SANDBOX_MIN_AGE);
    expect(low.level).toBe(MAX_LEVEL);
    expect(low.rankIndex).toBe(0);
    expect(low.yul).toBe(0);
    expect(low.name.length).toBeLessThanOrEqual(20);
  });

  it('createSandboxState langsung membuka dasbor dengan stat sesuai konfigurasi', () => {
    const state = createSandboxState(
      { name: 'Uji', attribute: 'water', nature: 'calm', origin: 'noble', age: 25, level: 30, rankIndex: 4, yul: 5000 },
      42,
      '2026-02-02T00:00:00.000Z',
    );
    expect(state.phase).toBe('dashboard');
    expect(isSandbox(state)).toBe(true);
    expect(state.character.name).toBe('Uji');
    expect(state.character.age).toBe(25);
    expect(state.character.level).toBe(30);
    expect(state.character.rank).toBe(rankName(4));
    expect(state.character.squad).toBe(SANDBOX_DEFAULT_SQUAD);
    expect(state.character.stats.yul).toBe(5000);
    expect(state.character.stats.reputation).toBe(RANKS[4]!.reputation);
    expect(state.character.attribute).toBe('water');
    expect(state.character.nature).toBe('calm');
    expect(state.character.origin).toBe('noble');
    expect(state.actions.year).toBe(1);
    expect(state.actions.ap).toBe(state.actions.apMax);
    expect(state.actions.apMax).toBe(12);
    expect(state.actions.missionsDone).toBe(RANKS[4]!.missions);
    expect(state.journal[0]!.yang).toBe('Sandbox');
    expect(state.legacy.lives).toBe(0);
  });

  it('game biasa tidak dianggap Sandbox dan ringkasan sandbox mudah dibaca', () => {
    const normal = createNewGame(INPUT, 5, '2026-01-01T00:00:00.000Z');
    expect(isSandbox(normal)).toBe(false);
    expect(isSandbox(null)).toBe(false);
    const sandbox = createSandboxState({ name: 'Uji', age: 18, level: 7 });
    expect(sandboxSummary(sandbox)).toBe('Uji · Lv 7 · Usia 18');
  });

  it('simpanan Sandbox memakai kunci terpisah dan tidak menimpa autosave utama', () => {
    const storage = createMemoryStorage();
    const main = createNewGame(INPUT, 5, '2026-01-01T00:00:00.000Z');
    const sandbox = createSandboxState({ name: 'Eksperimen', age: 20, level: 12 });
    expect(saveAutosave(storage, main, '2026-01-02T00:00:00.000Z')).toBe(true);
    expect(saveSandbox(storage, sandbox, '2026-01-03T00:00:00.000Z')).toBe(true);

    const mainLoaded = loadAutosave(storage);
    expect(mainLoaded.ok).toBe(true);
    if (mainLoaded.ok) {
      expect(mainLoaded.state.character.name).toBe('Arka');
      expect(isSandbox(mainLoaded.state)).toBe(false);
    }
    const sandboxLoaded = loadSandbox(storage);
    expect(sandboxLoaded.ok).toBe(true);
    if (sandboxLoaded.ok) {
      expect(sandboxLoaded.state.character.name).toBe('Eksperimen');
      expect(sandboxLoaded.state.character.level).toBe(12);
    }
    expect(peekSandbox(storage)?.name).toBe('Eksperimen');
    expect(storage.getItem(AUTOSAVE_KEY)).not.toBeNull();

    clearSandbox(storage);
    expect(peekSandbox(storage)).toBeNull();
    expect(loadSandbox(storage).ok).toBe(false);
    expect(loadAutosave(storage).ok).toBe(true);
  });

  it('data ORIGINS yang tersedia tetap empat asal yang dikenali', () => {
    expect(ORIGINS.map((o) => o.id).sort()).toEqual(['commoner', 'forsaken', 'noble', 'royal']);
  });
});
