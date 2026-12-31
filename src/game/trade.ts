// Tahap 40 (v34): Pasar Lanjutan — dagang komoditas. Komoditas dibeli di kota sumber
// (kuota per tahun) lalu dijual dengan harga tinggi di kota tujuan. Stok disimpan di
// `actions.tradeStock`; kuota pembelian di `actions.tradeBought` (direset tiap Akhiri Tahun).
// Semua fungsi murni dan deterministik.

import { TRADE_GOODS, getLocation, getTradeGood } from '../data';
import type { GameState, JournalEntry, TradeGoodDef } from '../types/game';

function placeNames(ids: string[] | undefined): string {
  if (!ids || ids.length === 0) return 'lokasi tertentu';
  return ids.map((id) => getLocation(id)?.name ?? id).join(' atau ');
}

function appendJournal(state: GameState, entry: { yang: string; judul: string; teks: string }): GameState {
  const id = `j${state.journalCounter + 1}`;
  const full: JournalEntry = { ...entry, id, usia: state.character.age };
  return { ...state, journal: [...state.journal, full], journalCounter: state.journalCounter + 1 };
}

/** Stok komoditas yang sedang dipegang pemain. */
export function tradeStockOf(state: GameState, goodId: string): number {
  return Math.max(0, Math.floor(state.actions.tradeStock[goodId] ?? 0));
}

/** Jumlah komoditas ini yang sudah dibeli pada tahun berjalan. */
export function tradeBought(state: GameState, goodId: string): number {
  return Math.max(0, Math.floor(state.actions.tradeBought[goodId] ?? 0));
}

/** Sisa kuota pembelian komoditas ini tahun ini. */
export function tradeBuyRemaining(state: GameState, def: TradeGoodDef): number {
  return Math.max(0, def.batasBeliPerTahun - tradeBought(state, def.id));
}

/** Komoditas yang sedang dijual di lokasi pemain (bisa dibeli). */
export function tradeGoodsBuyableAt(state: GameState): TradeGoodDef[] {
  const here = state.world.locationId;
  return TRADE_GOODS.filter((g) => g.lokasiBeli.includes(here));
}

/** Komoditas yang bisa dijual dengan harga tinggi di lokasi pemain. */
export function tradeGoodsSellableAt(state: GameState): TradeGoodDef[] {
  const here = state.world.locationId;
  return TRADE_GOODS.filter((g) => g.lokasiJual.includes(here));
}

/** Keuntungan kotor per unit bila dibeli di kota sumber dan dijual di kota tujuan. */
export function tradeProfitPerUnit(def: TradeGoodDef): number {
  return def.hargaJual - def.hargaBeli;
}

/** Ringkasan komoditas untuk chip UI dan jurnal. */
export function tradeSummaryLines(def: TradeGoodDef): string[] {
  return [
    `Beli ${def.hargaBeli} Yul`,
    `Jual ${def.hargaJual} Yul`,
    `Untung +${tradeProfitPerUnit(def)} Yul/unit`,
  ];
}

/** Alasan komoditas belum bisa dibeli, atau null bila boleh. */
export function tradeBuyLockReason(state: GameState, goodId: string): string | null {
  if (state.phase !== 'dashboard') return 'Pasar hanya tersedia di fase kehidupan.';
  const def = getTradeGood(goodId);
  if (!def) return 'Komoditas tidak dikenal.';
  if (!def.lokasiBeli.includes(state.world.locationId)) {
    return `Hanya dibeli di ${placeNames(def.lokasiBeli)}.`;
  }
  if (tradeBought(state, def.id) >= def.batasBeliPerTahun) {
    return `Kuota pembelian tahun ini habis (${def.batasBeliPerTahun}/tahun).`;
  }
  if (state.character.stats.yul < def.hargaBeli) {
    return `Butuh ${def.hargaBeli} Yul (punya ${state.character.stats.yul}).`;
  }
  return null;
}

/** Beli satu unit komoditas: potong Yul, tambah stok, catat kuota & jurnal. */
export function buyTradeGood(state: GameState, goodId: string): GameState {
  if (tradeBuyLockReason(state, goodId)) return state;
  const def = getTradeGood(goodId)!;
  let next: GameState = {
    ...state,
    character: {
      ...state.character,
      stats: { ...state.character.stats, yul: state.character.stats.yul - def.hargaBeli },
    },
    actions: {
      ...state.actions,
      tradeStock: { ...state.actions.tradeStock, [def.id]: tradeStockOf(state, def.id) + 1 },
      tradeBought: { ...state.actions.tradeBought, [def.id]: tradeBought(state, def.id) + 1 },
    },
  };
  next = appendJournal(next, {
    yang: 'Pasar',
    judul: `Membeli ${def.name} (dagang)`,
    teks: `${def.name} dibeli seharga ${def.hargaBeli} Yul di ${placeNames(def.lokasiBeli)}. Bisa dijual ${def.hargaJual} Yul di ${placeNames(def.lokasiJual)}.`,
  });
  return next;
}

/** Alasan komoditas belum bisa dijual, atau null bila boleh. */
export function tradeSellLockReason(state: GameState, goodId: string, amount = 1): string | null {
  if (state.phase !== 'dashboard') return 'Pasar hanya tersedia di fase kehidupan.';
  const def = getTradeGood(goodId);
  if (!def) return 'Komoditas tidak dikenal.';
  if (!Number.isInteger(amount) || amount < 1) return 'Jumlah jual tidak valid.';
  if (!def.lokasiJual.includes(state.world.locationId)) {
    return `Hanya dijual di ${placeNames(def.lokasiJual)}.`;
  }
  if (tradeStockOf(state, goodId) < amount) {
    return `Stok ${def.name} tidak cukup (punya ${tradeStockOf(state, goodId)}).`;
  }
  return null;
}

/** Jual sejumlah komoditas di kota tujuan: tambah Yul, kurangi stok, catat jurnal. */
export function sellTradeGood(state: GameState, goodId: string, amount = 1): GameState {
  if (tradeSellLockReason(state, goodId, amount)) return state;
  const def = getTradeGood(goodId)!;
  const total = def.hargaJual * amount;
  let next: GameState = {
    ...state,
    character: {
      ...state.character,
      stats: { ...state.character.stats, yul: state.character.stats.yul + total },
    },
    actions: {
      ...state.actions,
      tradeStock: { ...state.actions.tradeStock, [def.id]: tradeStockOf(state, def.id) - amount },
    },
  };
  next = appendJournal(next, {
    yang: 'Pasar',
    judul: `Menjual ${def.name} (dagang)`,
    teks: `${amount} ${def.name} dijual seharga ${def.hargaJual} Yul/unit di ${placeNames(def.lokasiJual)}: +${total} Yul.`,
  });
  return next;
}
