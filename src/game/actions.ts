import { getActivity } from '../data';
import type { ActionState, ActivityCategory, GameState, JournalEntry } from '../types/game';
import { applyEffects } from './events';
import { formatEffectSummary } from './progression';

export const AP_MAX = 3;
export const MONTHS_PER_YEAR = 12;
export const RECENT_LIMIT = 6;

export const ACTIVITY_CATEGORIES: ActivityCategory[] = ['latihan', 'pekerjaan', 'istirahat', 'belajar'];

export const ACTIVITY_CATEGORY_LABELS: Record<ActivityCategory, string> = {
  latihan: 'Latihan',
  pekerjaan: 'Pekerjaan',
  istirahat: 'Istirahat',
  belajar: 'Belajar',
};

export function createActionState(): ActionState {
  return { year: 1, month: 1, ap: AP_MAX, apMax: AP_MAX, recent: [] };
}

export function calendarLabel(actions: ActionState): string {
  return `Tahun ${actions.year} · Bulan ${actions.month}`;
}

/** Alasan aktivitas tidak bisa dilakukan, atau null bila boleh. */
export function activityLockReason(state: GameState, activityId: string): string | null {
  if (state.phase !== 'dashboard') return 'Aksi hanya tersedia di fase kehidupan.';
  if (!getActivity(activityId)) return 'Aktivitas tidak dikenal.';
  if (state.actions.ap < 1) return 'AP bulan ini habis. Akhiri bulan untuk mengisi ulang.';
  return null;
}

function appendJournal(state: GameState, entry: { yang: string; judul: string; teks: string }): GameState {
  const id = `j${state.journalCounter + 1}`;
  const full: JournalEntry = { ...entry, id, usia: state.character.age };
  return { ...state, journal: [...state.journal, full], journalCounter: state.journalCounter + 1 };
}

/** Lakukan satu aktivitas (biaya 1 AP). Hadiah tetap dan deterministik. Fungsi murni. */
export function doActivity(state: GameState, activityId: string): GameState {
  const def = getActivity(activityId);
  if (!def || activityLockReason(state, activityId)) return state;

  const applied = applyEffects(state.character, def.effects);
  const summary = formatEffectSummary(def.effects);
  let next: GameState = {
    ...state,
    character: applied.levelResult.character,
    actions: {
      ...state.actions,
      ap: state.actions.ap - 1,
      recent: [
        { activityId: def.id, year: state.actions.year, month: state.actions.month },
        ...state.actions.recent,
      ].slice(0, RECENT_LIMIT),
    },
  };
  next = appendJournal(next, {
    yang: 'Aksi',
    judul: def.name,
    teks: `${def.name}: ${summary.join(', ') || 'tidak ada perubahan'}.`,
  });
  for (const lv of applied.levelResult.levelsGained) {
    next = appendJournal(next, {
      yang: 'Pencapaian',
      judul: `Level ${lv}`,
      teks: `${next.character.name} mencapai Level ${lv} dan mendapat 3 poin atribut serta 1 poin skill.`,
    });
  }
  return next;
}

/** Akhiri bulan: AP penuh lagi, bulan +1; lewat bulan 12 → tahun +1 dan usia +1. */
export function endMonth(state: GameState): GameState {
  if (state.phase !== 'dashboard') return state;
  const { year, month, apMax } = state.actions;
  if (month < MONTHS_PER_YEAR) {
    return { ...state, actions: { ...state.actions, month: month + 1, ap: apMax } };
  }
  const nextYear = year + 1;
  const age = state.character.age + 1;
  let next: GameState = {
    ...state,
    character: { ...state.character, age },
    actions: { ...state.actions, year: nextYear, month: 1, ap: apMax },
  };
  next = appendJournal(next, {
    yang: 'Tonggak',
    judul: `Usia ${age} Tahun`,
    teks: `${state.character.name} memasuki Tahun ${nextYear} dan genap berusia ${age} tahun.`,
  });
  return next;
}
