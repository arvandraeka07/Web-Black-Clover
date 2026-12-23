import { EXAM_DATA, NATURES, SQUADS } from '../data';
import type {
  Character,
  DuelResult,
  ExamResult,
  ExamTestDef,
  ExamTestOption,
  Flags,
  NatureId,
  SquadId,
  Stats,
} from '../types/game';
import { nextInt } from './rng';

export const EXAM_MAX_TOTAL = 100;
export const DUEL_MAX_SCORE = 40;
export const CHECK_MAX_SCORE = 15;

/** Skor satu ujian praktik (0-15) dari stat terkait + jitter acak + bonus strategi. */
export function scoreExamCheck(statValue: number, rngState: number, bonus = 0): { score: number; rngState: number } {
  const jitter = nextInt(rngState, -3, 3);
  const raw = 8 + (statValue - 10) * 0.65 + jitter.value + bonus;
  const score = Math.max(0, Math.min(CHECK_MAX_SCORE, Math.round(raw)));
  return { score, rngState: jitter.state };
}

/** Bonus kecil dari pilihan strategi di Chapter 1 (flag exam_*). */
export function strategyExamBonus(flags: Flags, stat: keyof Stats): number {
  let bonus = 0;
  if (flags.exam_focus_attack && (stat === 'magicPower' || stat === 'strength')) bonus += 1;
  if (flags.exam_steady_strategy && (stat === 'defense' || stat === 'intelligence')) bonus += 1;
  if (flags.exam_save) bonus += 1;
  if (flags.exam_bold && stat === 'speed') bonus += 1;
  return bonus;
}

export function examScoreTier(score: number): string {
  if (score >= 13) return 'Luar biasa';
  if (score >= 10) return 'Baik';
  if (score >= 6) return 'Cukup';
  return 'Perlu belajar lagi';
}

export function examTierText(score: number, maxScore: number): string {
  const tier = examScoreTier(score);
  if (score >= maxScore - 2) return `${tier}! Para kapten di balkon saling melirik kagum.`;
  if (tier === 'Baik') return `${tier}. Penampilanmu meyakinkan para penilai.`;
  if (tier === 'Cukup') return `${tier}. Masih ada celah, tetapi usahamu terlihat.`;
  return `${tier}. Kamu tahu apa yang harus diperbaiki.`;
}

export interface ResolvedExamTest {
  result: ExamResult;
  chosenLabel: string;
  rngState: number;
}

/** Selesaikan satu ujian praktik berdasarkan opsi yang dipilih pemain. */
export function resolveExamTest(
  test: ExamTestDef,
  optionId: string,
  character: Character,
  flags: Flags,
  rngState: number,
): ResolvedExamTest | null {
  const option: ExamTestOption | undefined = test.options.find((o) => o.id === optionId);
  if (!option) return null;
  const statValue = character.stats[option.stat];
  const bonus = strategyExamBonus(flags, option.stat);
  const rolled = scoreExamCheck(statValue, rngState, bonus);
  const text = `${option.label} — Nilai ${rolled.score}/${test.maxScore}: ${examTierText(rolled.score, test.maxScore)}`;
  return {
    result: {
      testId: test.id,
      name: test.name,
      score: rolled.score,
      maxScore: test.maxScore,
      text,
    },
    chosenLabel: option.label,
    rngState: rolled.rngState,
  };
}

/** Skor duel (maks 40): menang 40, mundur 5, kalah 10 + proporsi damage (maks 25). */
export function computeDuelScore(won: boolean, fled: boolean, damageDealt: number, enemyMaxHp: number): number {
  if (fled) return 5;
  if (won) return DUEL_MAX_SCORE;
  const ratio = enemyMaxHp > 0 ? Math.max(0, Math.min(1, damageDealt / enemyMaxHp)) : 0;
  return Math.min(25, 10 + Math.round(15 * ratio));
}

/** Total nilai ujian 0-100 dari 4 ujian praktik + duel. */
export function computeExamTotal(results: readonly ExamResult[], duelScore: number | null): number {
  const base = results.reduce((sum, r) => sum + r.score, 0);
  const total = base + (duelScore ?? 0);
  return Math.max(0, Math.min(EXAM_MAX_TOTAL, Math.round(total)));
}

