// Warisan (legacy) lintas kehidupan: ringkasan kehidupan sebelumnya yang memberi
// bonus kecil permanen pada generasi berikutnya. Semua fungsi murni.

import type { GameState, LegacyState } from '../types/game';
import { rankIndex } from './ranks';

/** Jumlah generasi maksimum yang dihitung untuk bonus (biar tidak membengkak tanpa batas). */
export const LEGACY_MAX_LIVES = 10;

export function emptyLegacy(): LegacyState {
  return { lives: 0, bestRank: '', totalReputation: 0, names: [] };
}

/** Ringkasan warisan setelah sebuah kehidupan berakhir (dipakai saat memulai kehidupan baru). */
export function legacyFromState(state: GameState): LegacyState {
  const prev = state.legacy ?? emptyLegacy();
  const name = state.character.name.trim();
  // Nama generasi dicatat sekali; disimpan 8 nama terakhir saja.
  const withoutName = prev.names.filter((n) => n !== name);
  const names = name ? [...withoutName, name].slice(-8) : withoutName;
  return {
    lives: prev.lives + 1,
    bestRank: state.character.rank,
    totalReputation: prev.totalReputation + Math.max(0, state.character.stats.reputation),
    names,
  };
}

export interface LegacyBonus {
  maxHp: number;
  maxMana: number;
  magicPower: number;
  luck: number;
  yul: number;
}

/** Bonus tambahan dari pangkat terbaik yang pernah dicapai (warisan bertingkat). */
export function legacyRankBonus(legacy: LegacyState | undefined): LegacyBonus {
  const tier = rankIndex(legacy?.bestRank ?? '');
  const empty: LegacyBonus = { maxHp: 0, maxMana: 0, magicPower: 0, luck: 0, yul: 0 };
  if (tier <= 2) return empty;
  return {
    maxHp: 0,
    maxMana: (tier - 2) * 4,
    magicPower: Math.floor((tier - 2) / 3),
    luck: Math.floor((tier - 2) / 3),
    yul: tier * 8,
  };
}

/** Bonus statistik warisan: +6 HP, +3 Mana, +1 Magic Power, +1 Luck per generasi (maks. 10),
 *  ditambah bonus pangkat terbaik (warisan bertingkat). */
export function legacyBonus(legacy: LegacyState | undefined): LegacyBonus {
  const lives = Math.max(0, Math.min(LEGACY_MAX_LIVES, legacy?.lives ?? 0));
  const rank = legacyRankBonus(legacy);
  return {
    maxHp: lives * 6 + rank.maxHp,
    maxMana: lives * 3 + rank.maxMana,
    magicPower: lives + rank.magicPower,
    luck: lives + rank.luck,
    yul: rank.yul,
  };
}

export function legacyBonusLabel(legacy: LegacyState | undefined): string {
  const b = legacyBonus(legacy);
  if (b.maxHp === 0 && b.maxMana === 0) return 'Belum ada warisan';
  const parts = [`+${b.maxHp} HP`, `+${b.maxMana} Mana`, `+${b.magicPower} Magic`, `+${b.luck} Luck`];
  if (b.yul > 0) parts.push(`+${b.yul} Yul`);
  return parts.join(', ');
}

/** Apakah state ini layak dijadikan warisan (sudah masuk fase kehidupan). */
export function canInherit(state: GameState): boolean {
  return state.phase === 'dashboard' || state.phase === 'squad' || state.phase === 'battle';
}

/** Usia saat kehidupan berakhir karena usia tua. */
export const OLD_AGE_LIMIT = 60;

/** Tutup kehidupan ini: hitung warisan, masuk fase epilog, catat di jurnal. */
export function retireLife(state: GameState, reason: 'pensiun' | 'usia tua' = 'pensiun'): GameState {
  const legacy = legacyFromState(state);
  const next: GameState = {
    ...state,
    phase: 'epilogue',
    legacy,
    actions: { ...state.actions, pendingEventId: null, pendingWorldEventId: null },
  };
  const teks =
    reason === 'usia tua'
      ? `${state.character.name} menutup usia pada ${state.character.age} tahun dengan pangkat ${state.character.rank}. Kehidupan berakhir dengan tenang; warisannya diteruskan ke generasi berikutnya.`
      : `${state.character.name} memilih pensiun pada usia ${state.character.age} dengan pangkat ${state.character.rank} dan reputasi ${state.character.stats.reputation}. Warisan diteruskan ke generasi berikutnya.`;
  const id = `j${next.journalCounter + 1}`;
  return {
    ...next,
    journal: [
      ...next.journal,
      { id, yang: 'Warisan', judul: `Kehidupan ${legacy.lives} Berakhir`, teks, usia: state.character.age },
    ],
    journalCounter: next.journalCounter + 1,
  };
}
