// Tahap 17 (v18): Rebirth — klan, ras, dan trait permanen lintas generasi.
// Bonus rebirth MENUMPUK di atas bonus warisan lama (bonus per generasi, pangkat terbaik,
// warisan anak), bukan menggantikannya. Semua fungsi murni.

import { CLANS, RACES, TRAITS, getClan, getRace, getTrait } from '../data';
import type { EffectMap, EffectTarget, LegacyState, StatKey, TraitDef } from '../types/game';
import { legacyBonus } from './legacy';
import { weightedIndex } from './rng';

/** Rebirth hanya bisa dijalani setelah minimal satu kehidupan selesai. */
export const REBIRTH_MIN_LIVES = 1;

export interface RebirthInput {
  clanId: string;
  raceId: string;
}

export interface RebirthResult {
  legacy: LegacyState;
  /** State RNG setelah undian trait. */
  rngState: number;
  /** Trait yang terundi (id traits.json). */
  traitId: string;
}

/** Apakah pemain sudah boleh menjalani rebirth (sudah menutup minimal satu kehidupan). */
export function canRebirth(legacy: LegacyState | undefined): boolean {
  return Math.max(0, legacy?.lives ?? 0) >= REBIRTH_MIN_LIVES;
}

/** Jumlah rebirth yang sudah dijalani. */
export function rebirthCount(legacy: LegacyState | undefined): number {
  return Math.max(0, Math.round(legacy?.rebirths ?? 0));
}

/** Kumpulkan efek dari sebuah peta efek ke akumulator (fungsi bantu murni). */
function accumulate(target: EffectMap, add: EffectMap | undefined): void {
  if (!add) return;
  for (const [key, value] of Object.entries(add) as [EffectTarget, number | undefined][]) {
    if (typeof value !== 'number' || value === 0) continue;
    target[key] = (target[key] ?? 0) + value;
  }
}

/**
 * Efek klan + ras yang sedang terpilih pada warisan. Ras menerapkan bonus lebih dulu,
 * lalu penalti ras. Tidak bergantung pada jumlah rebirth (pilihan terakhir yang berlaku).
 */
export function lineageEffects(legacy: LegacyState | undefined): EffectMap {
  const out: EffectMap = {};
  const clan = legacy?.clanId ? getClan(legacy.clanId) : undefined;
  if (clan) accumulate(out, clan.effects);
  const race = legacy?.raceId ? getRace(legacy.raceId) : undefined;
  if (race) {
    accumulate(out, race.effects);
    accumulate(out, race.penalti);
  }
  return out;
}

/** Efek seluruh trait yang pernah terundi (menumpuk). */
export function traitEffects(legacy: LegacyState | undefined): EffectMap {
  const out: EffectMap = {};
  for (const id of legacy?.traits ?? []) {
    const trait = getTrait(id);
    if (trait) accumulate(out, trait.effects);
  }
  return out;
}

/** Total efek permanen dari rebirth: klan + ras (bonus & penalti) + semua trait. */
export function rebirthEffects(legacy: LegacyState | undefined): EffectMap {
  const out: EffectMap = {};
  accumulate(out, lineageEffects(legacy));
  accumulate(out, traitEffects(legacy));
  return out;
}

/** Hanya efek yang bisa dipakai sebagai bonus statistik awal (tanpa EXP). */
export function rebirthStatEffects(legacy: LegacyState | undefined): EffectMap {
  const out: EffectMap = {};
  for (const [key, value] of Object.entries(rebirthEffects(legacy)) as [EffectTarget, number | undefined][]) {
    if (key === 'exp' || typeof value !== 'number' || value === 0) continue;
    out[key as StatKey] = value;
  }
  return out;
}

/** Apakah pemain sudah memiliki trait ini. */
export function hasTrait(legacy: LegacyState | undefined, traitId: string): boolean {
  return (legacy?.traits ?? []).includes(traitId);
}

