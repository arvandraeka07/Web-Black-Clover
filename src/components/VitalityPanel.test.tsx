// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { CharacterInput, GameState } from '../types/game';
import { createNewGame } from '../game/reducer';
import { CLINIC_COST } from '../game/vitality';

const dispatch = vi.fn();
const play = vi.fn();
const stateRef: { current: GameState } = { current: undefined as unknown as GameState };

vi.mock('../state/GameContext', () => ({
  useGame: () => ({ state: stateRef.current, dispatch, play }),
}));

import { VitalityPanel } from './VitalityPanel';

const INPUT: CharacterInput = {
  name: 'Arka',
  gender: 'male',
  appearance: { hairColor: '#2b1846', skinColor: '#e8c39e', eyeColor: '#4a2b74', hairStyle: 'short' },
  nature: 'brave',
  origin: 'commoner',
  attribute: 'fire',
};

function life(opts: { hp?: number; maxHp?: number; wounds?: number; yul?: number; phase?: GameState['phase'] } = {}): GameState {
  const base = createNewGame(INPUT, 5, '2026-01-01T00:00:00.000Z');
  const maxHp = opts.maxHp ?? 100;
  return {
    ...base,
    phase: opts.phase ?? 'dashboard',
    character: {
      ...base.character,
      age: 16,
      stats: { ...base.character.stats, maxHp, hp: opts.hp ?? maxHp, yul: opts.yul ?? 0 },
    },
    actions: { ...base.actions, wounds: opts.wounds ?? 0 },
  };
}

beforeEach(() => {
  cleanup();
  dispatch.mockClear();
  play.mockClear();
});

describe('VitalityPanel', () => {
  it('menampilkan HP, plafon, dan jumlah luka', () => {
    stateRef.current = life({ hp: 60, maxHp: 100, wounds: 1 });
    render(<VitalityPanel />);

    const bar = screen.getByRole('progressbar', { name: 'HP' });
    expect(bar.getAttribute('aria-valuenow')).toBe('60');
    expect(bar.getAttribute('aria-valuemax')).toBe('85');
    expect(screen.getByText('60 / 85')).toBeTruthy();
    expect(screen.getByText('Luka 1/3')).toBeTruthy();
  });

  it('klik Berobat mengirim aksi HEAL_CLINIC', () => {
    stateRef.current = life({ hp: 20, wounds: 2, yul: 200 });
    render(<VitalityPanel />);

    fireEvent.click(screen.getByRole('button', { name: new RegExp(`Berobat \\(${CLINIC_COST} Yul\\)`) }));
    expect(dispatch).toHaveBeenCalledWith({ type: 'HEAL_CLINIC' });
    expect(document.querySelector('.pixel-sprite')).toBeTruthy();
  });

  it('menampilkan peringatan pingsan saat HP 0', () => {
    stateRef.current = life({ hp: 0, wounds: 1, yul: 200 });
    render(<VitalityPanel />);
    expect(screen.getByText(/Pingsan — sisa AP tahun ini hangus/)).toBeTruthy();
  });

  it('tombol Berobat terkunci dan menyebut alasan saat Yul kurang', () => {
    stateRef.current = life({ hp: 10, wounds: 1, yul: 5 });
    render(<VitalityPanel />);

    const tombol = screen.getByRole('button', { name: new RegExp(`Berobat \\(${CLINIC_COST} Yul\\)`) }) as HTMLButtonElement;
    expect(tombol.disabled).toBe(true);
    expect(screen.getByText(`Yul kurang ${CLINIC_COST - 5}. Butuh ${CLINIC_COST} Yul.`)).toBeTruthy();
  });

  it('tombol Berobat terkunci saat kondisi sudah pulih sepenuhnya', () => {
    stateRef.current = life({ hp: 100, wounds: 0, yul: 500 });
    render(<VitalityPanel />);

    const tombol = screen.getByRole('button', { name: new RegExp(`Berobat \\(${CLINIC_COST} Yul\\)`) }) as HTMLButtonElement;
    expect(tombol.disabled).toBe(true);
    expect(screen.getByText('Kondisi sudah pulih sepenuhnya.')).toBeTruthy();
  });
});
