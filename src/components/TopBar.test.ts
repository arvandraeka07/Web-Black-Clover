// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { getLocation } from '../data';
import { createNewGame } from '../game/reducer';
import type { CharacterInput, GameState } from '../types/game';
import { currentLocation } from './TopBar';

const INPUT: CharacterInput = {
  name: 'Arka',
  gender: 'male',
  appearance: { hairColor: '#2b1846', skinColor: '#e8c39e', eyeColor: '#4a2b74', hairStyle: 'short' },
  nature: 'brave',
  origin: 'commoner',
  attribute: 'fire',
};

const base: GameState = createNewGame(INPUT, 5, '2026-01-01T00:00:00.000Z');

describe('TopBar lokasi saat pertarungan', () => {
  it('misi mematikan memakai nama lokasi dunia', () => {
    const state: GameState = {
      ...base,
      phase: 'battle',
      world: { ...base.world, locationId: 'hutan-penyihir' },
      battle: { context: 'lethal-encounter' } as unknown as NonNullable<GameState['battle']>,
    };
    expect(currentLocation(state)).toBe(getLocation('hutan-penyihir')!.name);
  });

  it('duel ujian tetap di Arena Ujian', () => {
    const state: GameState = {
      ...base,
      phase: 'battle',
      world: { ...base.world, locationId: 'hutan-penyihir' },
      battle: { context: 'exam-duel' } as unknown as NonNullable<GameState['battle']>,
    };
    expect(currentLocation(state)).toBe('Arena Ujian');
  });
});
