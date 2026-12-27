// @vitest-environment jsdom
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { CharacterInput, GameState } from '../types/game';
import { createNewGame } from '../game/reducer';
import { rankName } from '../game/ranks';

const dispatch = vi.fn();
const play = vi.fn();
const stateRef: { current: GameState } = { current: undefined as unknown as GameState };

vi.mock('../state/GameContext', () => ({
  useGame: () => ({ state: stateRef.current, dispatch, play }),
}));

import { CareerPanel } from './CareerPanel';

const INPUT: CharacterInput = {
  name: 'Arka',
  gender: 'male',
  appearance: { hairColor: '#2b1846', skinColor: '#e8c39e', eyeColor: '#4a2b74', hairStyle: 'short' },
  nature: 'brave',
  origin: 'commoner',
  attribute: 'fire',
};

function dashboard(overrides: Partial<GameState['actions']> = {}, character: Partial<GameState['character']> = {}): GameState {
  const base = createNewGame(INPUT, 5, '2026-01-01T00:00:00.000Z');
  return {
    ...base,
    phase: 'dashboard',
    character: {
      ...base.character,
      age: 16,
      level: 3,
      squad: 'black-bulls',
      rank: rankName(1),
      stats: { ...base.character.stats, intelligence: 16, strength: 14, defense: 12, luck: 10, yul: 200 },
      ...character,
    },
    actions: { ...base.actions, ap: 12, apMax: 12, ...overrides },
  };
}

beforeEach(() => {
  cleanup();
  dispatch.mockClear();
  play.mockClear();
});

describe('CareerPanel', () => {
  it('menampilkan 5 karier dan tombol terkunci untuk syarat yang belum terpenuhi', () => {
    stateRef.current = dashboard({}, { age: 15 });
    render(<CareerPanel onClose={() => {}} inline />);
    expect(screen.getByText('Career')).toBeTruthy();
    expect(screen.getByText('Guru Desa')).toBeTruthy();
    expect(screen.getByText('Perwira Magic Knights')).toBeTruthy();
    expect(screen.getAllByText(/Butuh usia minimal 16 tahun/).length).toBe(5);
    const btn = screen.getAllByTitle(/Butuh usia minimal 16 tahun/)[0] as HTMLButtonElement;
    expect(btn.disabled).toBe(true);
  });

  it('memilih karier mengirim CHOOSE_CAREER', () => {
    stateRef.current = dashboard();
    render(<CareerPanel onClose={() => {}} inline />);
    const btn = screen.getByTitle('Jalani karier Guru Desa') as HTMLButtonElement;
    expect(btn.disabled).toBe(false);
    fireEvent.click(btn);
    expect(dispatch).toHaveBeenCalledWith({ type: 'CHOOSE_CAREER', careerId: 'guru' });
  });

  it('karier aktif menampilkan gaji dan tombol lembur mengirim CAREER_OVERTIME', () => {
    stateRef.current = dashboard({ careerId: 'guru' });
    render(<CareerPanel onClose={() => {}} inline />);
    expect(screen.getAllByText('32 Yul').length).toBeGreaterThan(0);
    fireEvent.click(screen.getByTitle('Ambil lembur Guru Desa (1 AP)'));
    expect(dispatch).toHaveBeenCalledWith({ type: 'CAREER_OVERTIME' });
  });

  it('lembur yang sudah dipakai tahun ini menonaktifkan tombol', () => {
    stateRef.current = dashboard({ careerId: 'guru', careerOvertimeYear: 1 });
    render(<CareerPanel onClose={() => {}} inline />);
    const btn = screen.getByTitle('Lembur sudah dipakai tahun ini.') as HTMLButtonElement;
    expect(btn.disabled).toBe(true);
  });
});
