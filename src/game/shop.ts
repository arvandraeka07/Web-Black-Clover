// Toko Clover (port gameplay v5): belanja dengan Clover untuk AP, Putaran Takdir,
// Putaran Diberkati, atau stat permanen sekali-beli. Semua fungsi murni.

import { SHOP_ITEMS, getShopItem } from '../data';
import type { ActionState, Character, EffectMap, GameState, JournalEntry, ShopItemDef } from '../types/game';
import { applyEffects } from './events';
import { applyStatEffects, formatEffectSummary } from './progression';
import { WOUND_CAP_RATIOS, vitalityCap, woundCount } from './vitality';
import { HARGA_TOKO_FLAG } from './world';

export { SHOP_ITEMS };

/** Harga AP Ekstra naik bertingkat per pembelian dalam satu bulan. */
const AP_COST_STEPS = [5, 10, 20, 40];

/** Harga barang saat ini (AP Ekstra memakai harga bertingkat per bulan; diskon peristiwa dunia v12). */
export function shopItemCost(state: GameState, item: ShopItemDef): number {
  let base = item.cost;
  if (item.effect === 'ap') {
    const step = Math.min(state.actions.apPurchases ?? 0, AP_COST_STEPS.length - 1);
    base = AP_COST_STEPS[step]!;
  }
  // Peristiwa dunia bercabang bisa mengubah harga toko (persen; negatif = diskon).
  const pct = state.world?.flags?.[HARGA_TOKO_FLAG];
  if (typeof pct === 'number' && Number.isFinite(pct) && pct !== 0) {
    return Math.max(1, Math.round(base * (1 + pct / 100)));
  }
  return base;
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

/** Terapkan efek satu barang Toko Clover tanpa biaya Clover. Dipakai pembelian dan hadiah relasi. */
export function applyShopItemEffect(
  character: Character,
  actions: ActionState,
  item: ShopItemDef,
): { character: Character; actions: ActionState } {
  let nextCharacter = character;
  const nextActions: ActionState = { ...actions };
  switch (item.effect) {
    case 'ap':
      nextActions.ap = Math.min(nextActions.apMax, nextActions.ap + item.amount);
      nextActions.apPurchases = (nextActions.apPurchases ?? 0) + 1;
      break;
    case 'spins':
      nextActions.spins += item.amount;
      break;
    case 'blessedSpins':
      nextActions.blessedSpins += item.amount;
      break;
    case 'stat':
      if (item.stat) {
        nextCharacter = {
          ...nextCharacter,
          stats: applyStatEffects(nextCharacter.stats, { [item.stat]: item.amount }),
        };
      }
      break;
    case 'exp': {
      const applied = applyEffects(nextCharacter, { exp: item.amount });
      nextCharacter = applied.levelResult.character;
      break;
    }
    case 'heal': {
      nextActions.wounds = Math.max(0, woundCount(actions) - item.amount);
      const ratio = WOUND_CAP_RATIOS[woundCount(nextActions)] ?? 1;
      const cap = Math.max(1, Math.round(nextCharacter.stats.maxHp * ratio));
      nextCharacter = { ...nextCharacter, stats: { ...nextCharacter.stats, hp: cap } };
      break;
    }
  }
  return { character: nextCharacter, actions: nextActions };
}

/** Beli satu barang dari Toko Clover. Mengurangi Clover dan menerapkan efeknya. */
export function buyItem(state: GameState, itemId: string): GameState {
  if (shopLockReason(state, itemId)) return state;
  const item = getShopItem(itemId)!;
  const cost = shopItemCost(state, item);
  const applied = applyShopItemEffect(state.character, state.actions, item);
  const character = applied.character;
  const actions = {
    ...applied.actions,
    clovers: state.actions.clovers - cost,
    gear: item.once ? [...state.actions.gear, item.id] : state.actions.gear,
  };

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
