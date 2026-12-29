// Tahap 25 (v19): Properti — beli rumah dengan Yul, dapat reputasi sekali saat membeli,
// lalu terima pendapatan sewa dan kebahagiaan setiap Akhiri Tahun. Properti dapat dijual
// kembali sebesar 70% harga beli. Semua fungsi murni dan tidak bergantung pada UI.

import { PROPERTIES, getProperty } from '../data';
import type { EffectMap, GameState, JournalEntry, PropertyDef } from '../types/game';
import { applyEffects } from './events';
import { formatEffectSummary } from './progression';

/** Porsi harga beli yang kembali saat properti dijual. */
export const PROPERTY_SELL_RATIO = 0.7;

function clampHappy(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function appendJournal(state: GameState, entry: { yang: string; judul: string; teks: string }): GameState {
  const id = `j${state.journalCounter + 1}`;
  const full: JournalEntry = { ...entry, id, usia: state.character.age };
  return { ...state, journal: [...state.journal, full], journalCounter: state.journalCounter + 1 };
}

/** Daftar properti yang sudah dimiliki, terurut sesuai katalog (termurah dulu). */
export function ownedProperties(state: GameState): PropertyDef[] {
  const owned = state.actions.properties;
  return PROPERTIES.filter((p) => owned.includes(p.id));
}

/** Apakah properti ini sudah dimiliki. */
export function ownsProperty(state: GameState, propertyId: string): boolean {
  return state.actions.properties.includes(propertyId);
}

/** Uang yang diterima saat properti dijual (70% harga beli, dibulatkan ke bawah). */
export function propertySellValue(def: PropertyDef): number {
  return Math.floor(def.harga * PROPERTY_SELL_RATIO);
}

/** Total pendapatan Yul dari seluruh properti per Akhiri Tahun. */
export function propertyYearlyIncome(state: GameState): number {
  return ownedProperties(state).reduce((sum, p) => sum + p.pendapatanTahunan, 0);
}

/** Total tambahan kebahagiaan dari seluruh properti per Akhiri Tahun. */
export function propertyYearlyHappiness(state: GameState): number {
  return ownedProperties(state).reduce((sum, p) => sum + p.kebahagiaanTahunan, 0);
}

/** Ringkasan efek properti untuk chip UI dan jurnal. */
export function propertySummaryLines(def: PropertyDef): string[] {
  const lines = [`Sewa +${def.pendapatanTahunan} Yul/tahun`];
  if (def.kebahagiaanTahunan > 0) lines.push(`Bahagia +${def.kebahagiaanTahunan}/tahun`);
  if (def.reputasi > 0) lines.push(`Reputasi +${def.reputasi} (sekali)`);
  return lines;
}

/** Alasan properti belum bisa dibeli, atau null bila boleh. */
export function propertyLockReason(state: GameState, propertyId: string): string | null {
  if (state.phase !== 'dashboard') return 'Properti hanya bisa dibeli di fase kehidupan.';
  const def = getProperty(propertyId);
  if (!def) return 'Properti tidak dikenal.';
  if (ownsProperty(state, propertyId)) return 'Properti ini sudah kamu miliki.';
  if (state.character.stats.yul < def.harga) {
    return `Butuh ${def.harga} Yul (punya ${state.character.stats.yul}).`;
  }
  return null;
}

/** Beli properti: potong Yul, beri reputasi sekali, catat kepemilikan dan jurnal. */
export function buyProperty(state: GameState, propertyId: string): GameState {
  if (propertyLockReason(state, propertyId)) return state;
  const def = getProperty(propertyId)!;
  const effects: EffectMap = { yul: -def.harga };
  if (def.reputasi > 0) effects.reputation = def.reputasi;
  const applied = applyEffects(state.character, effects);
  let next: GameState = {
    ...state,
    character: applied.levelResult.character,
    actions: { ...state.actions, properties: [...state.actions.properties, def.id] },
  };
  const bonus = formatEffectSummary(effects);
  next = appendJournal(next, {
    yang: 'Properti',
    judul: `Membeli ${def.name}`,
    teks: `${def.name} dibeli seharga ${def.harga} Yul${bonus.length > 0 ? ` (${bonus.join(', ')})` : ''}. Properti ini memberi ${propertySummaryLines(def).join(', ')}.`,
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

/** Jual properti: terima 70% harga beli, lepas kepemilikan, catat di jurnal. Reputasi tidak ditarik kembali. */
export function sellProperty(state: GameState, propertyId: string): GameState {
  if (state.phase !== 'dashboard') return state;
  const def = getProperty(propertyId);
  if (!def || !ownsProperty(state, propertyId)) return state;
  const value = propertySellValue(def);
  const applied = applyEffects(state.character, { yul: value });
  let next: GameState = {
    ...state,
    character: applied.levelResult.character,
    actions: { ...state.actions, properties: state.actions.properties.filter((id) => id !== def.id) },
  };
  next = appendJournal(next, {
    yang: 'Properti',
    judul: `Menjual ${def.name}`,
    teks: `${def.name} dijual kembali seharga ${value} Yul (70% harga beli).`,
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

/** Kebahagiaan baru setelah tambahan tahunan properti (dijepit 0..100). */
export function applyPropertyHappiness(base: number, state: GameState): number {
  return clampHappy(base + propertyYearlyHappiness(state));
}
