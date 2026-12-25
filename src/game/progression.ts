import { ATTRIBUTES, NATURES, ORIGINS, getNature, getOrigin } from '../data';
import type {
  Character,
  CharacterInput,
  EffectMap,
  EffectTarget,
  OriginDef,
  StatKey,
  Stats,
} from '../types/game';

export const MAX_LEVEL = 60;

export const STAT_KEYS: StatKey[] = [
  'hp',
  'maxHp',
  'mana',
  'maxMana',
  'magicPower',
  'strength',
  'defense',
  'speed',
  'intelligence',
  'luck',
  'reputation',
  'yul',
];

export const STAT_LABELS: Record<EffectTarget, string> = {
  hp: 'HP',
  maxHp: 'Max HP',
  mana: 'Mana',
  maxMana: 'Max Mana',
  magicPower: 'Magic Power',
  strength: 'Strength',
  defense: 'Defense',
  speed: 'Speed',
  intelligence: 'Intelligence',
  luck: 'Luck',
  reputation: 'Reputasi',
  yul: 'Yul',
  exp: 'EXP',
};

/** Statistik yang bisa dinaikkan dengan poin atribut level-up. */
export const ALLOCATABLE_STATS: StatKey[] = [
  'maxHp',
  'maxMana',
  'magicPower',
  'strength',
  'defense',
  'speed',
  'intelligence',
  'luck',
];

/** Rumus resmi Tahap 1: EXP ke level berikutnya = 50 x level^1,5. */
export function expToNext(level: number): number {
  return Math.round(50 * Math.pow(Math.max(1, level), 1.5));
}

export function defaultBaseStats(): Stats {
  return {
    hp: 100,
    maxHp: 100,
    mana: 50,
    maxMana: 50,
    magicPower: 20,
    strength: 12,
    defense: 10,
    speed: 12,
    intelligence: 10,
    luck: 8,
    reputation: 10,
    yul: 100,
  };
}

function clampStats(stats: Stats): Stats {
  const next = { ...stats };
  next.maxHp = Math.max(1, Math.round(next.maxHp));
  next.maxMana = Math.max(0, Math.round(next.maxMana));
  next.hp = Math.max(0, Math.min(next.maxHp, Math.round(next.hp)));
  next.mana = Math.max(0, Math.min(next.maxMana, Math.round(next.mana)));
  next.magicPower = Math.max(1, Math.round(next.magicPower));
  next.strength = Math.max(1, Math.round(next.strength));
  next.defense = Math.max(0, Math.round(next.defense));
  next.speed = Math.max(1, Math.round(next.speed));
  next.intelligence = Math.max(0, Math.round(next.intelligence));
  next.luck = Math.max(0, Math.round(next.luck));
  next.reputation = Math.max(-100, Math.min(200, Math.round(next.reputation)));
  next.yul = Math.max(0, Math.round(next.yul));
  return next;
}

/** Terapkan efek stat (tanpa EXP). Fungsi murni; mengembalikan stats baru. */
export function applyStatEffects(stats: Stats, effects: EffectMap | undefined): Stats {
  if (!effects) return { ...stats };
  const next = { ...stats };
  for (const key of STAT_KEYS) {
    const delta = effects[key];
    if (typeof delta === 'number' && delta !== 0) next[key] += delta;
  }
  return clampStats(next);
}

/** Pisahkan EXP dari effect map. */
export function splitEffects(effects: EffectMap | undefined): { stats: EffectMap; exp: number } {
  if (!effects) return { stats: {}, exp: 0 };
  const stats: EffectMap = {};
  let exp = 0;
  for (const [key, value] of Object.entries(effects) as [EffectTarget, number | undefined][]) {
    if (typeof value !== 'number') continue;
    if (key === 'exp') exp += value;
    else stats[key] = value;
  }
  return { stats, exp };
}

