// Tahap 40 (v34): Usaha — beli usaha dengan Yul (syarat level & reputasi), terima
// pendapatan bersih (pendapatan kotor - biaya operasional) dan kebahagiaan tiap Akhiri Tahun.
// Usaha dapat dijual kembali sebesar 60% harga beli. Semua fungsi murni.

import { BUSINESSES, getBusiness } from '../data';
import type { BusinessDef, EffectMap, GameState, JournalEntry } from '../types/game';
import { applyEffects } from './events';
import { formatEffectSummary } from './progression';

/** Porsi harga beli yang kembali saat usaha dijual. */
export const BUSINESS_SELL_RATIO = 0.6;

function clampHappy(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function appendJournal(state: GameState, entry: { yang: string; judul: string; teks: string }): GameState {
  const id = `j${state.journalCounter + 1}`;
  const full: JournalEntry = { ...entry, id, usia: state.character.age };
  return { ...state, journal: [...state.journal, full], journalCounter: state.journalCounter + 1 };
}

function appendLevelJournal(state: GameState, levelsGained: number[]): GameState {
  let next = state;
  for (const lv of levelsGained) {
    next = appendJournal(next, {
      yang: 'Pencapaian',
      judul: `Level ${lv}`,
      teks: `${next.character.name} mencapai Level ${lv} dan mendapat 3 poin atribut serta 1 poin skill.`,
    });
  }
  return next;
}

/** Daftar usaha yang sudah dimiliki, terurut sesuai katalog (termurah dulu). */
export function ownedBusinesses(state: GameState): BusinessDef[] {
  const owned = state.actions.businesses;
  return BUSINESSES.filter((b) => owned.includes(b.id));
}

/** Apakah usaha ini sudah dimiliki. */
export function ownsBusiness(state: GameState, businessId: string): boolean {
  return state.actions.businesses.includes(businessId);
}

/** Pendapatan bersih tahunan satu usaha (pendapatan kotor dikurangi biaya operasional). */
export function businessNetIncome(def: BusinessDef): number {
  return Math.max(0, def.pendapatanTahunan - def.biayaTahunan);
}

/** Total pendapatan kotor usaha per Akhiri Tahun. */
export function businessYearlyGross(state: GameState): number {
  return ownedBusinesses(state).reduce((sum, b) => sum + b.pendapatanTahunan, 0);
}

/** Total biaya operasional usaha per Akhiri Tahun. */
export function businessYearlyCost(state: GameState): number {
  return ownedBusinesses(state).reduce((sum, b) => sum + b.biayaTahunan, 0);
}

/** Total pendapatan bersih Yul dari seluruh usaha per Akhiri Tahun. */
export function businessYearlyIncome(state: GameState): number {
  return ownedBusinesses(state).reduce((sum, b) => sum + businessNetIncome(b), 0);
}

/** Total tambahan kebahagiaan dari seluruh usaha per Akhiri Tahun. */
export function businessYearlyHappiness(state: GameState): number {
  return ownedBusinesses(state).reduce((sum, b) => sum + b.kebahagiaanTahunan, 0);
}

/** Uang yang diterima saat usaha dijual (60% harga beli, dibulatkan ke bawah). */
export function businessSellValue(def: BusinessDef): number {
  return Math.floor(def.harga * BUSINESS_SELL_RATIO);
}

/** Ringkasan efek usaha untuk chip UI dan jurnal. */
export function businessSummaryLines(def: BusinessDef): string[] {
  const lines = [
    `Pendapatan +${def.pendapatanTahunan} Yul/tahun`,
    `Biaya -${def.biayaTahunan} Yul/tahun`,
    `Bersih +${businessNetIncome(def)} Yul/tahun`,
  ];
  if (def.kebahagiaanTahunan > 0) lines.push(`Bahagia +${def.kebahagiaanTahunan}/tahun`);
  if (def.reputasi > 0) lines.push(`Reputasi +${def.reputasi} (sekali)`);
  return lines;
}

/** Alasan usaha belum bisa dibeli, atau null bila boleh. */
export function businessLockReason(state: GameState, businessId: string): string | null {
  if (state.phase !== 'dashboard') return 'Usaha hanya bisa dibuka di fase kehidupan.';
  const def = getBusiness(businessId);
  if (!def) return 'Usaha tidak dikenal.';
  if (ownsBusiness(state, businessId)) return 'Usaha ini sudah kamu miliki.';
  if (state.character.level < def.syarat.minLevel) {
    return `Butuh Level ${def.syarat.minLevel} (levelmu ${state.character.level}).`;
  }
  if (state.character.stats.reputation < def.syarat.minReputation) {
    return `Butuh Reputasi ${def.syarat.minReputation} (punyamu ${state.character.stats.reputation}).`;
  }
  if (state.character.stats.yul < def.harga) {
    return `Butuh ${def.harga} Yul (punya ${state.character.stats.yul}).`;
  }
  return null;
}

/** Buka usaha: potong Yul, beri reputasi sekali, catat kepemilikan dan jurnal. */
export function buyBusiness(state: GameState, businessId: string): GameState {
  if (businessLockReason(state, businessId)) return state;
  const def = getBusiness(businessId)!;
  const effects: EffectMap = { yul: -def.harga };
  if (def.reputasi > 0) effects.reputation = def.reputasi;
  const applied = applyEffects(state.character, effects);
  let next: GameState = {
    ...state,
    character: applied.levelResult.character,
    actions: { ...state.actions, businesses: [...state.actions.businesses, def.id] },
  };
  const bonus = formatEffectSummary(effects);
  next = appendJournal(next, {
    yang: 'Usaha',
    judul: `Membuka ${def.name}`,
    teks: `${def.name} dibuka seharga ${def.harga} Yul${bonus.length > 0 ? ` (${bonus.join(', ')})` : ''}. Usaha ini memberi ${businessSummaryLines(def).join(', ')}.`,
  });
  return appendLevelJournal(next, applied.levelResult.levelsGained);
}

/** Jual usaha: terima 60% harga beli, lepas kepemilikan, catat di jurnal. Reputasi tidak ditarik kembali. */
export function sellBusiness(state: GameState, businessId: string): GameState {
  if (state.phase !== 'dashboard') return state;
  const def = getBusiness(businessId);
  if (!def || !ownsBusiness(state, businessId)) return state;
  const value = businessSellValue(def);
  const applied = applyEffects(state.character, { yul: value });
  let next: GameState = {
    ...state,
    character: applied.levelResult.character,
    actions: { ...state.actions, businesses: state.actions.businesses.filter((id) => id !== def.id) },
  };
  next = appendJournal(next, {
    yang: 'Usaha',
    judul: `Menjual ${def.name}`,
    teks: `${def.name} dijual kembali seharga ${value} Yul (60% harga beli).`,
  });
  return appendLevelJournal(next, applied.levelResult.levelsGained);
}

/** Kebahagiaan baru setelah tambahan tahunan usaha (dijepit 0..100). */
export function applyBusinessHappiness(base: number, state: GameState): number {
  return clampHappy(base + businessYearlyHappiness(state));
}
