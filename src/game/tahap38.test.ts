import { describe, expect, it } from 'vitest';
import { WORLD_BRANCH_EVENTS, getWorldBranchEvent } from '../data';
import { createNewGame } from './reducer';
import { SAVE_VERSION, parseSave, serializeState } from './save';
import {
  advanceWorldBranches,
  alternativeBranchStats,
  resolveWorldBranchEvent,
  takenAlternativePaths,
} from './worldEvents';
import type { CharacterInput, GameState } from '../types/game';

const INPUT: CharacterInput = {
  name: 'Arka',
  gender: 'male',
  appearance: { hairColor: '#2b1846', skinColor: '#e8c39e', eyeColor: '#4a2b74', hairStyle: 'short' },
  nature: 'brave',
  origin: 'commoner',
  attribute: 'fire',
};

function dashboard(seed = 11): GameState {
  const base = createNewGame(INPUT, seed, '2026-01-01T00:00:00.000Z');
  return { ...base, phase: 'dashboard', character: { ...base.character, age: 16 } };
}

describe('Tahap 38 — Kronik alternatif lanjutan (v32)', () => {
  it('katalog peristiwa bercabang punya babak lanjutan berantai yang merujuk flag valid', () => {
    expect(WORLD_BRANCH_EVENTS.length).toBeGreaterThanOrEqual(8);
    const ids = new Set(WORLD_BRANCH_EVENTS.map((e) => e.id));
    const producedFlags = new Set<string>();
    for (const ev of WORLD_BRANCH_EVENTS) {
      expect(ev.pilihan.length).toBeGreaterThanOrEqual(2);
      for (const p of ev.pilihan) {
        for (const flag of Object.keys(p.efek.flags ?? {})) producedFlags.add(flag);
      }
    }
    // Babak lanjutan: pemicuFlag dihasilkan oleh pilihan peristiwa lain.
    const chains = WORLD_BRANCH_EVENTS.filter((e) => typeof e.pemicuFlag === 'string');
    expect(chains.length).toBeGreaterThanOrEqual(4);
    // Flag festival lama berasal dari peristiwa dunia biasa, bukan dari pilihan cabang.
    const legacyFlags = new Set(['festivalPanenHage']);
    for (const ev of chains) {
      expect(ids.has(ev.id)).toBe(true);
      if (!legacyFlags.has(ev.pemicuFlag!)) expect(producedFlags.has(ev.pemicuFlag!)).toBe(true);
    }
    for (const ev of WORLD_BRANCH_EVENTS) {
      for (const flag of Object.keys(ev.syarat?.flags ?? {})) {
        if (!legacyFlags.has(flag)) expect(producedFlags.has(flag)).toBe(true);
      }
    }
  });

  it('pilihan membuka babak lanjutan: Hutan Penyihir → Balas Budi → Jalur Latihan', () => {
    let state = dashboard();
    state = { ...state, world: { ...state.world, flags: { ...state.world.flags, hutanAlternatif: true } } };
    const first = advanceWorldBranches(state, undefined, 'tahun');
    expect(first.actions.pendingWorldEventId).toBe('balas-budi-hutan');
    const resolved = resolveWorldBranchEvent(first, 0);
    expect(resolved.world.flags.hutanLatihan).toBe(true);
    expect(resolved.world.branchChoices['balas-budi-hutan']).toBe(0);
    expect(resolved.actions.pendingWorldEventId).toBeNull();

    const next = advanceWorldBranches(resolved, undefined, 'tahun');
    expect(next.actions.pendingWorldEventId).toBe('jalur-hutan-latihan');
    const final = resolveWorldBranchEvent(next, 0);
    expect(final.world.flags.hutanMisiResmi).toBe(true);
    expect(final.flags['akses_latihan-asta']).toBe(true);

    const paths = takenAlternativePaths(final);
    expect(paths.map((p) => p.id)).toEqual(['balas-budi-hutan', 'jalur-hutan-latihan']);
    expect(paths[0]!.pilihan).toContain('Anti-Sihir');
    const stats = alternativeBranchStats(final);
    expect(stats.taken).toBe(2);
    expect(stats.total).toBe(WORLD_BRANCH_EVENTS.length);
    expect(stats.remaining).toBe(WORLD_BRANCH_EVENTS.length - 2);
  });

  it('cabang berbeda mencatat pilihan berbeda di branchChoices', () => {
    let state = dashboard();
    state = { ...state, world: { ...state.world, flags: { ...state.world.flags, hutanAlternatif: true } } };
    const pending = advanceWorldBranches(state, undefined, 'tahun');
    const other = resolveWorldBranchEvent(pending, 1);
    expect(other.world.flags.hutanRamuan).toBe(true);
    expect(other.world.branchChoices['balas-budi-hutan']).toBe(1);
    expect(takenAlternativePaths(other)[0]!.teks).toContain('Ramuan');
  });

  it('peristiwa kalender lanjutan jatuh tempo saat tahunnya tiba dan punya fallback', () => {
    const ev = getWorldBranchEvent('pemilihan-kepala-kerajaan')!;
    expect(ev.year).toBe(4);
    const base = { ...dashboard(), actions: { ...createNewGame(INPUT, 11, 'x').actions, year: 4, month: 1, ap: 12 } };
    // Syarat tidak terpenuhi → fallback tercatat, pemain tidak mendapat pilihan.
    const fallback = advanceWorldBranches(base, undefined, 'tahun');
    expect(fallback.actions.pendingWorldEventId ?? null).toBeNull();
    expect(fallback.world.firedWorldEvents).toContain('pemilihan-kepala-kerajaan');
    expect(fallback.world.chronicle.some((e) => e.id === 'world-fallback-pemilihan-kepala-kerajaan')).toBe(true);
  });

  it('save v32: branchChoices tervalidasi, round-trip, dan migrasi v31 → v32', () => {
    expect(SAVE_VERSION).toBe(34);
    let state = dashboard();
    state = { ...state, world: { ...state.world, flags: { ...state.world.flags, hutanAlternatif: true } } };
    const pending = advanceWorldBranches(state, undefined, 'tahun');
    const resolved = resolveWorldBranchEvent(pending, 0);
    const parsed = parseSave(serializeState(resolved));
    expect(parsed.ok).toBe(true);
    if (parsed.ok) expect(parsed.state.world.branchChoices['balas-budi-hutan']).toBe(0);

    const bad = { ...resolved, world: { ...resolved.world, branchChoices: { x: -1 } } };
    expect(parseSave(serializeState(bad as unknown as GameState)).ok).toBe(false);
    const badType = { ...resolved, world: { ...resolved.world, branchChoices: { x: 'a' } } };
    expect(parseSave(serializeState(badType as unknown as GameState)).ok).toBe(false);

    const base = dashboard();
    const { branchChoices: _bc, ...worldWithout } = base.world;
    const v31 = { ...base, version: 31, world: worldWithout };
    const migrated = parseSave({ version: 31, savedAt: 'x', state: v31 });
    expect(migrated.ok).toBe(true);
    if (migrated.ok) {
      expect(migrated.migratedFrom).toBe(31);
      expect(migrated.state.world.branchChoices).toEqual({});
      expect(migrated.state.version).toBe(SAVE_VERSION);
      expect(migrated.state.journal[migrated.state.journal.length - 3]!.judul).toBe('Kronik Alternatif Lanjutan');
      expect(migrated.state.journal[migrated.state.journal.length - 3]!.yang).toBe('Dunia');
      expect(migrated.state.journal[migrated.state.journal.length - 2]!.judul).toBe('Grimoire Khusus Tersedia');
      expect(migrated.state.journal[migrated.state.journal.length - 1]!.judul).toBe('Usaha & Pasar Lanjutan Tersedia');
    }
  });
});
