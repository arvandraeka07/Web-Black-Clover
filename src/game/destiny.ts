// Tahap 18: Upacara Takdir — undian pembuka ala spin BitGrimoire untuk Atribut Grimoire,
// Sifat, dan Asal Keluarga. Fungsi murni berbasis rngState (mulberry32) agar hasil
// dapat diuji dan direproduksi. Tidak disimpan ke save: murni pembuatan karakter.

import {
  ATTRIBUTES,
  NATURES,
  ORIGINS,
  getAttribute,
  getNature,
  getOrigin,
} from '../data';
import type { AttributeId, NatureId, OriginId, Rarity } from '../types/game';
import { nextInt, weightedIndex } from './rng';

export type DestinyKey = 'attribute' | 'nature' | 'origin';

export const DESTINY_KEYS: DestinyKey[] = ['attribute', 'nature', 'origin'];

export interface DestinyRolls {
  attribute: AttributeId;
  nature: NatureId;
  origin: OriginId;
}

export type DestinyLocks = Record<DestinyKey, boolean>;

/** Putaran dasar; setiap rebirth menambah 1 putaran (warisan terasa di pembukaan). */
export const DESTINY_BASE_SPINS = 5;

/** Jumlah putaran Upacara Takdir berdasarkan jumlah rebirth. */
export function destinySpins(rebirths = 0): number {
  return DESTINY_BASE_SPINS + Math.max(0, Math.floor(rebirths));
}

export function emptyLocks(): DestinyLocks {
  return { attribute: false, nature: false, origin: false };
}

/** Putaran masih bisa dipakai bila sisa > 0 dan ada minimal satu slot yang tidak dikunci. */
export function canSpin(locks: DestinyLocks, spinsLeft: number): boolean {
  return spinsLeft > 0 && DESTINY_KEYS.some((key) => !locks[key]);
}

export function lockedCount(locks: DestinyLocks): number {
  return DESTINY_KEYS.filter((key) => locks[key]).length;
}

/** Tingkat kelangkaan tampilan untuk Asal Keluarga (tidak ada rarity bawaan di origins.json). */
export const ORIGIN_RARITY: Record<OriginId, Rarity> = {
  royal: 'legendaris',
  noble: 'langka',
  forsaken: 'tidak-biasa',
  commoner: 'umum',
};

export interface DestinyRollPiece {
  id: string;
  rarity: Rarity;
  rngState: number;
}

/** Undi satu slot Takdir. Atribut & Sifat memakai bobot data; Asal diundi seragam. */
export function rollDestinyPiece(key: DestinyKey, rngState: number): DestinyRollPiece {
  if (key === 'attribute') {
    const step = weightedIndex(rngState, ATTRIBUTES.map((a) => a.weight));
    const picked = ATTRIBUTES[step.value] ?? ATTRIBUTES[0]!;
    return { id: picked.id, rarity: picked.rarity, rngState: step.state };
  }
  if (key === 'nature') {
    const step = weightedIndex(rngState, NATURES.map((n) => n.weight));
    const picked = NATURES[step.value] ?? NATURES[0]!;
    return { id: picked.id, rarity: picked.rarity, rngState: step.state };
  }
  const step = nextInt(rngState, 0, ORIGINS.length - 1);
  const picked = ORIGINS[step.value] ?? ORIGINS[0]!;
  return { id: picked.id, rarity: ORIGIN_RARITY[picked.id] ?? 'umum', rngState: step.state };
}

export interface DestinyRollResult {
  rolls: DestinyRolls;
  /** Urutan rngState setelah seluruh slot yang tidak dikunci diundi. */
  rngState: number;
  /** Slot yang baru saja diundi ulang (tidak dikunci). */
  rolled: DestinyKey[];
}

/**
 * Undi ulang semua slot yang TIDAK dikunci; slot terkunci mempertahankan nilai `current`.
 * Urutan undian selalu attribute → nature → origin agar deterministik.
 */
export function rollDestiny(
  locks: DestinyLocks,
  current: DestinyRolls,
  rngState: number,
): DestinyRollResult {
  let state = rngState;
  const rolls: DestinyRolls = { ...current };
  const rolled: DestinyKey[] = [];
  for (const key of DESTINY_KEYS) {
    if (locks[key]) continue;
    const piece = rollDestinyPiece(key, state);
    state = piece.rngState;
    if (key === 'attribute') rolls.attribute = piece.id as AttributeId;
    else if (key === 'nature') rolls.nature = piece.id as NatureId;
    else rolls.origin = piece.id as OriginId;
    rolled.push(key);
  }
  return { rolls, rngState: state, rolled };
}

/** Ringkasan satu baris hasil undian untuk log/UI, mis. "Api (Langka) · Berani · Bangsawan". */
export function destinySummary(rolls: DestinyRolls): string {
  const attr = getAttribute(rolls.attribute);
  const nature = getNature(rolls.nature);
  const origin = getOrigin(rolls.origin);
  return [attr?.name ?? rolls.attribute, nature?.name ?? rolls.nature, origin?.name ?? rolls.origin].join(' · ');
}

/** Kelangkaan tertinggi dari ketiga slot (untuk efek reveal). */
export function destinyRarity(rolls: DestinyRolls): Rarity {
  const order: Rarity[] = ['umum', 'tidak-biasa', 'langka', 'epik', 'legendaris', 'mitos'];
  const rarities: Rarity[] = [
    ORIGIN_RARITY[rolls.origin] ?? 'umum',
    getNature(rolls.nature)?.rarity ?? 'umum',
    getAttribute(rolls.attribute)?.rarity ?? 'umum',
  ];
  return rarities.reduce((best, r) => (order.indexOf(r) > order.indexOf(best) ? r : best), 'umum');
}