export function makeDuelResult(battle: {
  status: 'ongoing' | 'won' | 'lost' | 'fled';
  enemy: { hp: number; maxHp: number };
  round: number;
}): DuelResult {
  const won = battle.status === 'won';
  const fled = battle.status === 'fled';
  const damageDealt = Math.max(0, battle.enemy.maxHp - battle.enemy.hp);
  const score = computeDuelScore(won, fled, damageDealt, battle.enemy.maxHp);
  return {
    won,
    fled,
    score,
    maxScore: DUEL_MAX_SCORE,
    damageDealt,
    enemyMaxHp: battle.enemy.maxHp,
    rounds: battle.round,
  };
}

/** Pasukan cadangan menurut sifat, dipakai bila tidak ada pasukan lain yang menawarkan diri. */
export const NATURE_FALLBACK_SQUAD: Record<NatureId, SquadId> = Object.fromEntries(
  NATURES.map((n) => [n.id, n.fallbackSquad]),
) as Record<NatureId, SquadId>;

/** Pengelompokan sifat untuk aturan tawaran pasukan (sifat awal + sifat tambahan). */
const NATURE_GROUPS: Record<'brave' | 'calm' | 'ambitious' | 'kind', NatureId[]> = {
  brave: ['brave', 'bertekad', 'haus-pertempuran', 'hati-singa', 'tekad-tak-terkalahkan', 'kapal-setan', 'tubuh-tanpa-mana', 'keras-kepala'],
  calm: ['calm', 'pikiran-tenang', 'ahli-strategi', 'perut-mana', 'indra-mana', 'sensitivitas-ki'],
  ambitious: ['ambitious', 'kompetitif', 'lahir-beruntung', 'pemimpin-lahir', 'jiwa-elf', 'mana-tanpa-dasar', 'lahir-bintang'],
  kind: ['kind', 'hati-baik', 'menggoda', 'penasaran', 'dicintai-roh', 'diberkati-mana'],
};

function natureIn(nature: NatureId, group: keyof typeof NATURE_GROUPS): boolean {
  return NATURE_GROUPS[group].includes(nature);
}

/** Apakah pasukan (selain Black Bulls) memenuhi syarat memberi tawaran. */
export function qualifiesForSquad(id: SquadId, character: Character, total: number, flags: Flags): boolean {
  const { strength, defense, speed, intelligence, luck } = character.stats;
  const nobleBlood = character.origin === 'royal' || character.origin === 'noble';
  const brave = natureIn(character.nature, 'brave');
  const calm = natureIn(character.nature, 'calm');
  const ambitious = natureIn(character.nature, 'ambitious');
  const kind = natureIn(character.nature, 'kind');
  switch (id) {
    case 'golden-dawn':
      return total >= 80 || (character.origin === 'royal' && total >= 70) || (ambitious && total >= 72);
    case 'silver-eagles':
      return (total >= 65 && nobleBlood) || total >= 85;
    case 'crimson-lion-kings':
      return total >= 52 && (brave || strength >= 20 || Boolean(flags.duel_aggro || flags.exam_focus_attack));
    case 'blue-rose':
      return (
        total >= 58 &&
        (calm || kind || defense >= 16 || Boolean(flags.exam_steady_strategy || flags.duel_read))
      );
    case 'coral-peacocks':
      return total >= 48 && (kind || intelligence >= 18 || luck >= 14 || Boolean(flags.exam_kind));
    case 'green-mantises':
      return total >= 46 && (strength >= 18 || speed >= 18 || brave || Boolean(flags.duel_aggro));
    case 'purple-orcas':
      return total >= 42 && (ambitious || luck >= 12 || nobleBlood || Boolean(flags.exam_observer));
    case 'aqua-deer':
      return total >= 46 && (intelligence >= 16 || calm || Boolean(flags.exam_save || flags.exam_observed));
    case 'black-bulls':
      return true;
  }
}

/**
 * Tawaran pasukan: maksimal 4 — tiga pasukan paling bergengsi yang memenuhi syarat
 * ditambah Black Bulls yang selalu menjadi cadangan. Bila tidak ada yang memenuhi syarat,
 * satu pasukan sesuai sifat ikut ditawarkan sehingga selalu ada 2-4 tawaran.
 */
export function computeSquadOffers(character: Character, total: number, flags: Flags): SquadId[] {
  const eligible = SQUADS.filter((s) => s.id !== 'black-bulls' && qualifiesForSquad(s.id, character, total, flags))
    .sort((a, b) => a.prestige - b.prestige)
    .map((s) => s.id);
  let chosen = eligible.slice(0, 3);
  if (chosen.length === 0) chosen = [NATURE_FALLBACK_SQUAD[character.nature]];
  return [...chosen, 'black-bulls'];
}

export { EXAM_DATA };
