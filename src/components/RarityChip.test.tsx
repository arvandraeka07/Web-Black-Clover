// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import type { Rarity } from '../types/game';
import { RARITY_LABELS } from '../data';
import { RarityChip, rarityTone } from './RarityChip';

describe('RarityChip', () => {
  it('menampilkan label tiap tingkat kelangkaan', () => {
    for (const rarity of Object.keys(RARITY_LABELS) as Rarity[]) {
      cleanup();
      render(<RarityChip rarity={rarity} />);
      expect(screen.getByText(RARITY_LABELS[rarity])).toBeTruthy();
    }
  });

  it('memberi kelas warna berbeda untuk tiap tingkat', () => {
    const tones = (Object.keys(RARITY_LABELS) as Rarity[]).map((r) => rarityTone(r));
    expect(new Set(tones).size).toBe(tones.length);
  });

  it('meneruskan kelas tambahan untuk penempatan kecil', () => {
    render(<RarityChip rarity="epik" className="!px-1.5 !text-[9px]" />);
    const chip = screen.getByText(RARITY_LABELS.epik);
    expect(chip.className).toContain('!px-1.5');
    expect(chip.className).toContain('!text-[9px]');
  });
});
