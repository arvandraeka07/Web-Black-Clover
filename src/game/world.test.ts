import { describe, expect, it } from 'vitest';
import type { CharacterInput, ChronicleEntry, GameState, WorldEventDef } from '../types/game';
import { WORLD_TIMELINE } from '../data';
import { endYear } from './actions';
import { createNewGame } from './reducer';
import { parseSave, serializeState } from './save';
import {
  INITIAL_LOCATION_ID,
  advanceWorld,
  chronicleForDisplay,
  emptyWorldState,
  worldEventEligible,
} from './world';

const INPUT: CharacterInput = {
  name: 'Arka',
  gender: 'male',
  appearance: { hairColor: '#2b1846', skinColor: '#e8c39e', eyeColor: '#4a2b74', hairStyle: 'short' },
  nature: 'brave',
  origin: 'commoner',
  attribute: 'fire',
};

function dashboard(seed = 7): GameState {
  const base = createNewGame(INPUT, seed, '2026-01-01T00:00:00.000Z');
  return {
    ...base,
    phase: 'dashboard',
    character: { ...base.character, age: 15 },
  };
}

function atMonth(state: GameState, year: number, month: number): GameState {
  return { ...state, actions: { ...state.actions, year, month } };
}

describe('data timeline dunia', () => {
  it('id unik, tanggal valid, label sumber sesuai status kanon, dan cukup event di tahun pertama', () => {
    expect(new Set(WORLD_TIMELINE.map((e) => e.id)).size).toBe(WORLD_TIMELINE.length);
    for (const ev of WORLD_TIMELINE) {
      expect(ev.id.length).toBeGreaterThan(0);
      expect(Number.isInteger(ev.year) && ev.year >= 1).toBe(true);
      expect(Number.isInteger(ev.month) && ev.month >= 1 && ev.month <= 12).toBe(true);
      expect(ev.judul.length).toBeGreaterThan(0);
      expect(ev.ringkasan.length).toBeGreaterThan(0);
      expect(ev.sumber).toBe(ev.canon ? '[BC]' : '[USULAN]');
    }
    const firstYear = WORLD_TIMELINE.filter((e) => e.year === 1 && e.month >= 2 && e.month <= 12);
    expect(firstYear.length).toBeGreaterThanOrEqual(2);
  });
});

