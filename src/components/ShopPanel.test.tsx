// @vitest-environment jsdom
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { CharacterInput, GameState } from '../types/game';
import { createNewGame } from '../game/reducer';
import { SHOP_ITEMS, getShopItem } from '../data';

const dispatch = vi.fn();
const play = vi.fn();
const stateRef: { current: GameState } = { current: undefined as unknown as GameState };

vi.mock('../state/GameContext', () => ({
  useGame: () => ({ state: stateRef.current, dispatch, play }),
}));

import { ShopPanel } from './ShopPanel';

const INPUT: CharacterInput = {
  name: 'Arka',
  gender: 'male',
  appearance: { hairColor: '#2b1846', skinColor: '#e8c39e', eyeColor: '#4a2b74', hairStyle: 'short' },
  nature: 'brave',
  origin: 'commoner',
  attribute: 'fire',
};

function dashboard(overrides: Partial<GameState['actions']> = {}): GameState {
  const base = createNewGame(INPUT, 5, '2026-01-01T00:00:00.000Z');
  return {
    ...base,
    phase: 'dashboard',
    character: { ...base.character, age: 16 },
    actions: { ...base.actions, clovers: 100, ...overrides },
  };
}

beforeEach(() => {
  cleanup();
  dispatch.mockClear();
  play.mockClear();
});

describe('ShopPanel', () => {
  it('menampilkan semua barang dan saldo Clover', () => {
    stateRef.current = dashboard();
    render(<ShopPanel onClose={() => {}} inline />);
    expect(screen.getByText('Toko Clover')).toBeTruthy();
    for (const item of SHOP_ITEMS) {
      expect(screen.getByText(item.name)).toBeTruthy();
    }
    expect(screen.getByText('100')).toBeTruthy();
  });

  it('harga AP Ekstra tampil 5 saat belum ada pembelian bulan ini', () => {
    stateRef.current = dashboard({ apPurchases: 0, ap: 1 });
    render(<ShopPanel onClose={() => {}} inline />);
    const title = screen.getByTitle('Beli AP Ekstra dengan 5 Clover');
    expect(title).toBeTruthy();
  });

  it('harga AP Ekstra naik menjadi 10, 20, dan 40 sesuai jumlah pembelian', () => {
    for (const [count, cost] of [
      [1, 10],
      [2, 20],
      [3, 40],
      [9, 40],
    ] as const) {
      stateRef.current = dashboard({ apPurchases: count, ap: 1 });
      render(<ShopPanel onClose={() => {}} inline />);
      expect(screen.getByTitle(`Beli AP Ekstra dengan ${cost} Clover`)).toBeTruthy();
      cleanup();
    }
  });

  it('harga barang non-AP tetap wajar walau AP sudah dibeli beberapa kali', () => {
    stateRef.current = dashboard({ apPurchases: 3 });
    render(<ShopPanel onClose={() => {}} inline />);
    const tiket = getShopItem('tiket')!;
    expect(screen.getByTitle(`Beli ${tiket.name} dengan ${tiket.cost} Clover`)).toBeTruthy();
  });

  it('klik Beli mengirim BUY_ITEM dan memunculkan notifikasi dengan harga aktual', () => {
    stateRef.current = dashboard({ apPurchases: 2, ap: 1 });
    render(<ShopPanel onClose={() => {}} inline />);
    fireEvent.click(screen.getByTitle('Beli AP Ekstra dengan 20 Clover'));
    expect(dispatch).toHaveBeenCalledWith({ type: 'BUY_ITEM', itemId: 'ap' });
    expect(play).toHaveBeenCalledWith('coin');
    expect(screen.getByText(/AP Ekstra dibeli \(20 Clover\)/)).toBeTruthy();
  });

  it('Clover kurang membuat tombol Beli AP nonaktif dan menampilkan alasan', () => {
    stateRef.current = dashboard({ clovers: 1, ap: 1 });
    render(<ShopPanel onClose={() => {}} inline />);
    const button = screen.getByTitle('Clover kurang 4. Butuh 5 Clover.') as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    expect(screen.getByText('Clover kurang 4. Butuh 5 Clover.')).toBeTruthy();
    fireEvent.click(button);
    expect(dispatch).not.toHaveBeenCalled();
  });

  it('AP penuh menonaktifkan pembelian AP Ekstra', () => {
    stateRef.current = dashboard({ ap: 12, apMax: 12 });
    render(<ShopPanel onClose={() => {}} inline />);
    const button = screen.getByTitle('AP tahun ini masih penuh.') as HTMLButtonElement;
    expect(button.disabled).toBe(true);
  });

  it('tombol tutup memanggil onClose', () => {
    stateRef.current = dashboard();
    const onClose = vi.fn();
    render(<ShopPanel onClose={onClose} inline />);
    fireEvent.click(screen.getByLabelText('Tutup panel, kembali ke Life'));
    expect(onClose).toHaveBeenCalled();
  });
});
