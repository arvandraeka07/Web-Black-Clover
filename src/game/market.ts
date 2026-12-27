// Pasar lokal (Tahap 15): belanja barang dengan Yul di lokasi sekarang. Barang
// dasar tersedia di semua pasar, barang khas hanya di lokasinya. Batas per tahun
// direset tiap Akhiri Tahun. Semua fungsi murni.

import { MARKET_GOODS, getLocation, getMarketGood } from '../data';
import type { EffectMap, GameState, JournalEntry, MarketGoodDef } from '../types/game';
import { clampHappiness } from './actions';
import { applyEffects } from './events';
import { formatEffectSummary } from './progression';
import { WOUND_CAP_RATIOS, woundCount } from './vitality';

function placeNames(ids: string[] | undefined): string {
  if (!ids || ids.length === 0) return 'lokasi tertentu';
  return ids.map((id) => getLocation(id)?.name ?? id).join(' atau ');
}

/** Barang yang dijual di pasar lokasi pemain sekarang (barang dasar + barang khas lokasi). */
export function marketGoodsAt(state: GameState): MarketGoodDef[] {
  const here = state.world.locationId;
  return MARKET_GOODS.filter((g) => !g.lokasi || g.lokasi.length === 0 || g.lokasi.includes(here));
}

/** Jumlah barang ini yang sudah dibeli pada tahun berjalan. */
export function marketGoodBought(state: GameState, goodId: string): number {
  return Math.max(0, Math.floor(state.actions.marketBought[goodId] ?? 0));
}

/** Sisa kuota pembelian barang ini tahun ini. */
export function marketGoodRemaining(state: GameState, def: MarketGoodDef): number {
  return Math.max(0, def.batasPerTahun - marketGoodBought(state, def.id));
}

/** Ringkasan efek barang (tanpa harga) untuk chip UI dan jurnal. */
export function marketGoodSummary(def: MarketGoodDef): string[] {
  const out = formatEffectSummary(def.efek);
  if (def.kebahagiaan) out.push(`Kebahagiaan ${def.kebahagiaan > 0 ? '+' : ''}${def.kebahagiaan}`);
  if (def.sembuhLuka) out.push(`Sembuh ${def.sembuhLuka} luka`);
  return out;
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

/** Alasan barang belum bisa dibeli, atau null bila boleh. */
export function marketGoodLockReason(state: GameState, goodId: string): string | null {
  if (state.phase !== 'dashboard') return 'Pasar hanya tersedia di fase kehidupan.';
  const def = getMarketGood(goodId);
  if (!def) return 'Barang tidak dikenal.';
  if (def.lokasi && def.lokasi.length > 0 && !def.lokasi.includes(state.world.locationId)) {
    return `Hanya dijual di ${placeNames(def.lokasi)}.`;
  }
  if (marketGoodBought(state, def.id) >= def.batasPerTahun) {
    return `Batas pembelian tahun ini sudah habis (${def.batasPerTahun}/tahun).`;
  }
  if (state.character.stats.yul < def.harga) {
    return `Butuh ${def.harga} Yul (punya ${state.character.stats.yul}).`;
  }
  return null;
}

/** Beli satu barang pasar: potong Yul, terapkan efek/kebahagiaan/penyembuhan luka, catat kuota & jurnal. */
export function buyMarketGood(state: GameState, goodId: string): GameState {
  if (marketGoodLockReason(state, goodId)) return state;
  const def = getMarketGood(goodId)!;
  const effects: EffectMap = { ...(def.efek ?? {}), yul: -def.harga };
  const applied = applyEffects(state.character, effects);
  let character = applied.levelResult.character;
  let nextActions = {
    ...state.actions,
    happiness: clampHappiness(state.actions.happiness + (def.kebahagiaan ?? 0)),
    marketBought: { ...state.actions.marketBought, [def.id]: marketGoodBought(state, def.id) + 1 },
  };
  if (def.sembuhLuka && def.sembuhLuka > 0) {
    nextActions = {
      ...nextActions,
      wounds: Math.max(0, woundCount(state.actions) - Math.round(def.sembuhLuka)),
    };
  }
  // HP hasil barang tidak pernah melewati plafon luka (setelah luka yang disembuhkan dihitung).
  const ratio = WOUND_CAP_RATIOS[woundCount(nextActions)] ?? 1;
  const cap = Math.max(1, Math.round(character.stats.maxHp * ratio));
  if (character.stats.hp > cap) {
    character = { ...character, stats: { ...character.stats, hp: cap } };
  }
  let next: GameState = { ...state, character, actions: nextActions };
  const summary = marketGoodSummary(def);
  next = appendJournal(next, {
    yang: 'Pasar',
    judul: `Membeli ${def.name}`,
    teks: `${def.name} dibeli seharga ${def.harga} Yul${summary.length > 0 ? `: ${summary.join(', ')}` : ''}.`,
  });
  next = appendLevelJournal(next, applied.levelResult.levelsGained);
  return next;
}
