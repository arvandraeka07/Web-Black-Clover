// Ras (race) sebagai slot Takdir: bonus statistik sekali saat kartu didapat, ditambah
// trait pasif yang memengaruhi aktivitas dan misi. Semua fungsi murni.
// Modul ini sengaja tidak mengimpor ./fate agar tidak terjadi impor melingkar.

import { FATE_CARDS, RARITY_ORDER } from '../data';
import type { EffectMap, FateCardDef, GameState, Rarity, Stats } from '../types/game';
import { applyStatEffects } from './progression';

/** Slot kategori Ras pada fateCards.json. */
export const RACE_SLOT = FATE_CARDS.findIndex((c) => c.id === 'ras');

export interface RaceTrait {
  /** Tambahan hasil positif aktivitas (mis. 0.1 = +10%). */
  activityBonus?: number;
  /** Tambahan EXP misi. */
  missionExp?: number;
  /** Tambahan EXP latihan. */
  trainingExp?: number;
  /** Tambahan (atau pengurangan) Yul dari aktivitas. */
  yulBonus?: number;
  text: string;
}

/** Trait pasif tiap ras, dicocokkan lewat nama kartu. */
export const RACE_TRAITS: Record<string, RaceTrait> = {
  Manusia: { text: 'Serba bisa: tanpa bonus khusus, tapi juga tanpa kelemahan.' },
  Kurcaci: { yulBonus: 0.15, text: 'Ahli tempa: +15% Yul dari aktivitas.' },
  'Penyihir Hutan': { activityBonus: 0.1, text: 'Selaras alam: +10% hasil positif aktivitas.' },
  Elf: { missionExp: 0.15, text: 'Ingatan panjang: +15% EXP dari misi pasukan.' },
  'Setengah Iblis': { trainingExp: 0.1, yulBonus: -0.05, text: 'Tenaga iblis: +10% EXP latihan, −5% Yul.' },
};

/** Kartu ras pada daftar indeks kartu, atau null bila belum diundi. */
export function raceCardFrom(cards: number[] | undefined): FateCardDef | null {
  if (RACE_SLOT < 0 || !cards) return null;
  const idx = cards[RACE_SLOT];
  if (idx === undefined || idx < 0) return null;
  return FATE_CARDS[RACE_SLOT]!.cards[idx] ?? null;
}

/** Kartu ras yang sedang aktif pada state. */
export function activeRaceCard(state: GameState): FateCardDef | null {
  return raceCardFrom(state.actions.fateCards);
}

export function raceTraitOf(card: FateCardDef | null): RaceTrait | null {
  if (!card) return null;
  return RACE_TRAITS[card.name] ?? null;
}

export function activeRaceTrait(state: GameState): RaceTrait | null {
  return raceTraitOf(activeRaceCard(state));
}

/** Nama ras aktif untuk ditampilkan, atau null bila belum diundi. */
export function raceName(state: GameState): string | null {
  return activeRaceCard(state)?.name ?? null;
}

/** Bonus hasil aktivitas dari ras (ditambahkan ke bonus Sifat). */
export function raceActivityBonus(state: GameState): number {
  return activeRaceTrait(state)?.activityBonus ?? 0;
}

/** Pengali EXP untuk misi pasukan. */
export function raceMissionExpMultiplier(state: GameState): number {
  return 1 + (activeRaceTrait(state)?.missionExp ?? 0);
}

/** Pengali EXP untuk aktivitas latihan. */
export function raceTrainingExpMultiplier(state: GameState): number {
  return 1 + (activeRaceTrait(state)?.trainingExp ?? 0);
}

/** Pengali Yul dari aktivitas. */
export function raceYulMultiplier(state: GameState): number {
  return Math.max(0, 1 + (activeRaceTrait(state)?.yulBonus ?? 0));
}

/** Bonus EXP tambahan dari kelangkaan ras: +2% per tingkat kelangkaan. */
export function raceRarityExpMultiplier(state: GameState): number {
  const card = activeRaceCard(state);
  if (!card) return 1;
  const rank = Math.max(0, RARITY_ORDER.indexOf(card.rarity as Rarity));
  return 1 + rank * 0.02;
}

function negate(effects: EffectMap): EffectMap {
  const out: EffectMap = {};
  for (const [k, v] of Object.entries(effects) as [keyof EffectMap, number | undefined][]) {
    if (typeof v === 'number' && v !== 0) out[k] = -v;
  }
  return out;
}

/**
 * Terapkan efek statistik kartu ras saat kartu berubah.
 * Bonus lama dikembalikan dulu agar mengganti ras tidak menumpuk bonus.
 */
export function applyRaceChange(stats: Stats, prev: FateCardDef | null, next: FateCardDef | null): Stats {
  if (prev?.name === next?.name) return stats;
  let out = stats;
  if (prev?.effects) out = applyStatEffects(out, negate(prev.effects));
  if (next?.effects) out = applyStatEffects(out, next.effects);
  return out;
}
