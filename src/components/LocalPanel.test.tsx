// @vitest-environment jsdom
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { CharacterInput, GameState } from '../types/game';
import { createNewGame } from '../game/reducer';

const dispatch = vi.fn();
const play = vi.fn();
const stateRef: { current: GameState } = { current: undefined as unknown as GameState };

vi.mock('../state/GameContext', () => ({
  useGame: () => ({ state: stateRef.current, dispatch, play, settings: { deathRisk: 'permadeath' } }),
}));

import { LocalPanel } from './LocalPanel';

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
    world: {
      ...base.world,
      locationId: 'markas-black-bulls',
      visitedLocations: ['hage', 'markas-black-bulls'],
    },
    ...overrides,
  };
}

beforeEach(() => {
  cleanup();
  dispatch.mockClear();
  play.mockClear();
});

describe('LocalPanel', () => {
  it('menampilkan tempat sekarang beserta kerajaan dan deskripsinya', () => {
    stateRef.current = dashboard();
    render(<LocalPanel onClose={() => {}} inline />);
    expect(screen.getByText('Local')).toBeTruthy();
    expect(screen.getAllByText('Markas Black Bulls').length).toBeGreaterThan(0);
    expect(screen.getByText(/Kerajaan Clover · Common Realm/)).toBeTruthy();
    expect(screen.getByText(/Bangunan condong yang selalu berisik/)).toBeTruthy();
    expect(screen.getByText(/12\/12 AP/)).toBeTruthy();
  });

  it('menampilkan misi lokal tempat ini dengan biaya AP', () => {
    stateRef.current = dashboard();
    render(<LocalPanel onClose={() => {}} inline />);
    expect(screen.getByText('Misi di Tempat Ini')).toBeTruthy();
    expect(screen.getAllByText(/Jalankan/).length).toBeGreaterThan(0);
  });

  it('perjalanan cepat memuat tempat lain yang sudah dikunjungi dan mengirim TRAVEL', () => {
    stateRef.current = dashboard();
    render(<LocalPanel onClose={() => {}} inline />);
    const btn = screen.getByTitle(/Perjalanan ke Desa Hage/);
    fireEvent.click(btn);
    expect(dispatch).toHaveBeenCalledWith({ type: 'TRAVEL', locationId: 'hage' });
  });

  it('misi mematikan baru muncul di lokasi terkait dengan copy netral', () => {
    const base = dashboard();
    stateRef.current = { ...base, world: { ...base.world, locationId: 'reruntuhan-kuno' } };
    render(<LocalPanel onClose={() => {}} inline />);
    expect(screen.getAllByText('Tenangkan Arwah Kabut').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Bangunkan Golem Batu').length).toBeGreaterThan(0);
    expect(screen.queryByText(/melawan iblis/)).toBeNull();
    expect(screen.getAllByText(/pertarungan mematikan/).length).toBeGreaterThan(0);
  });

  it('tombol Buka Peta Dunia memanggil onNavigate dengan kingdom', () => {
    stateRef.current = dashboard();
    const onNavigate = vi.fn();
    render(<LocalPanel onClose={() => {}} inline onNavigate={onNavigate} />);
    fireEvent.click(screen.getByText('Buka Peta Dunia'));
    expect(onNavigate).toHaveBeenCalledWith('kingdom');
  });
});
