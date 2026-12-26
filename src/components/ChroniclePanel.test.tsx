// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import type { CharacterInput, ChronicleEntry, GameState } from '../types/game';
import { createNewGame } from '../game/reducer';

const stateRef: { current: GameState } = { current: undefined as unknown as GameState };

vi.mock('../state/GameContext', () => ({
  useGame: () => ({ state: stateRef.current }),
}));

import { ChroniclePanel } from './ChroniclePanel';

const INPUT: CharacterInput = {
  name: 'Arka',
  gender: 'male',
  appearance: { hairColor: '#2b1846', skinColor: '#e8c39e', eyeColor: '#4a2b74', hairStyle: 'short' },
  nature: 'brave',
  origin: 'commoner',
  attribute: 'fire',
};

const ENTRIES: ChronicleEntry[] = [
  { id: 'k', tahun: 1, bulan: 2, judul: 'Peristiwa Kanon', teks: 'Teks kanon.', jenis: 'kanon' },
  { id: 't', tahun: 1, bulan: 3, judul: 'Peristiwa Terjadi', teks: 'Teks terjadi.', jenis: 'terjadi' },
  {
    id: 'a',
    tahun: 2,
    bulan: 4,
    judul: 'Peristiwa Alternatif',
    teks: 'Teks alternatif.',
    jenis: 'alternatif',
    sebab: 'Pilihan pemain',
  },
];

function game(entries: ChronicleEntry[] = ENTRIES): GameState {
  const base = createNewGame(INPUT, 5, '2026-01-01T00:00:00.000Z');
  return { ...base, phase: 'dashboard', world: { ...base.world, chronicle: entries } };
}

beforeEach(() => {
  cleanup();
  stateRef.current = game();
});

describe('ChroniclePanel', () => {
  it('menampilkan judul, seluruh entri, tanggal, dan jenis kronik', () => {
    render(<ChroniclePanel onClose={() => {}} inline />);
    expect(screen.getByRole('heading', { name: 'Kronik Kerajaan' })).toBeTruthy();

    const list = screen.getByRole('list');
    expect(within(list).getAllByRole('listitem')).toHaveLength(3);
    expect(within(list).getByText('Peristiwa Kanon')).toBeTruthy();
    expect(within(list).getByText('Teks kanon.')).toBeTruthy();
    expect(within(list).getByText('Tahun 1 · Bulan 2')).toBeTruthy();
    expect(within(list).getByText('Kanon')).toBeTruthy();
    expect(within(list).getByText('Terjadi')).toBeTruthy();
    expect(within(list).getByText('Alternatif')).toBeTruthy();
  });

  it('mengurutkan entri terbaru lebih dulu', () => {
    render(<ChroniclePanel onClose={() => {}} inline />);
    const items = within(screen.getByRole('list')).getAllByRole('listitem');
    expect(items[0]!.textContent).toContain('Peristiwa Alternatif');
    expect(items[2]!.textContent).toContain('Peristiwa Kanon');
  });

  it('filter jenis menyaring daftar dan memperbarui aria-pressed', () => {
    render(<ChroniclePanel onClose={() => {}} inline />);

    fireEvent.click(screen.getByRole('button', { name: 'Kanon' }));
    expect(screen.getByRole('button', { name: 'Kanon' }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('button', { name: 'Semua' }).getAttribute('aria-pressed')).toBe('false');
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    expect(screen.getByText('Peristiwa Kanon')).toBeTruthy();
    expect(screen.queryByText('Peristiwa Terjadi')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Terjadi' }));
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    expect(screen.getByText('Peristiwa Terjadi')).toBeTruthy();
    expect(screen.queryByText('Peristiwa Kanon')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Alternatif' }));
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    expect(screen.getByText('Peristiwa Alternatif')).toBeTruthy();
    expect(screen.getByText('Sebab: Pilihan pemain')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Semua' }));
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
  });

  it('menampilkan pesan kosong bila kronik belum punya catatan', () => {
    stateRef.current = game([]);
    render(<ChroniclePanel onClose={() => {}} inline />);
    expect(screen.getByText(/Belum ada catatan dunia/)).toBeTruthy();
    expect(screen.queryByRole('list')).toBeNull();
  });

  it('tombol tutup memanggil onClose', () => {
    const onClose = vi.fn();
    render(<ChroniclePanel onClose={onClose} inline />);
    fireEvent.click(screen.getByLabelText('Tutup panel, kembali ke Life'));
    expect(onClose).toHaveBeenCalled();
  });
});