export function formatEffectSummary(effects: EffectMap | undefined, expMultiplier = 1): string[] {
  if (!effects) return [];
  const out: string[] = [];
  for (const [key, value] of Object.entries(effects) as [EffectTarget, number | undefined][]) {
    if (typeof value !== 'number' || value === 0) continue;
    if (key === 'exp') {
      const amount = Math.round(value * expMultiplier);
      if (amount !== 0) out.push(`${STAT_LABELS.exp} +${amount}`);
      continue;
    }
    out.push(`${STAT_LABELS[key]} ${value > 0 ? '+' : ''}${value}`);
  }
  return out;
}

export interface GainExpResult {
  character: Character;
  levelsGained: number[];
}

/** Tambahkan EXP dan proses level-up (3 poin atribut + 1 poin skill per level). */
export function gainExp(character: Character, amount: number): GainExpResult {
  const gained = Math.max(0, Math.round(amount));
  const c: Character = { ...character, exp: character.exp + gained };
  const levelsGained: number[] = [];
  while (c.level < MAX_LEVEL && c.exp >= expToNext(c.level)) {
    c.exp -= expToNext(c.level);
    c.level += 1;
    c.attrPoints += 3;
    c.skillPoints += 1;
    levelsGained.push(c.level);
  }
  if (c.level >= MAX_LEVEL) c.exp = 0;
  return { character: c, levelsGained };
}

/** Naikkan satu stat memakai 1 poin atribut. */
export function allocateAttrPoint(character: Character, stat: StatKey): Character {
  if (character.attrPoints <= 0 || !ALLOCATABLE_STATS.includes(stat)) return character;
  const stats = { ...character.stats };
  if (stat === 'maxHp') {
    stats.maxHp += 8;
    stats.hp += 8;
  } else if (stat === 'maxMana') {
    stats.maxMana += 5;
    stats.mana += 5;
  } else {
    stats[stat] += 1;
  }
  return {
    ...character,
    stats: clampStats(stats),
    attrPoints: character.attrPoints - 1,
  };
}

/** Statistik awal berdasarkan asal + sifat + efek garis keturunan (+ bonus warisan). */
export function buildInitialStats(
  originId: string,
  natureId: string,
  lineageEffects: EffectMap,
  legacyEffects: EffectMap = {},
): Stats {
  const origin: OriginDef | undefined = getOrigin(originId);
  const nature = getNature(natureId);
  let stats = defaultBaseStats();
  if (origin) {
    for (const [key, delta] of Object.entries(origin.flatBonuses) as [StatKey, number][]) {
      if (typeof delta === 'number') stats[key] += delta;
    }
  }
  stats = applyStatEffects(stats, nature?.effects);
  stats = applyStatEffects(stats, lineageEffects);
  stats = applyStatEffects(stats, legacyEffects);
  if (origin) {
    for (const [key, mult] of Object.entries(origin.multipliers) as [StatKey, number][]) {
      if (typeof mult === 'number') stats[key] = stats[key] * mult;
    }
  }
  stats = clampStats(stats);
  // Mulai dengan HP & Mana penuh.
  stats.hp = stats.maxHp;
  stats.mana = stats.maxMana;
  return stats;
}

export function getOriginDef(id: string): OriginDef | undefined {
  return ORIGINS.find((o) => o.id === id);
}

/** Validasi input pembuatan karakter. Mengembalikan pesan error atau null. */
export function validateCharacterInput(input: CharacterInput): string | null {
  const name = input.name.trim();
  if (name.length < 2) return 'Nama minimal 2 karakter.';
  if (name.length > 20) return 'Nama maksimal 20 karakter.';
  if (!ATTRIBUTES.some((a) => a.id === input.attribute)) {
    return 'Atribut grimoire tidak dikenal.';
  }
  if (!ORIGINS.some((o) => o.id === input.origin)) return 'Asal tidak valid.';
  if (!NATURES.some((n) => n.id === input.nature)) return 'Sifat tidak valid.';
  return null;
}
