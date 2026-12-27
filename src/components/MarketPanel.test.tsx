// @vitest-environment jsdom
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { CharacterInput, GameState } from '../types/game';
import { createNewGame } from '../game/reducer';

const dispatch = vi.fn();
const play = vi.fn();
const stateRef: { current: GameState } = { current: undefined as unknown as GameState };

vi.mock('../state/GameContext', () => ({
  useGame: () => ({ state: stateRef.current, dispatch, play }),
}));

import { MarketPanel } from './MarketPanel';

const INPUT: CharacterInput = {
  name: 'Arka',
  gender: 'male',
  appearance: { hairColor: '#2b1846', skinColor: '#e8c39e', eyeColor: '#4a2b74', hairStyle: 'short' },
  nature: 'brave',
  origin: 'commoner',
  attribute: 'fire',
};

function dashboard(
  overrides: Partial<GameState['actions']> = {},
  character: Partial<GameState['character']> = {},
  locationId = 'hage',
): GameState {
  const base = createNewGame(INPUT, 5, '2026-01-01T00:00:00.000Z');
  return {
    ...base,
    phase: 'dashboard',
    character: { ...base.character, age: 18, stats: { ...base.character.stats, yul: 100 }, ...character },
    actions: { ...base.actions, ...overrides },
    world: { ...base.world, locationId },
  };
}

beforeEach(() => {
  cleanup();
  dispatch.mockClear();
  play.mockClear();
});

describe('MarketPanel', () => {
  it('menampilkan barang dasar + barang khas lokasi sekarang saja', () => {
    stateRef.current = dashboard();
    render(<MarketPanel onClose={() => {}} inline />);
    expect(screen.getByText('Market')).toBeTruthy();
    expect(screen.getByText('Roti Hangat')).toBeTruthy();
    expect(screen.getByText('Kue Madu Hage')).toBeTruthy();
    expect(screen.queryByText('Buku Catatan Menara')).toBeNull();
    expect(screen.getAllByText(/khas Desa Hage/).length).toBeGreaterThan(0);
  });

  it('membeli barang mengirim BUY_MARKET_GOOD', () => {
    stateRef.current = dashboard();
    render(<MarketPanel onClose={() => {}} inline />);
    const btn = screen.getByTitle('Beli Teh Herbal dengan 5 Yul') as HTMLButtonElement;
    expect(btn.disabled).toBe(false);
    fireEvent.click(btn);
    expect(dispatch).toHaveBeenCalledWith({ type: 'BUY_MARKET_GOOD', goodId: 'teh-herbal' });
  });

  it('kuota habis atau Yul kurang menonaktifkan tombol dengan alasan', () => {
    stateRef.current = dashboard({ marketBought: { 'roti-hangat': 3 } });
    render(<MarketPanel onClose={() => {}} inline />);
    const habis = screen.getByTitle('Batas pembelian tahun ini sudah habis (3/tahun).') as HTMLButtonElement;
    expect(habis.disabled).toBe(true);

    cleanup();
    stateRef.current = dashboard({}, { stats: { ...dashboard().character.stats, yul: 2 } });
    render(<MarketPanel onClose={() => {}} inline />);
    const miskin = screen.getByTitle('Butuh 6 Yul (punya 2).') as HTMLButtonElement;
    expect(miskin.disabled).toBe(true);
  });
});
