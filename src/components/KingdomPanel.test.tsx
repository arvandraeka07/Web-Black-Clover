// @vitest-environment jsdom
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { CharacterInput, GameState } from '../types/game';
import { createNewGame } from '../game/reducer';
import { WORLD_LOCATIONS } from '../data';

const dispatch = vi.fn();
const play = vi.fn();
const stateRef: { current: GameState } = { current: undefined as unknown as GameState };

vi.mock('../state/GameContext', () => ({
  useGame: () => ({ state: stateRef.current, dispatch, play }),
}));

import { KingdomPanel } from './KingdomPanel';

const INPUT: CharacterInput = {
  name: 'Arka',
  gender: 'male',
  appearance: { hairColor: '#2b1846', skinColor: '#e8c39e', eyeColor: '#4a2b74', hairStyle: 'short' },
  nature: 'brave',
  origin: 'commoner',
  attribute: 'fire',
};

function dashboard(overrides: Partial<GameState> = {}): GameState {
  const base = createNewGame(INPUT, 5, '2026-01-01T00:00:00.000Z');
  return {
    ...base,
    phase: 'dashboard',
    character: { ...base.character, age: 17, squad: 'black-bulls', rank: 'Junior Kelas 3' },
    world: { ...base.world, locationId: 'hage', visitedLocations: ['hage'] },
    ...overrides,
  };
}

beforeEach(() => {
  cleanup();
  dispatch.mockClear();
  play.mockClear();
});

describe('KingdomPanel', () => {
  it('menampilkan judul, lokasi sekarang, dan jumlah tempat dikunjungi', () => {
    stateRef.current = dashboard();
    render(<KingdomPanel onClose={() => {}} inline />);
    expect(screen.getByText('Peta Dunia')).toBeTruthy();
    expect(screen.getAllByText(/Desa Hage/).length).toBeGreaterThan(0);
    expect(screen.getByText(/1\/14 tempat dikunjungi/)).toBeTruthy();
  });

  it('menampilkan seluruh 14 lokasi sebagai tombol perjalanan atau penanda "di sini"', () => {
    stateRef.current = dashboard();
    render(<KingdomPanel onClose={() => {}} inline />);
    for (const def of WORLD_LOCATIONS) {
      const travel = screen.queryByLabelText(`Perjalanan ke ${def.name}`) as HTMLButtonElement | null;
      const here = screen.queryAllByText('Kamu di sini');
      expect(travel).toBeTruthy();
      if (def.id === 'hage') {
        expect(here.length).toBeGreaterThan(0);
        expect(travel!.disabled).toBe(true);
      }
    }
  });

  it('menampilkan syarat gerbang yang belum terpenuhi untuk lokasi terkunci', () => {
    stateRef.current = dashboard();
    render(<KingdomPanel onClose={() => {}} inline />);
    // Benteng Diamond butuh pangkat 6, reputasi 145, dan 28 misi.
    const btn = screen.getByLabelText('Perjalanan ke Benteng Perbatasan Diamond') as HTMLButtonElement;
    expect(btn.disabled).toBe(true);
    expect(screen.getAllByText(/Terkunci:/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Reputasi 145/).length).toBeGreaterThan(0);
  });

  it('menekan tombol perjalanan mengirim TRAVEL untuk lokasi yang terbuka', () => {
    stateRef.current = dashboard();
    render(<KingdomPanel onClose={() => {}} inline />);
    fireEvent.click(screen.getByLabelText('Perjalanan ke Menara Grimoire'));
    expect(dispatch).toHaveBeenCalledWith({ type: 'TRAVEL', locationId: 'menara-grimoire' });
  });

  it('tab Clover menyaring daftar ke sembilan lokasi Clover saja', () => {
    stateRef.current = dashboard();
    render(<KingdomPanel onClose={() => {}} inline />);
    fireEvent.click(screen.getByText('Clover'));
    expect(screen.queryByLabelText('Perjalanan ke Istana Beku Spade')).toBeNull();
    expect(screen.getByLabelText('Perjalanan ke Menara Grimoire')).toBeTruthy();
  });

  it('tab Anda hanya menampilkan lokasi yang pernah dikunjungi', () => {
    const base = dashboard();
    stateRef.current = { ...base, world: { ...base.world, locationId: 'hage', visitedLocations: [] } };
    render(<KingdomPanel onClose={() => {}} inline />);
    fireEvent.click(screen.getByText('Anda'));
    // Lokasi sekarang selalu dianggap sudah dikenal, lokasi lain belum.
    expect(screen.getByLabelText('Perjalanan ke Desa Hage')).toBeTruthy();
    expect(screen.queryByLabelText('Perjalanan ke Menara Grimoire')).toBeNull();
  });
});
