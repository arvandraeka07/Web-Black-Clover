import { describe, expect, it } from 'vitest';
import type { CharacterInput, GameState, ShopItemDef } from '../types/game';
import { SHOP_ITEMS, getShopItem } from '../data';
import { endMonth } from './actions';
import { createNewGame } from './reducer';
import { buyItem, shopItemCost, shopItemEffectLabel, shopLockReason } from './shop';

const INPUT: CharacterInput = {
  name: 'Arka',
  gender: 'male',
  appearance: { hairColor: '#2b1846', skinColor: '#e8c39e', eyeColor: '#4a2b74', hairStyle: 'short' },
  nature: 'brave',
  origin: 'commoner',
  attribute: 'fire',
};

function dashboard(seed = 11): GameState {
  const base = createNewGame(INPUT, seed, '2026-01-01T00:00:00.000Z');
  return { ...base, phase: 'dashboard', character: { ...base.character, age: 16 } };
}

function withClovers(state: GameState, clovers: number): GameState {
  return { ...state, actions: { ...state.actions, clovers } };
}

function apItem(): ShopItemDef {
  return getShopItem('ap')!;
}

describe('Toko Clover', () => {
  it('isi toko lengkap 13 barang dengan id unik', () => {
    expect(SHOP_ITEMS).toHaveLength(13);
    expect(new Set(SHOP_ITEMS.map((i) => i.id)).size).toBe(13);
  });

  it('harga AP Ekstra naik bertingkat 5 → 10 → 20 → 40 lalu tetap 40', () => {
    const base = withClovers(dashboard(), 500);
    const item = apItem();
    const expected = [5, 10, 20, 40, 40];
    let state = base;
    for (const cost of expected) {
      expect(shopItemCost(state, item)).toBe(cost);
      // AP penuh menghalangi pembelian, jadi kurangi AP dulu agar bisa membeli.
      const ready = { ...state, actions: { ...state.actions, ap: 0 } };
      const next = buyItem(ready, 'ap');
      expect(next.actions.clovers).toBe(ready.actions.clovers - cost);
      state = next;
    }
    expect(state.actions.apPurchases).toBe(5);
  });

  it('harga barang non-AP tidak berubah setelah membeli AP', () => {
    const base = withClovers(dashboard(), 500);
    expect(shopItemCost(base, getShopItem('tiket')!)).toBe(15);
    const bought = buyItem({ ...base, actions: { ...base.actions, ap: 0 } }, 'ap');
    expect(shopItemCost(bought, getShopItem('tiket')!)).toBe(15);
  });

  it('pembelian AP menambah AP, menaikkan apPurchases, dan mencatat jurnal berisi harga aktual', () => {
    const base = withClovers(dashboard(), 100);
    const ready = { ...base, actions: { ...base.actions, ap: 1 } };
    const next = buyItem(ready, 'ap');
    expect(next.actions.ap).toBe(2);
    expect(next.actions.apPurchases).toBe(1);
    expect(next.journal[next.journal.length - 1]!.teks).toContain('(5 Clover)');
  });

  it('AP penuh ditolak tanpa mengubah state', () => {
    const base = withClovers(dashboard(), 100);
    expect(shopLockReason(base, 'ap')).toContain('masih penuh');
    expect(buyItem(base, 'ap')).toBe(base);
  });

  it('Clover kurang ditolak dan pesan menyebut harga bertingkat terbaru', () => {
    const base = dashboard();
    expect(shopLockReason(base, 'ap')).toContain('Butuh 5 Clover');
    // Setelah 2 pembelian, harga menjadi 20 — pesan ikut menyesuaikan.
    const raised: GameState = { ...base, actions: { ...base.actions, apPurchases: 2 } };
    expect(shopItemCost(raised, apItem())).toBe(20);
    expect(shopLockReason(raised, 'ap')).toContain('Butuh 20 Clover');
    expect(buyItem(raised, 'ap')).toBe(raised);
  });

  it('endMonth mereset apPurchases sehingga harga kembali 5', () => {
    const base = withClovers(dashboard(), 500);
    let state = base;
    for (let i = 0; i < 3; i++) {
      state = buyItem({ ...state, actions: { ...state.actions, ap: 0 } }, 'ap');
    }
    expect(shopItemCost(state, apItem())).toBe(40);
    const next = endMonth(state);
    expect(next.actions.apPurchases).toBe(0);
    expect(shopItemCost(next, apItem())).toBe(5);
  });

  it('AP Ekstra tidak melebihi apMax', () => {
    const base = withClovers(dashboard(), 100);
    const ready = { ...base, actions: { ...base.actions, ap: base.actions.apMax - 1 } };
    const next = buyItem(ready, 'ap');
    expect(next.actions.ap).toBe(ready.actions.apMax);
  });

  it('efek EXP menambah EXP atau menaikkan level', () => {
    const base = withClovers(dashboard(), 100);
    const next = buyItem(base, 'ramuan');
    const leveled = next.character.level > base.character.level;
    expect(leveled || next.character.exp > base.character.exp).toBe(true);
    expect(next.actions.clovers).toBe(90);
    expect(next.journal[next.journal.length - 1]!.teks).toContain('+80 EXP');
  });

  it('barang sekali beli tidak bisa dibeli dua kali', () => {
    const base = withClovers(dashboard(), 200);
    const once = buyItem(base, 'pedang');
    expect(once.actions.gear).toContain('pedang');
    expect(shopLockReason(once, 'pedang')).toContain('Sudah dimiliki');
    expect(buyItem(once, 'pedang')).toBe(once);
  });

  it('Putaran Takdir dan Putaran Diberkati menambah saldo', () => {
    const base = withClovers(dashboard(), 100);
    const spins = buyItem(base, 'tiket');
    expect(spins.actions.spins).toBe(base.actions.spins + 10);
    const blessed = buyItem(spins, 'berkah');
    expect(blessed.actions.blessedSpins).toBe(spins.actions.blessedSpins + 1);
  });

  it('label efek barang sesuai jenisnya', () => {
    expect(shopItemEffectLabel(getShopItem('ap')!)).toBe('+1 AP');
    expect(shopItemEffectLabel(getShopItem('ramuan')!)).toBe('+80 EXP');
    expect(shopItemEffectLabel(getShopItem('tiket')!)).toBe('+10 Putaran Takdir');
    expect(shopItemEffectLabel(getShopItem('berkah')!)).toBe('+1 Putaran Diberkati');
    expect(shopItemEffectLabel(getShopItem('pedang')!)).toContain('Strength');
  });

  it('toko hanya aktif di fase kehidupan', () => {
    const childhood = createNewGame(INPUT, 1);
    expect(shopLockReason(childhood, 'ap')).toContain('fase kehidupan');
    expect(buyItem(childhood, 'ap')).toBe(childhood);
  });

  it('Ramuan Penyembuh menutup satu luka dan memulihkan HP sampai plafon baru', () => {
    const base = withClovers(dashboard(), 100);
    const sakit: GameState = {
      ...base,
      character: { ...base.character, stats: { ...base.character.stats, hp: 20, maxHp: 100 } },
      actions: { ...base.actions, wounds: 2 },
    };
    const sembuh = buyItem(sakit, 'ramuan-obat');
    expect(sembuh.actions.clovers).toBe(100 - getShopItem('ramuan-obat')!.cost);
    expect(sembuh.actions.wounds).toBe(1);
    expect(sembuh.character.stats.hp).toBe(85);
    expect(sembuh.journal[sembuh.journal.length - 1]!.teks).toContain('Pulihkan HP & tutup 1 luka');
  });

  it('Ramuan Penyembuh terkunci saat kondisi sudah penuh', () => {
    const sehat = withClovers(dashboard(), 100);
    expect(shopLockReason(sehat, 'ramuan-obat')).toBe('Kondisi sudah pulih sepenuhnya.');
    expect(buyItem(sehat, 'ramuan-obat')).toBe(sehat);
    expect(shopItemEffectLabel(getShopItem('ramuan-obat')!)).toBe('Pulihkan HP & tutup 1 luka');
  });

  it('barang tidak dikenal ditolak', () => {
    const base = withClovers(dashboard(), 100);
    expect(shopLockReason(base, 'tidak-ada')).toContain('tidak dikenal');
    expect(buyItem(base, 'tidak-ada')).toBe(base);
  });
});
