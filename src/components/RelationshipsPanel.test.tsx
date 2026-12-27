// @vitest-environment jsdom
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { CharacterInput, GameState } from '../types/game';
import { createNewGame } from '../game/reducer';
import { CANON_CHARACTERS } from '../data';

const dispatch = vi.fn();
const play = vi.fn();
const stateRef: { current: GameState } = { current: undefined as unknown as GameState };

vi.mock('../state/GameContext', () => ({
  useGame: () => ({ state: stateRef.current, dispatch, play }),
}));

import { RelationshipsPanel } from './RelationshipsPanel';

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
    character: { ...base.character, age: 15, squad: 'black-bulls', rank: 'Junior Kelas 5' },
    ...overrides,
  };
}

beforeEach(() => {
  cleanup();
  dispatch.mockClear();
  play.mockClear();
});

describe('RelationshipsPanel', () => {
  it('menampilkan semua karakter kanon, sisa AP, dan jadwal', () => {
    stateRef.current = dashboard();
    render(<RelationshipsPanel onClose={() => {}} inline />);
    expect(screen.getByText('Relationships')).toBeTruthy();
    for (const def of CANON_CHARACTERS) {
      expect(screen.getAllByText(def.name).length).toBeGreaterThan(0);
      expect(screen.getByLabelText(`Temui ${def.name}`)).toBeTruthy();
    }
    expect(screen.getAllByText(/12\/12 AP/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Setiap tahun · Desa Hage/).length).toBeGreaterThan(0);
  });

  it('semua karakter tersedia di Hage; di luar Hage tombol terkunci dengan alasan lokasi', () => {
    stateRef.current = dashboard();
    render(<RelationshipsPanel onClose={() => {}} inline />);
    const asta = screen.getByLabelText('Temui Asta') as HTMLButtonElement;
    expect(asta.disabled).toBe(false);
    const noelle = screen.getByLabelText('Temui Noelle Silva') as HTMLButtonElement;
    expect(noelle.disabled).toBe(false);
    cleanup();

    const base = dashboard();
    stateRef.current = { ...base, world: { ...base.world, locationId: 'ibu-kota' } };
    render(<RelationshipsPanel onClose={() => {}} inline />);
    const noelleAway = screen.getByLabelText('Temui Noelle Silva') as HTMLButtonElement;
    expect(noelleAway.disabled).toBe(true);
    expect(noelleAway.title).toContain('berada di');
  });

  it('AP habis mengunci semua karakter', () => {
    const base = dashboard();
    stateRef.current = { ...base, actions: { ...base.actions, ap: 0 } };
    render(<RelationshipsPanel onClose={() => {}} inline />);
    const asta = screen.getByLabelText('Temui Asta') as HTMLButtonElement;
    expect(asta.disabled).toBe(true);
    expect(asta.title).toContain('AP');
  });

  it('dialog menampilkan sapaan, teks node, dan efek tiap pilihan', () => {
    stateRef.current = dashboard();
    render(<RelationshipsPanel onClose={() => {}} inline />);
    fireEvent.click(screen.getByLabelText('Temui Asta'));
    expect(play).toHaveBeenCalledWith('click');
    expect(screen.getByText(/Asta melompat turun dari batu/)).toBeTruthy();
    expect(screen.getByText(/"Oh, kamu! Pas sekali/)).toBeTruthy();
    expect(screen.getByText('Tantang dia latihan bersama')).toBeTruthy();
    expect(screen.getByText('Affinity +2')).toBeTruthy();
  });

  it('memilih pilihan mengirim CANON_RESPOND, menampilkan balasan, dan bisa Lanjut ke node berikutnya', () => {
    stateRef.current = dashboard();
    render(<RelationshipsPanel onClose={() => {}} inline />);
    fireEvent.click(screen.getByLabelText('Temui Asta'));
    fireEvent.click(screen.getByText('Tantang dia latihan bersama'));

    expect(dispatch).toHaveBeenCalledWith({
      type: 'CANON_RESPOND',
      characterId: 'asta',
      nodeId: 'awal',
      choiceIndex: 0,
    });
    expect(play).toHaveBeenCalledWith('confirm');
    expect(screen.getByText(/"HAHA! Akhirnya ada yang berani/)).toBeTruthy();
    expect(screen.getByText(/Affinity sekarang/)).toBeTruthy();

    fireEvent.click(screen.getByText('Lanjut'));
    expect(screen.getByText(/Di lapangan, Asta mengangkat pedang latihannya/)).toBeTruthy();
    expect(screen.getByText('Latihan fisik sampai keringat bercucuran')).toBeTruthy();
  });

  it('pilihan terakhir tanpa lanjutan menampilkan tombol Selesai', () => {
    stateRef.current = dashboard();
    render(<RelationshipsPanel onClose={() => {}} inline />);
    fireEvent.click(screen.getByLabelText('Temui Asta'));
    fireEvent.click(screen.getByText('Tanya soal grimoire Anti-Sihir'));
    expect(screen.queryByText('Lanjut')).toBeNull();
    expect(screen.getByText('Selesai')).toBeTruthy();
  });

  it('relasi peristiwa lama tetap ditampilkan', () => {
    const base = dashboard();
    stateRef.current = { ...base, relationships: { keluarga: 12, teman: 4 } };
    render(<RelationshipsPanel onClose={() => {}} inline />);
    expect(screen.getByText('Relasi Peristiwa')).toBeTruthy();
    expect(screen.getByText('Keluarga')).toBeTruthy();
    expect(screen.getByText('+12')).toBeTruthy();
  });

  it('tombol tutup memanggil onClose', () => {
    stateRef.current = dashboard();
    const onClose = vi.fn();
    render(<RelationshipsPanel onClose={onClose} inline />);
    fireEvent.click(screen.getByLabelText('Tutup panel, kembali ke Life'));
    expect(onClose).toHaveBeenCalled();
  });
});
