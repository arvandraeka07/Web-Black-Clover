// Tahap 19: Ringkasan "Tahun telah berlalu" ala BitGrimoire. Fungsi murni yang
// membandingkan state sebelum & sesudah Akhiri Tahun menjadi data ringkasan
// (perubahan statistik, level, pangkat, serta catatan jurnal baru tahun itu).

import type { GameState, JournalEntry } from '../types/game';
import { STAT_KEYS, STAT_LABELS } from './progression';

export interface YearRecapChange {
  key: string;
  label: string;
  delta: number;
}

export interface YearRecap {
  completedYear: number;
  nextYear: number;
  name: string;
  ageBefore: number;
  ageAfter: number;
  levelBefore: number;
  levelAfter: number;
  levelsGained: number;
  attrPointsGained: number;
  skillPointsGained: number;
  rankBefore: string;
  rankAfter: string;
  promoted: boolean;
  /** Perubahan statistik penting (tanpa hp/mana berjalan yang berfluktuasi). */
  changes: YearRecapChange[];
  /** Catatan jurnal baru yang ditambahkan selama tahun itu. */
  journal: JournalEntry[];
  /** True bila ada sesuatu yang layak disorot (level naik, promosi, catatan baru, atau perubahan stat). */
  notable: boolean;
}

/** Urutan statistik penting yang ditampilkan pada ringkasan tahun (tanpa hp & mana berjalan). */
const RECAP_STATS = STAT_KEYS.filter((key) => key !== 'hp' && key !== 'mana');

function statValue(state: GameState, key: (typeof RECAP_STATS)[number]): number {
  const value = state.character.stats[key];
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

/**
 * Susun ringkasan tahun dari state sebelum dan sesudah `Akhiri Tahun`.
 * Aman dipanggil walau tahun tidak berubah (akan menghasilkan changes kosong).
 */
export function buildYearRecap(before: GameState, after: GameState): YearRecap {
  const changes: YearRecapChange[] = [];
  for (const key of RECAP_STATS) {
    const delta = Math.round((statValue(after, key) - statValue(before, key)) * 100) / 100;
    if (delta === 0) continue;
    changes.push({ key, label: STAT_LABELS[key], delta });
  }

  // Jurnal hanya bertambah di akhir, jadi catatan baru = selisih panjang daftar.
  const journal =
    after.journal.length > before.journal.length
      ? after.journal.slice(before.journal.length)
      : [];

  const levelBefore = before.character.level;
  const levelAfter = after.character.level;
  const levelsGained = Math.max(0, levelAfter - levelBefore);
  const attrPointsGained = Math.max(0, after.character.attrPoints - before.character.attrPoints);
  const skillPointsGained = Math.max(0, after.character.skillPoints - before.character.skillPoints);
  const promoted = before.character.rank !== after.character.rank;

  return {
    completedYear: before.actions.year,
    nextYear: after.actions.year,
    name: before.character.name,
    ageBefore: before.character.age,
    ageAfter: after.character.age,
    levelBefore,
    levelAfter,
    levelsGained,
    attrPointsGained,
    skillPointsGained,
    rankBefore: before.character.rank,
    rankAfter: after.character.rank,
    promoted,
    changes,
    journal,
    notable:
      levelsGained > 0 ||
      promoted ||
      journal.length > 0 ||
      changes.length > 0 ||
      after.character.age !== before.character.age,
  };
}

/** Apakah transisi state ini adalah pergantian tahun yang wajar di fase dashboard. */
export function isYearRollover(before: GameState | null | undefined, after: GameState | null | undefined): boolean {
  if (!before || !after) return false;
  if (before.phase !== 'dashboard' || after.phase !== 'dashboard') return false;
  return after.actions.year === before.actions.year + 1;
}

/** Kalimat ringkas untuk chip perubahan, mis. "Max HP +8" atau "Yul -40". */
export function recapChangeLabel(change: YearRecapChange): string {
  return `${change.label} ${change.delta > 0 ? '+' : ''}${change.delta}`;
}

/** Penggabung pengali nilai (dipakai untuk warna chip: naik/turun). */
export function recapChangeTone(change: YearRecapChange): 'naik' | 'turun' {
  return change.delta >= 0 ? 'naik' : 'turun';
}
