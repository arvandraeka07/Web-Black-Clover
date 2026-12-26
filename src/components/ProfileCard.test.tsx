// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import type { CharacterInput, GameState } from '../types/game';
import { RARITY_LABELS, getLineage } from '../data';
import { createNewGame } from '../game/reducer';
import { ProfileCard } from './ProfileCard';

const INPUT: CharacterInput = {
  name: 'Aria',
  gender: 'female',
  appearance: { hairColor: '#2b1846', skinColor: '#e8c39e', eyeColor: '#4a2b74', hairStyle: 'long' },
  nature: 'brave',
  origin: 'commoner',
  attribute: 'fire',
};

function withLineage(id: string, patch: Partial<GameState['character']['lineage']> = {}): GameState {
  const base = createNewGame(INPUT, 5, '2026-01-01T00:00:00.000Z');
  return {
    ...base,
    phase: 'dashboard',
    character: {
      ...base.character,
      age: 16,
      lineage: { id, hidden: false, revealed: true, ...patch },
    },
  };
}

function renderCard(state: GameState) {
  return render(
    <ProfileCard
      state={state}
      onOpenSave={vi.fn()}
      onOpenJournal={vi.fn()}
      onOpenSettings={vi.fn()}
      onExitHome={vi.fn()}
    />,
  );
}

describe('ProfileCard — potret pixel-art', () => {
  it('menampilkan potret karakter pixel-art sesuai sprite pemain dengan alt nama', () => {
    cleanup();
    renderCard(withLineage('silva'));
    const img = screen.getByAltText('Potret Aria') as HTMLImageElement;
    expect(img.getAttribute('src')).toBe('/pixel-assets/characters/ratih/portrait.png');
    cleanup();
  });
});

describe('ProfileCard — garis keturunan', () => {
  it('menampilkan nama dan lencana kelangkaan garis keturunan', () => {
    const def = getLineage('silva')!;
    renderCard(withLineage('silva'));
    expect(screen.getByText(def.name)).toBeTruthy();
    expect(screen.getByText(RARITY_LABELS[def.rarity])).toBeTruthy();
  });

  it('menampilkan lencana yang benar untuk keluarga legendaris', () => {
    const def = getLineage('novachrono')!;
    renderCard(withLineage('novachrono'));
    expect(screen.getByText(RARITY_LABELS.legendaris)).toBeTruthy();
    expect(screen.getByText(def.name)).toBeTruthy();
  });

  it('keluarga baru ikut tampil dengan kelangkaannya', () => {
    const def = getLineage('tabir-fajar')!;
    renderCard(withLineage('tabir-fajar'));
    expect(screen.getByText(def.name)).toBeTruthy();
    expect(screen.getByText(RARITY_LABELS.mitos)).toBeTruthy();
  });

  it('garis keturunan tersembunyi menyembunyikan nama dan lencana', () => {
    cleanup();
    renderCard(withLineage('elf', { hidden: true, revealed: false }));
    expect(screen.getByText('???')).toBeTruthy();
    expect(screen.queryByText(RARITY_LABELS.mitos)).toBeNull();
  });

  it('garis keturunan tersembunyi yang sudah terungkap menampilkan nama dan lencana', () => {
    cleanup();
    const def = getLineage('elf')!;
    renderCard(withLineage('elf', { hidden: true, revealed: true }));
    expect(screen.getByText(def.name)).toBeTruthy();
    expect(screen.getByText(RARITY_LABELS.mitos)).toBeTruthy();
  });

  it('id garis keturunan tak dikenal tidak memunculkan lencana', () => {
    cleanup();
    renderCard(withLineage('tidak-ada'));
    expect(screen.getByText('Tidak diketahui')).toBeTruthy();
    for (const label of Object.values(RARITY_LABELS)) {
      expect(screen.queryByText(label)).toBeNull();
    }
  });
});
