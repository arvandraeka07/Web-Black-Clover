import { CHILDHOOD_EVENTS, getOrigin } from '../data';
import type {
  Character,
  EffectMap,
  EventChoice,
  EventRequirement,
  Flags,
  GameEvent,
  StatKey,
  Stats,
  TrainingDef,
} from '../types/game';
import { applyStatEffects, gainExp, splitEffects, type GainExpResult } from './progression';
import { weightedIndex } from './rng';

/** Cooldown bawaan (dalam giliran/tahun) bila event tidak mendefinisikannya. */
export const DEFAULT_EVENT_COOLDOWN = 5;

/** Apakah syarat event/opsi terpenuhi. */
export function isRequirementMet(
  req: EventRequirement | undefined,
  character: Character,
  flags: Flags,
): boolean {
  if (!req) return true;
  if (req.origin && !req.origin.includes(character.origin)) return false;
  if (req.nature && !req.nature.includes(character.nature)) return false;
  if (req.keluarga && !req.keluarga.includes(character.lineage.id)) return false;
  if (typeof req.minAge === 'number' && character.age < req.minAge) return false;
  if (typeof req.maxAge === 'number' && character.age > req.maxAge) return false;
  if (typeof req.minLevel === 'number' && character.level < req.minLevel) return false;
  if (req.flag && !flags[req.flag]) return false;
  if (req.notFlag && flags[req.notFlag]) return false;
  if (req.minStat) {
    for (const [key, value] of Object.entries(req.minStat) as [StatKey, number | undefined][]) {
      if (typeof value === 'number' && character.stats[key] < value) return false;
    }
  }
  return true;
}

/** Event yang memenuhi syarat karakter. `ignoreCooldown` untuk fallback bila pool kosong. */
export function eligibleEvents(
  events: readonly GameEvent[],
  character: Character,
  flags: Flags,
  history: Record<string, number>,
  currentTurn: number,
  ignoreCooldown = false,
): GameEvent[] {
  return events.filter((event) => {
    if (!isRequirementMet(event.syarat, character, flags)) return false;
    if (!ignoreCooldown) {
      const last = history[event.id];
      const cooldown = event.cooldown || DEFAULT_EVENT_COOLDOWN;
      if (typeof last === 'number' && currentTurn - last < cooldown) return false;
    }
    return true;
  });
}

/** Pilih event masa kecil berikutnya secara berbobot. */
export function pickNextEvent(
  rngState: number,
  character: Character,
  flags: Flags,
  history: Record<string, number>,
  currentTurn: number,
): { event: GameEvent; rngState: number } {
  let pool = eligibleEvents(CHILDHOOD_EVENTS, character, flags, history, currentTurn, false);
  if (pool.length === 0) pool = eligibleEvents(CHILDHOOD_EVENTS, character, flags, history, currentTurn, true);
  if (pool.length === 0) pool = [...CHILDHOOD_EVENTS];
  const step = weightedIndex(
    rngState,
    pool.map((e) => e.bobot),
  );
  return { event: pool[step.value] ?? pool[0]!, rngState: step.state };
}

/** Indeks pilihan yang boleh dipilih pemain untuk event ini. */
export function availableChoiceIndices(event: GameEvent, character: Character, flags: Flags): number[] {
  const out: number[] = [];
  event.pilihan.forEach((choice, index) => {
    if (isRequirementMet(choice.syarat, character, flags)) out.push(index);
  });
  return out;
}

export interface AppliedEffects {
  stats: Stats;
  expApplied: number;
  levelResult: GainExpResult;
}

/** Terapkan efek stat + EXP (dengan pengali bonus EXP latihan) ke karakter. */
export function applyEffects(
  character: Character,
  effects: EffectMap | undefined,
  expMultiplier = 1,
): AppliedEffects {
  const { stats, exp } = splitEffects(effects);
  const nextStats = applyStatEffects(character.stats, stats);
  const withStats: Character = { ...character, stats: nextStats };
  const expApplied = Math.round(exp * expMultiplier);
  const levelResult = expApplied > 0 ? gainExp(withStats, expApplied) : { character: withStats, levelsGained: [] };
  return { stats: nextStats, expApplied, levelResult };
}

/** Tambahkan delta hubungan (dibatasi -100..100). */
export function applyRelationships(
  rel: Record<string, number>,
  delta: Record<string, number> | undefined,
): Record<string, number> {
  if (!delta) return { ...rel };
  const next = { ...rel };
  for (const [key, value] of Object.entries(delta)) {
    if (typeof value !== 'number' || value === 0) continue;
    next[key] = Math.max(-100, Math.min(100, (next[key] ?? 0) + value));
  }
  return next;
}

/** Pengali EXP latihan berdasarkan asal karakter. */
export function trainingExpMultiplier(character: Character): number {
  return 1 + (getOrigin(character.origin)?.trainingExpBonus ?? 0);
}

/** Terapkan pilihan latihan tahunan (2 pilihan per tahun). */
export function applyTraining(character: Character, training: TrainingDef): AppliedEffects {
  return applyEffects(character, training.effects, trainingExpMultiplier(character));
}

/** Pilihan event yang valid untuk indeks tertentu. */
export function getChoice(event: GameEvent, index: number | null): EventChoice | undefined {
  if (index === null) return undefined;
  return event.pilihan[index];
}
