// Toko Clover (port gameplay v5): belanja dengan Clover untuk AP, Putaran Takdir,
// Putaran Diberkati, atau stat permanen sekali-beli. Semua fungsi murni.

import { SHOP_ITEMS, getShopItem } from '../data';
import type { EffectMap, GameState, JournalEntry, ShopItemDef } from '../types/game';
import { applyStatEffects, formatEffectSummary } from './progression';

export { SHOP_ITEMS };

/** Alasan barang belum bisa dibeli, atau null bila boleh. */
export function shopLockReason(state: GameState, itemId: string): string | null {
  if (state.phase !== 'dashboard') return 'Toko Clover hanya tersedia di fase kehidupan.';
  const item = getShopItem(itemId);
  if (!item) return 'Barang tidak dikenal.';
  if (item.once && state.actions.gear.includes(item.id)) return 'Sudah dimiliki (sekali beli).';
  if (state.actions.clovers < item.cost) {
    return `Clover kurang ${item.cost - state.actions.clovers}. Butuh ${item.cost} Clover.`;
  }
  if (item.effect === 'ap' && state.actions.ap >= state.actions.apMax) return 'AP bulan ini masih penuh.';
  return null;
}

/** Efek barang dalam bentuk EffectMap stat (untuk item stat) atau ringkasan teks. */
export function shopItemEffectLabel(item: ShopItemDef): string {
  switch (item.effect) {
    case 'ap':
      return `+${item.amount} AP`;
    case 'spins':
      return `+${item.amount} Putaran Takdir`;
    case 'blessedSpins':
      return `+${item.amount} Putaran Diberkati`;
    case 'stat':
      return item.stat ? formatEffectSummary({ [item.stat]: item.amount } as EffectMap).join(', ') : `+${item.amount}`;
    default:
      return '';
  }
}

/** Beli satu barang dari Toko Clover. Mengurangi Clover dan menerapkan efeknya. */
export function buyItem(state: GameState, itemId: string): GameState {
  if (shopLockReason(state, itemId)) return state;
  const item = getShopItem(itemId)!;
  let character = state.character;
  const actions = {
    ...state.actions,
    clovers: state.actions.clovers - item.cost,
    gear: item.once ? [...state.actions.gear, item.id] : state.actions.gear,
  };

  switch (item.effect) {
    case 'ap':
      actions.ap = Math.min(actions.apMax, actions.ap + item.amount);
      break;
    case 'spins':
      actions.spins += item.amount;
      break;
    case 'blessedSpins':
      actions.blessedSpins += item.amount;
      break;
    case 'stat':
      if (item.stat) {
        character = { ...character, stats: applyStatEffects(character.stats, { [item.stat]: item.amount }) };
      }
      break;
  }

  const id = `j${state.journalCounter + 1}`;
  const entry: JournalEntry = {
    id,
    yang: 'Toko',
    judul: item.name,
    teks: `Membeli ${item.name} (${item.cost} Clover): ${shopItemEffectLabel(item)}.`,
    usia: state.character.age,
  };
  return {
    ...state,
    character,
    actions,
    journal: [...state.journal, entry],
    journalCounter: state.journalCounter + 1,
  };
}
