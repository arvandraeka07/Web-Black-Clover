// Dunia & timeline paralel (Tahap 4): peristiwa dunia berjangkar kalender yang
// dicatat di Kronik Kerajaan, terpisah dari jurnal pribadi. Semua fungsi murni.

import { WORLD_TIMELINE } from '../data';
import type {
  ChronicleEntry,
  ChronicleKind,
  GameState,
  WorldEventDef,
  WorldState,
} from '../types/game';

/** Lokasi awal dunia (Desa Hage); dipetakan ke peta penuh pada Tahap 6. */
export const INITIAL_LOCATION_ID = 'hage';

/** Batas nilai pengaruh faksi agar tidak membengkak tanpa batas. */
export const FACTION_STANDING_MIN = -100;
export const FACTION_STANDING_MAX = 100;

export function emptyWorldState(): WorldState {
  return {
    locationId: INITIAL_LOCATION_ID,
    chronicle: [],
    flags: {},
    factionStandings: {},
    firedWorldEvents: [],
  };
}

/** Apakah syarat sebuah peristiwa dunia terpenuhi pada state saat ini. */
export function worldEventEligible(def: WorldEventDef, state: GameState): boolean {
  const syarat = def.syarat;
  if (!syarat) return true;
  if (typeof syarat.minAge === 'number' && state.character.age < syarat.minAge) return false;
  if (syarat.flags) {
    for (const [key, expected] of Object.entries(syarat.flags)) {
      if (state.world.flags[key] !== expected) return false;
    }
  }
  return true;
}

function clampStanding(value: number): number {
  return Math.max(FACTION_STANDING_MIN, Math.min(FACTION_STANDING_MAX, value));
}

/**
 * Evaluasi peristiwa dunia untuk tahun/bulan kalender saat ini.
 * Peristiwa yang sudah pernah terjadi tidak diulang; peristiwa yang syaratnya
 * belum terpenuhi dilewati tanpa efek.
 */
export function advanceWorld(state: GameState, timeline: WorldEventDef[] = WORLD_TIMELINE): GameState {
  const { year, month } = state.actions;
  const world = state.world;
  const due = timeline.filter(
    (def) =>
      def.year === year &&
      def.month === month &&
      !world.firedWorldEvents.includes(def.id) &&
      worldEventEligible(def, state),
  );
  if (due.length === 0) return state;

  let chronicle = [...world.chronicle];
  let flags = { ...world.flags };
  let factionStandings = { ...world.factionStandings };
  const firedWorldEvents = [...world.firedWorldEvents];

  for (const def of due) {
    const jenis: ChronicleKind = def.canon ? 'kanon' : 'terjadi';
    const entry: ChronicleEntry = {
      id: `world-${def.id}`,
      tahun: year,
      bulan: month,
      judul: def.judul,
      teks: def.ringkasan,
      jenis,
    };
    chronicle = [...chronicle, entry];
    firedWorldEvents.push(def.id);
    if (def.efek?.flags) flags = { ...flags, ...def.efek.flags };
    if (def.efek?.factionStandings) {
      for (const [faction, delta] of Object.entries(def.efek.factionStandings)) {
        factionStandings[faction] = clampStanding((factionStandings[faction] ?? 0) + delta);
      }
    }
  }

  return {
    ...state,
    world: { ...world, chronicle, flags, factionStandings, firedWorldEvents },
  };
}

export type ChronicleFilter = 'semua' | ChronicleKind;

/** Daftar kronik untuk ditampilkan: terbaru lebih dulu, dengan filter jenis. */
export function chronicleForDisplay(world: WorldState, filter: ChronicleFilter): ChronicleEntry[] {
  const list = filter === 'semua' ? world.chronicle : world.chronicle.filter((e) => e.jenis === filter);
  return [...list].reverse();
}
