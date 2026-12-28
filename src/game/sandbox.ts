// Tahap 23: Mode Sandbox — mulai langsung di dasbor dengan karakter yang bisa
// diatur bebas (atribut, sifat, asal, usia, level, pangkat, Yul). State sandbox
// ditandai `flags.sandbox` dan disimpan di kunci terpisah agar simpanan utama aman.

import { ATTRIBUTES, NATURES, ORIGINS } from '../data';
import type { AttributeId, GameState, NatureId, OriginId } from '../types/game';
import { OLD_AGE_LIMIT } from './actions';
import { emptyLegacy } from './legacy';
import { MAX_LEVEL } from './progression';
import { FINAL_RANK_INDEX, RANKS, rankName } from './ranks';
import { createNewGame } from './reducer';

export const SANDBOX_MIN_AGE = 6;
export const SANDBOX_MAX_YUL = 999999;
export const SANDBOX_DEFAULT_SQUAD = 'black-bulls';

export interface SandboxConfig {
  name: string;
  attribute: AttributeId;
  nature: NatureId;
  origin: OriginId;
  age: number;
  level: number;
  rankIndex: number;
  yul: number;
}

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  const num = typeof value === 'number' && Number.isFinite(value) ? Math.round(value) : fallback;
  return Math.max(min, Math.min(max, num));
}

/** Konfigurasi Sandbox bawaan: karakter dewasa level menengah siap bereksperimen. */
export function defaultSandboxConfig(): SandboxConfig {
  return {
    name: 'Pengembara',
    attribute: ATTRIBUTES[0]!.id,
    nature: NATURES[0]!.id,
    origin: 'commoner',
    age: 15,
    level: 10,
    rankIndex: 1,
    yul: 1000,
  };
}

/** Bersihkan konfigurasi dari input bebas: nama, id data, dan angka di-clamp ke rentang aman. */
export function sanitizeSandboxConfig(raw: Partial<Record<keyof SandboxConfig, unknown>>): SandboxConfig {
  const fallback = defaultSandboxConfig();
  const name = typeof raw.name === 'string' ? raw.name.trim().slice(0, 20) : '';
  const attribute = ATTRIBUTES.some((a) => a.id === raw.attribute) ? (raw.attribute as AttributeId) : fallback.attribute;
  const nature = NATURES.some((n) => n.id === raw.nature) ? (raw.nature as NatureId) : fallback.nature;
  const origin = ORIGINS.some((o) => o.id === raw.origin) ? (raw.origin as OriginId) : fallback.origin;
  return {
    name: name.length > 0 ? name : fallback.name,
    attribute,
    nature,
    origin,
    age: clampInt(raw.age, SANDBOX_MIN_AGE, OLD_AGE_LIMIT - 1, fallback.age),
    level: clampInt(raw.level, 1, MAX_LEVEL, fallback.level),
    rankIndex: clampInt(raw.rankIndex, 0, FINAL_RANK_INDEX, fallback.rankIndex),
    yul: clampInt(raw.yul, 0, SANDBOX_MAX_YUL, fallback.yul),
  };
}

/** Apakah state ini berasal dari Mode Sandbox. */
export function isSandbox(state: GameState | null | undefined): boolean {
  return Boolean(state && state.flags.sandbox === true);
}

/** Susun state Sandbox siap main: fase dashboard, stat sesuai konfigurasi, tanpa warisan. */
export function createSandboxState(raw: Partial<Record<keyof SandboxConfig, unknown>>, seed = 9001, createdAt = new Date().toISOString()): GameState {
  const config = sanitizeSandboxConfig(raw);
  const base = createNewGame(
    {
      name: config.name,
      gender: 'male',
      appearance: { hairColor: '#2b1846', skinColor: '#e8c39e', eyeColor: '#4a2b74', hairStyle: 'short' },
      nature: config.nature,
      origin: config.origin,
      attribute: config.attribute,
    },
    seed,
    createdAt,
    emptyLegacy(),
  );
  const rankStep = RANKS[config.rankIndex]!;
  const journalEntry = {
    id: 'sandbox-1',
    yang: 'Sandbox',
    judul: 'Mode Sandbox Dimulai',
    teks: `${config.name} memulai Mode Sandbox pada usia ${config.age} tahun. Semua pilihan bebas diubah selama bereksperimen.`,
    usia: config.age,
  };
  return {
    ...base,
    phase: 'dashboard',
    flags: { ...base.flags, sandbox: true },
    character: {
      ...base.character,
      age: config.age,
      level: config.level,
      exp: 0,
      attrPoints: 0,
      skillPoints: 0,
      rank: rankName(config.rankIndex),
      squad: SANDBOX_DEFAULT_SQUAD,
      stats: { ...base.character.stats, yul: config.yul, reputation: rankStep.reputation },
    },
    actions: {
      ...base.actions,
      year: 1,
      month: 1,
      ap: base.actions.apMax,
      missionsDone: rankStep.missions,
      pendingEventId: null,
      careerId: null,
    },
    journal: [journalEntry],
    journalCounter: Math.max(1, base.journalCounter),
  };
}

/** Ringkasan satu baris untuk tombol "Lanjutkan Sandbox". */
export function sandboxSummary(state: GameState): string {
  return `${state.character.name} · Lv ${state.character.level} · Usia ${state.character.age}`;
}