describe('mesin dunia', () => {
  it('emptyWorldState memberi nilai awal yang stabil', () => {
    expect(emptyWorldState()).toEqual({
      locationId: INITIAL_LOCATION_ID,
      visitedLocations: [INITIAL_LOCATION_ID],
      chronicle: [],
      flags: {},
      factionStandings: {},
      firedWorldEvents: [],
      branchChoices: {},
    });
    expect(INITIAL_LOCATION_ID).toBe('hage');
  });

  it('advanceWorld mencatat event non-kanon, efek flag, dan tidak mengubah state asal', () => {
    const base = atMonth(dashboard(), 1, 3);
    const def = WORLD_TIMELINE.find((e) => e.id === 'festival-panen-hage');
    expect(def).toBeDefined();

    const next = advanceWorld(base);
    expect(next).not.toBe(base);
    expect(base.world.chronicle).toEqual([]);
    expect(base.world.flags).toEqual({});
    expect(next.world.chronicle).toHaveLength(1);
    expect(next.world.chronicle[0]).toMatchObject({
      tahun: 1,
      bulan: 3,
      judul: def!.judul,
      teks: def!.ringkasan,
      jenis: 'terjadi',
    });
    expect(next.world.flags.festivalPanenHage).toBe(true);
    expect(next.world.firedWorldEvents).toContain('festival-panen-hage');

    const again = advanceWorld(next);
    expect(again).toBe(next);
    expect(again.world.chronicle).toHaveLength(1);
  });

  it('advanceWorld tidak melakukan apa pun di bulan tanpa event', () => {
    const base = atMonth(dashboard(), 1, 1);
    expect(advanceWorld(base)).toBe(base);
  });

  it('event kanon tercatat dengan jenis kanon', () => {
    const def = WORLD_TIMELINE.find((e) => e.id === 'misi-pertama-asta-yuno');
    expect(def).toBeDefined();
    expect(def!.canon).toBe(true);
    const next = advanceWorld(atMonth(dashboard(), def!.year, def!.month));
    expect(next.world.chronicle).toHaveLength(1);
    expect(next.world.chronicle[0]).toMatchObject({
      id: `world-${def!.id}`,
      tahun: def!.year,
      bulan: def!.month,
      judul: def!.judul,
      jenis: 'kanon',
    });
  });

  it('worldEventEligible memeriksa minAge dan flags', () => {
    const base = dashboard();
    const def = WORLD_TIMELINE[0]!;
    expect(worldEventEligible({ ...def, syarat: { minAge: base.character.age + 1 } }, base)).toBe(false);
    expect(worldEventEligible({ ...def, syarat: { minAge: base.character.age } }, base)).toBe(true);
    expect(worldEventEligible({ ...def, syarat: { flags: { izinKhusus: true } } }, base)).toBe(false);

    const withFlag: GameState = {
      ...base,
      world: { ...base.world, flags: { izinKhusus: true } },
    };
    expect(worldEventEligible({ ...def, syarat: { flags: { izinKhusus: true } } }, withFlag)).toBe(true);
  });

  it('event dengan syarat yang belum terpenuhi tidak dicatat dan tidak memicu efek', () => {
    const def = WORLD_TIMELINE.find((e) => e.id === 'festival-panen-hage')!;
    const base = atMonth(dashboard(), 1, 3);
    const gated: WorldEventDef = {
      ...def,
      syarat: { flags: { izinFestival: true } },
      efek: { flags: { festivalDiblokir: true } },
    };
    const blocked = advanceWorld(base, [gated]);
    expect(blocked).toBe(base);
    expect(blocked.world.chronicle).toEqual([]);
    expect(blocked.world.flags).toEqual({});

    const allowedState: GameState = {
      ...base,
      world: { ...base.world, flags: { izinFestival: true } },
    };
    const allowed = advanceWorld(allowedState, [gated]);
    expect(allowed.world.chronicle).toHaveLength(1);
    expect(allowed.world.flags.festivalDiblokir).toBe(true);
  });

  it('chronicleForDisplay mengurutkan terbaru lebih dulu dan memfilter jenis', () => {
    const entries: ChronicleEntry[] = [
      { id: 'a', tahun: 1, bulan: 2, judul: 'Kanon', teks: 'x', jenis: 'kanon' },
      { id: 'b', tahun: 1, bulan: 3, judul: 'Terjadi', teks: 'y', jenis: 'terjadi' },
      { id: 'c', tahun: 1, bulan: 4, judul: 'Alternatif', teks: 'z', jenis: 'alternatif' },
    ];
    const world = { ...emptyWorldState(), chronicle: entries };
    expect(chronicleForDisplay(world, 'semua').map((e) => e.id)).toEqual(['c', 'b', 'a']);
    expect(chronicleForDisplay(world, 'kanon').map((e) => e.id)).toEqual(['a']);
    expect(chronicleForDisplay(world, 'terjadi').map((e) => e.id)).toEqual(['b']);
    expect(chronicleForDisplay(world, 'alternatif').map((e) => e.id)).toEqual(['c']);
  });

  it('kronik tidak terduplikasi setelah save/load dan pemanggilan ulang', () => {
    const s = endYear(dashboard());
    // Tahun 1 berakhir: seluruh peristiwa dunia tahun 1 tercatat berurutan dalam sekali giliran.
    expect(s.world.chronicle.filter((e) => e.tahun === 1 && e.jenis !== 'alternatif')).toHaveLength(8);
    const loaded = parseSave(serializeState(s));
    expect(loaded.ok).toBe(true);
    if (!loaded.ok) return;
    expect(endYear(loaded.state).world.chronicle.filter((e) => e.id === 'world-misi-pertama-asta-yuno')).toHaveLength(1);

    const next = endYear(loaded.state);
    expect(next.world.chronicle.filter((e) => e.tahun === 2)).toHaveLength(4);
    expect(next.world.chronicle.find((e) => e.id === 'world-festival-panen-hage')).toMatchObject({
      id: 'world-festival-panen-hage',
      tahun: 1,
      bulan: 3,
      jenis: 'terjadi',
    });
  });

  it('Akhiri Tahun memicu peristiwa dunia tahun yang selesai dan mencatatnya di Kronik', () => {
    let s = dashboard();
    s = endYear(s);
    expect(s.world.chronicle.length).toBeGreaterThanOrEqual(2);
    expect(s.world.chronicle.some((e) => e.judul === 'Misi Pertama Asta dan Yuno')).toBe(true);
    expect(s.world.chronicle.every((e) => e.jenis === 'kanon' || e.jenis === 'terjadi' || e.jenis === 'alternatif')).toBe(true);
    expect(s.world.flags.festivalPanenHage).toBe(true);
    expect(s.world.factionStandings.clover).toBe(1);
  });
});
