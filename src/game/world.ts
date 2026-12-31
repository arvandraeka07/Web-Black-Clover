// Dunia & timeline paralel (Tahap 4): peristiwa dunia berjangkar kalender yang
// dicatat di Kronik Kerajaan, terpisah dari jurnal pribadi. Semua fungsi murni.

import { WORLD_TIMELINE, getLocation } from '../data';
import type {
  ChronicleEntry,
  ChronicleKind,
  EventRequirement,
  GameState,
  WorldEventDef,
  WorldState,
} from '../types/game';
import { rankIndex } from './ranks';

/** Lokasi awal dunia (Desa Hage); dipetakan ke peta penuh pada Tahap 6. */
export const INITIAL_LOCATION_ID = 'hage';

/** Batas nilai pengaruh faksi agar tidak membengkak tanpa batas. */
export const FACTION_STANDING_MIN = -100;
export const FACTION_STANDING_MAX = 100;

/** Flag dunia untuk perubahan harga Toko Clover (persen; negatif = diskon), v12. */
export const HARGA_TOKO_FLAG = 'hargaToko';
export const HARGA_TOKO_MIN = -80;
export const HARGA_TOKO_MAX = 200;

export function emptyWorldState(): WorldState {
  return {
    locationId: INITIAL_LOCATION_ID,
    visitedLocations: [INITIAL_LOCATION_ID],
    chronicle: [],
    flags: {},
    factionStandings: {},
    firedWorldEvents: [],
    branchChoices: {},
  };
}

/**
 * Kerajaan tempat pemain berada sekarang (id kerajaan atau null).
 * Dipakai syarat lokasi gaya "asal": tinggal di kerajaan ini sudah cukup.
 */
export function currentKingdomId(state: GameState): string | null {
  return getLocation(state.world.locationId)?.kingdom ?? null;
}

/**
 * Apakah syarat konten (tahap 8.3) terpenuhi. Satu pengecek untuk event,
 * misi, dan aktivitas supaya aturannya tidak bercabang.
 *
 * - `lokasi`: pemain harus benar-benar berada di salah satu titik itu (peta punya
 *   arti; untuk jangkauan kerajaan, daftarkan semua lokasi kerajaan itu).
 * - `keluarga`: id garis keturunan karakter (`none` = Darah Biasa).
 * - `minPangkat`/`maxPangkat`/`perluPasukan`: tangga pangkat Magic Knights.
 */
export function contentRequirementMet(req: EventRequirement | undefined, state: GameState): boolean {
  if (!req) return true;
  const c = state.character;
  if (req.keluarga && !req.keluarga.includes(c.lineage.id)) return false;
  if (req.lokasi && req.lokasi.length > 0 && !req.lokasi.includes(state.world.locationId)) return false;
  if (typeof req.minPangkat === 'number' && rankIndex(c.rank) < req.minPangkat) return false;
  if (typeof req.maxPangkat === 'number' && rankIndex(c.rank) > req.maxPangkat) return false;
  if (req.perluPasukan && !c.squad) return false;
  if (req.squad && req.squad.length > 0 && (!c.squad || !req.squad.includes(c.squad))) return false;
  if (typeof req.minAge === 'number' && c.age < req.minAge) return false;
  if (typeof req.maxAge === 'number' && c.age > req.maxAge) return false;
  if (typeof req.minLevel === 'number' && c.level < req.minLevel) return false;
  if (req.flag && !state.flags[req.flag]) return false;
  if (req.notFlag && state.flags[req.notFlag]) return false;
  if (req.minStat) {
    for (const [key, value] of Object.entries(req.minStat) as [keyof typeof c.stats, number | undefined][]) {
      if (typeof value === 'number' && c.stats[key] < value) return false;
    }
  }
  return true;
}

/** Apakah pemain berada di salah satu lokasi yang diizinkan (kosong = di mana saja). */
export function locationAllowed(lokasi: string[] | undefined, state: GameState): boolean {
  if (!lokasi || lokasi.length === 0) return true;
  return lokasi.includes(state.world.locationId);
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

/** Jaga nilai pengaruh faksi tetap di dalam batas -100..100. */
export function clampStanding(value: number): number {
  return Math.max(FACTION_STANDING_MIN, Math.min(FACTION_STANDING_MAX, value));
}

/** Terapkan daftar peristiwa dunia yang jatuh tempo (urut) ke state, tanpa menduplikasi kronik. */
function applyWorldEvents(state: GameState, due: WorldEventDef[], year: number): GameState {
  if (due.length === 0) return state;
  const world = state.world;
  let chronicle = [...world.chronicle];
  let flags = { ...world.flags };
  let factionStandings = { ...world.factionStandings };
  const firedWorldEvents = [...world.firedWorldEvents];

  for (const def of due) {
    if (firedWorldEvents.includes(def.id)) continue;
    const jenis: ChronicleKind = def.canon ? 'kanon' : 'terjadi';
    const entry: ChronicleEntry = {
      id: `world-${def.id}`,
      tahun: year,
      bulan: def.month,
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
  const sorted = [...due].sort((a, b) => a.month - b.month);
  return applyWorldEvents(state, sorted, year);
}

/**
 * Kalender tahunan (Tahap 9): seluruh peristiwa dunia bertanggal pada `year` yang
 * belum terjadi dicatat berurutan menurut bulannya (waktu dalam satu tahun berjalan
 * bersama sebagai satu giliran). Efek flag/pengaruh faksi ikut terakumulasi.
 */
export function advanceWorldYear(
  state: GameState,
  year: number,
  timeline: WorldEventDef[] = WORLD_TIMELINE,
): GameState {
  let current = state;
  const due = timeline
    .filter(
      (def) =>
        def.year === year &&
        !current.world.firedWorldEvents.includes(def.id) &&
        worldEventEligible(def, current),
    )
    .sort((a, b) => a.month - b.month);
  for (const def of due) {
    current = applyWorldEvents(current, [def], year);
  }
  return current;
}

export type ChronicleFilter = 'semua' | ChronicleKind;

/** Daftar kronik untuk ditampilkan: terbaru lebih dulu, dengan filter jenis. */
export function chronicleForDisplay(world: WorldState, filter: ChronicleFilter): ChronicleEntry[] {
  const list = filter === 'semua' ? world.chronicle : world.chronicle.filter((e) => e.jenis === filter);
  return [...list].reverse();
}
