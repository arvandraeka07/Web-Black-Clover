// Vitalitas kehidupan (Tahap 3c): HP di luar misi berkurang karena aktivitas berat,
// misi, dan pertarungan. HP yang mentok tepat 0 membuat karakter pingsan — bukan mati.
// Luka menurunkan plafon HP sampai diobati.

import type { ActionState, GameState, JournalEntry } from '../types/game';
import { applyStatEffects } from './progression';

/** Luka terbanyak yang bisa ditanggung; luka ke-4 tidak menambah apa pun. */
export const MAX_WOUNDS = 3;

/** Porsi Max HP yang masih bisa dipulihkan pada tiap tingkat luka (indeks = jumlah luka). */
export const WOUND_CAP_RATIOS = [1, 0.85, 0.7, 0.55] as const;

/** HP setelah pingsan: seperempat dari plafon saat itu. */
export const FAINT_HP_RATIO = 0.25;

/** Biaya berobat ke tabib desa. */
export const CLINIC_COST = 40;

/** Jumlah luka yang sedang ditanggung (0..MAX_WOUNDS). */
export function woundCount(actions: ActionState): number {
  const raw = Math.round(actions.wounds ?? 0);
  return Math.max(0, Math.min(MAX_WOUNDS, raw));
}

/** Plafon HP saat ini: Max HP penuh dikurangi penalti luka. */
export function vitalityCap(state: GameState): number {
  const ratio = WOUND_CAP_RATIOS[woundCount(state.actions)] ?? 1;
  return Math.max(1, Math.round(state.character.stats.maxHp * ratio));
}

/** Apakah HP sudah mentok di 0 (pingsan). */
export function isFainted(state: GameState): boolean {
  return state.character.stats.hp <= 0;
}

function appendJournal(state: GameState, entry: { yang: string; judul: string; teks: string }): GameState {
  const id = `j${state.journalCounter + 1}`;
  const full: JournalEntry = { ...entry, id, usia: state.character.age };
  return { ...state, journal: [...state.journal, full], journalCounter: state.journalCounter + 1 };
}

/** Turunkan HP tanpa pernah di bawah 0. Tidak memicu pingsan. */
export function spendHp(state: GameState, amount: number): GameState {
  const cost = Math.max(0, Math.round(amount));
  if (cost === 0) return state;
  return {
    ...state,
    character: { ...state.character, stats: applyStatEffects(state.character.stats, { hp: -cost }) },
  };
}

/** Naikkan HP tanpa melewati plafon luka. */
export function restoreHp(state: GameState, amount: number): GameState {
  const gain = Math.max(0, Math.round(amount));
  if (gain === 0) return clampVitality(state);
  const next = {
    ...state,
    character: { ...state.character, stats: applyStatEffects(state.character.stats, { hp: gain }) },
  };
  return clampVitality(next);
}

/** Potong HP yang melewati plafon (mis. setelah luka baru atau efek penyembuh). */
export function clampVitality(state: GameState): GameState {
  const cap = vitalityCap(state);
  if (state.character.stats.hp <= cap) return state;
  return {
    ...state,
    character: { ...state.character, stats: { ...state.character.stats, hp: cap } },
  };
}

/**
 * Bila HP tepat 0: karakter pingsan — sisa AP bulan itu hangus, HP pulih sebagian,
 * satu luka baru dicatat, dan kejadiannya masuk jurnal. Tidak pernah menjadi kematian.
 */
export function settleFaint(state: GameState, sebab: string): GameState {
  if (!isFainted(state)) return state;
  const wounds = Math.min(MAX_WOUNDS, woundCount(state.actions) + 1);
  const denganLuka: GameState = {
    ...state,
    actions: { ...state.actions, wounds, ap: 0 },
  };
  const pulih = Math.max(1, Math.round(vitalityCap(denganLuka) * FAINT_HP_RATIO));
  const character = {
    ...denganLuka.character,
    stats: { ...denganLuka.character.stats, hp: pulih },
  };
  const next: GameState = { ...denganLuka, character };
  return appendJournal(next, {
    yang: 'Vitalitas',
    judul: 'Pingsan',
    teks: `${state.character.name} pingsan setelah ${sebab}. Sisa AP bulan ini hangus, tubuh pulih sampai ${pulih} HP, dan luka bertambah menjadi ${wounds}/${MAX_WOUNDS}.`,
  });
}

/** Potong HP karena aktivitas/misi/pertarungan, lalu tangani pingsan. */
export function drainVitality(state: GameState, amount: number, sebab: string): GameState {
  return settleFaint(spendHp(state, amount), sebab);
}

/** Alasan belum bisa berobat, atau null bila boleh. */
export function clinicLockReason(state: GameState): string | null {
  if (state.phase !== 'dashboard') return 'Berobat hanya tersedia di fase kehidupan.';
  const sudahPenuh = state.character.stats.hp >= vitalityCap(state) && woundCount(state.actions) === 0;
  if (sudahPenuh) return 'Kondisi sudah pulih sepenuhnya.';
  if (state.character.stats.yul < CLINIC_COST) {
    return `Yul kurang ${CLINIC_COST - state.character.stats.yul}. Butuh ${CLINIC_COST} Yul.`;
  }
  return null;
}

/**
 * Berobat ke tabib desa: 40 Yul menutup satu luka dan memulihkan HP sampai plafon baru.
 * Berobat juga mencabut kondisi pingsan.
 */
export function healAtClinic(state: GameState): GameState {
  if (clinicLockReason(state)) return state;
  const sebelum = woundCount(state.actions);
  const actions = { ...state.actions, wounds: Math.max(0, sebelum - 1) };
  const berbayar: GameState = {
    ...state,
    actions,
    character: { ...state.character, stats: applyStatEffects(state.character.stats, { yul: -CLINIC_COST }) },
  };
  const cap = vitalityCap(berbayar);
  const next: GameState = {
    ...berbayar,
    character: { ...berbayar.character, stats: { ...berbayar.character.stats, hp: cap } },
  };
  return appendJournal(next, {
    yang: 'Vitalitas',
    judul: 'Berobat',
    teks: `${next.character.name} berobat ke tabib desa (${CLINIC_COST} Yul). HP pulih sampai ${cap}${sebelum > 0 ? ` dan luka turun menjadi ${actions.wounds}/${MAX_WOUNDS}` : ''}.`,
  });
}

/** Pemulihan alami tiap awal bulan: 5% Max HP, tidak melewati plafon. */
export const MONTHLY_RECOVERY_RATIO = 0.05;

export function monthlyRecovery(state: GameState): GameState {
  const gain = Math.round(state.character.stats.maxHp * MONTHLY_RECOVERY_RATIO);
  return restoreHp(state, gain);
}

/** Pemulihan alami tiap awal tahun (kalender tahunan, Tahap 9): 20% Max HP, tidak melewati plafon. */
export const YEARLY_RECOVERY_RATIO = 0.2;

export function yearlyRecovery(state: GameState): GameState {
  const gain = Math.round(state.character.stats.maxHp * YEARLY_RECOVERY_RATIO);
  return restoreHp(state, gain);
}
