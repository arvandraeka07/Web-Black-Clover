// Toko Clover (port gameplay v5): belanja dengan Clover untuk AP, Putaran Takdir,
// Putaran Diberkati, atau stat permanen sekali-beli. Semua fungsi murni.

import { SHOP_ITEMS, getShopItem } from '../data';
import type { EffectMap, GameState, JournalEntry, ShopItemDef } from '../types/game';
import { applyEffects } from './events';
import { applyStatEffects, formatEffectSummary } from './progression';
import { vitalityCap, woundCount } from './vitality';

export { SHOP_ITEMS };

/** Harga AP Ekstra naik bertingkat per pembelian dalam satu bulan. */
const AP_COST_STEPS = [5, 10, 20, 40];

/** Harga barang saat ini (AP Ekstra memakai harga bertingkat per bulan). */
export function shopItemCost(state: GameState, item: ShopItemDef): number {
  if (item.effect !== 'ap') return item.cost;
  const step = Math.min(state.actions.apPurchases ?? 0, AP_COST_STEPS.length - 1);
  return AP_COST_STEPS[step]!;
}

/** Alasan barang belum bisa dibeli, atau null bila boleh. */
export function shopLockReason(state: GameState, itemId: string): string | null {
  if (state.phase !== 'dashboard') return 'Toko Clover hanya tersedia di fase kehidupan.';
  const item = getShopItem(itemId);
  if (!item) return 'Barang tidak dikenal.';
  if (item.once && state.actions.gear.includes(item.id)) return 'Sudah dimiliki (sekali beli).';
  const cost = shopItemCost(state, item);
  if (state.actions.clovers < cost) {
    return `Clover kurang ${cost - state.actions.clovers}. Butuh ${cost} Clover.`;
  }
  if (item.effect === 'ap' && state.actions.ap >= state.actions.apMax) return 'AP bulan ini masih penuh.';
  if (item.effect === 'heal' && state.character.stats.hp >= vitalityCap(state) && woundCount(state.actions) === 0) {
    return 'Kondisi sudah pulih sepenuhnya.';
  }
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
    case 'exp':
      return `+${item.amount} EXP`;
    case 'heal':
      return 'Pulihkan HP & tutup 1 luka';
    default:
      return '';
  }
}

/** Beli satu barang dari Toko Clover. Mengurangi Clover dan menerapkan efeknya. */
export function buyItem(state: GameState, itemId: string): GameState {
  if (shopLockReason(state, itemId)) return state;
  const item = getShopItem(itemId)!;
  const cost = shopItemCost(state, item);
  let character = state.character;
  const actions = {
    ...state.actions,
    clovers: state.actions.clovers - cost,
    gear: item.once ? [...state.actions.gear, item.id] : state.actions.gear,
  };

  switch (item.effect) {
    case 'ap':
      actions.ap = Math.min(actions.apMax, actions.ap + item.amount);
      actions.apPurchases = (state.actions.apPurchases ?? 0) + 1;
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
    case 'exp': {
      const applied = applyEffects(character, { exp: item.amount });
      character = applied.levelResult.character;
      break;
    }
    case 'heal': {
      actions.wounds = Math.max(0, woundCount(state.actions) - item.amount);
      const cap = vitalityCap({ ...state, actions });
      character = { ...character, stats: { ...character.stats, hp: cap } };
      break;
    }
  }

  const id = `j${state.journalCounter + 1}`;
  const entry: JournalEntry = {
    id,
    yang: 'Toko',
    judul: item.name,
    teks: `Membeli ${item.name} (${cost} Clover): ${shopItemEffectLabel(item)}.`,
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