/** Kumpulan trait yang masih bisa diundi (yang belum dimiliki). */
export function availableTraits(legacy: LegacyState | undefined): TraitDef[] {
  const owned = new Set(legacy?.traits ?? []);
  const fresh = TRAITS.filter((t) => !owned.has(t.id));
  // Bila semua trait sudah dimiliki, undian boleh mengulang (bonus menumpuk).
  return fresh.length > 0 ? fresh : [...TRAITS];
}

/** Undi satu trait berbobot dari kumpulan yang tersedia. */
export function rollTrait(
  legacy: LegacyState | undefined,
  rngState: number,
): { trait: TraitDef; rngState: number } {
  const pool = availableTraits(legacy);
  if (pool.length === 0) return { trait: TRAITS[0]!, rngState };
  const step = weightedIndex(
    rngState,
    pool.map((t) => t.weight),
  );
  return { trait: pool[step.value] ?? pool[0]!, rngState: step.state };
}

/**
 * Jalani rebirth: simpan klan & ras pilihan, undi satu trait baru, dan naikkan
 * penghitung rebirth. Trait lama tetap menumpuk; klan/ras mengikuti pilihan terakhir.
 */
export function applyRebirth(
  legacy: LegacyState | undefined,
  input: RebirthInput,
  rngState: number,
): RebirthResult {
  const base: LegacyState =
    legacy ?? {
      lives: 0,
      bestRank: '',
      totalReputation: 0,
      names: [],
      rebirths: 0,
      clanId: null,
      raceId: null,
      traits: [],
    };
  const clan = getClan(input.clanId) ?? CLANS[0]!;
  const race = getRace(input.raceId) ?? RACES[0]!;
  const rolled = rollTrait(base, rngState);
  return {
    legacy: {
      ...base,
      rebirths: rebirthCount(base) + 1,
      clanId: clan.id,
      raceId: race.id,
      traits: [...(base.traits ?? []), rolled.trait.id],
    },
    rngState: rolled.rngState,
    traitId: rolled.trait.id,
  };
}

/**
 * Gabungan ADITIF semua bonus lintas generasi: warisan lama (per generasi, pangkat,
 * warisan anak, Yul) + rebirth (klan, ras, trait). Tidak ada kunci yang saling menimpa.
 */
export function legacyTotalEffects(legacy: LegacyState | undefined): EffectMap {
  const out: EffectMap = {};
  accumulate(out, legacyBonus(legacy));
  accumulate(out, rebirthStatEffects(legacy));
  return out;
}

/** Label ringkas hasil rebirth untuk kartu/dasbor, mis. "Klan Verlaine · Elf · Mata Mana". */
export function rebirthLabel(legacy: LegacyState | undefined): string {
  const parts: string[] = [];
  const clan = legacy?.clanId ? getClan(legacy.clanId) : undefined;
  const race = legacy?.raceId ? getRace(legacy.raceId) : undefined;
  if (clan) parts.push(clan.name);
  if (race) parts.push(race.name);
  const traits = (legacy?.traits ?? []).map((id) => getTrait(id)?.name).filter((n): n is string => Boolean(n));
  if (traits.length > 0) parts.push(traits.join(', '));
  return parts.length === 0 ? 'Belum ada rebirth' : parts.join(' · ');
}

/** Ringkasan efek rebirth dalam bentuk beberapa baris teks (untuk UI). */
export function rebirthEffectLabels(legacy: LegacyState | undefined): string[] {
  const effects = rebirthEffects(legacy);
  const labels: Record<string, string> = {
    maxHp: 'Max HP',
    maxMana: 'Max Mana',
    magicPower: 'Magic Power',
    strength: 'Strength',
    defense: 'Defense',
    speed: 'Speed',
    intelligence: 'Intelligence',
    luck: 'Luck',
    reputation: 'Reputasi',
    yul: 'Yul',
  };
  const out: string[] = [];
  for (const [key, value] of Object.entries(effects) as [StatKey, number | undefined][]) {
    const label = labels[key];
    if (!label || typeof value !== 'number' || value === 0) continue;
    out.push(`${label} ${value > 0 ? '+' : ''}${value}`);
  }
  return out;
}
