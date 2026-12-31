// Peristiwa dunia bercabang / alternate timeline (Tahap 7, save v12): pilihan
// pemain mengubah flag dunia, pengaruh faksi, relasi kanon, akses lokasi, dan
// harga toko; semuanya tercatat di Kronik alternatif dengan sebab yang terlacak.
// Deterministik penuh — tanpa Math.random(). Semua fungsi murni.

import { WORLD_BRANCH_EVENTS, getCanonCharacter, getKingdom, getWorldBranchEvent } from '../data';
import type {
  GameState,
  JournalEntry,
  WorldBranchChoice,
  WorldBranchEventDef,
  WorldBranchEventCondition,
  WorldEventChoiceEffects,
} from '../types/game';
import {
  CANON_AFFINITY_MAX,
  CANON_AFFINITY_MIN,
  canonAksesLabel,
  canonRelationOf,
} from './canon';
import { HARGA_TOKO_FLAG, HARGA_TOKO_MAX, HARGA_TOKO_MIN, clampStanding } from './world';

function clampAffinity(value: number): number {
  return Math.max(CANON_AFFINITY_MIN, Math.min(CANON_AFFINITY_MAX, Math.round(value)));
}

function appendJournal(state: GameState, entry: { yang: string; judul: string; teks: string }): GameState {
  const id = `j${state.journalCounter + 1}`;
  const full: JournalEntry = { ...entry, id, usia: state.character.age };
  return { ...state, journal: [...state.journal, full], journalCounter: state.journalCounter + 1 };
}

/** Mode penjadwalan peristiwa: `bulan` (kalender bulanan lama) atau `tahun` (kalender tahunan Tahap 9). */
export type WorldBranchSchedule = 'bulan' | 'tahun';

/**
 * Apakah peristiwa jatuh tempo sekarang (kalender atau flag pemicu).
 * Mode `bulan`: tanggal tahun+bulan harus cocok. Mode `tahun`: tahun peristiwa sudah tiba
 * (termasuk yang terlewat) — bulan tidak lagi menentukan karena satu giliran = satu tahun.
 */
export function worldBranchDue(
  def: WorldBranchEventDef,
  state: GameState,
  mode: WorldBranchSchedule = 'bulan',
): boolean {
  const { year, month } = state.actions;
  const byCalendar =
    mode === 'tahun'
      ? typeof def.year === 'number' && def.year <= year
      : typeof def.year === 'number' && typeof def.month === 'number' && def.year === year && def.month === month;
  const byTrigger = typeof def.pemicuFlag === 'string' && Boolean(state.world.flags[def.pemicuFlag]);
  return byCalendar || byTrigger;
}

/** Apakah syarat utama sebuah peristiwa dunia bercabang terpenuhi. */
export function worldBranchEventEligible(def: WorldBranchEventDef, state: GameState): boolean {
  const syarat: WorldBranchEventCondition | undefined = def.syarat;
  if (!syarat) return true;
  if (syarat.locationId && state.world.locationId !== syarat.locationId) return false;
  if (syarat.flags) {
    for (const [key, expected] of Object.entries(syarat.flags)) {
      if (state.world.flags[key] !== expected) return false;
    }
  }
  if (syarat.factionStandings) {
    for (const [faction, min] of Object.entries(syarat.factionStandings)) {
      if ((state.world.factionStandings[faction] ?? 0) < min) return false;
    }
  }
  if (syarat.canonRelations) {
    for (const req of syarat.canonRelations) {
      const rel = canonRelationOf(state, req.id);
      if (typeof req.minAffinity === 'number' && rel.affinity < req.minAffinity) return false;
      if (typeof req.minTrust === 'number' && rel.trust < req.minTrust) return false;
      if (typeof req.alive === 'boolean' && rel.alive !== req.alive) return false;
    }
  }
  return true;
}

/** Peristiwa bercabang yang jatuh tempo dan belum pernah tercatat, atau null. */
export function dueWorldBranchEvent(
  state: GameState,
  events: WorldBranchEventDef[] = WORLD_BRANCH_EVENTS,
  mode: WorldBranchSchedule = 'bulan',
): WorldBranchEventDef | null {
  return (
    events.find((def) => !state.world.firedWorldEvents.includes(def.id) && worldBranchDue(def, state, mode)) ?? null
  );
}

/** Catat fallback (syarat utama tidak terpenuhi) ke Kronik & jurnal, sekaligus menandai peristiwa selesai. */
export function applyWorldBranchFallback(state: GameState, def: WorldBranchEventDef): GameState {
  if (state.world.firedWorldEvents.includes(def.id)) return state;
  const chronicleId = `world-fallback-${def.id}`;
  const chronicle = state.world.chronicle.some((e) => e.id === chronicleId)
    ? state.world.chronicle
    : [
        ...state.world.chronicle,
        {
          id: chronicleId,
          tahun: state.actions.year,
          bulan: state.actions.month,
          judul: def.fallback.judul,
          teks: def.fallback.teks,
          jenis: 'terjadi' as const,
          sebab: `${def.id}: syarat tidak terpenuhi`,
        },
      ];
  const next: GameState = {
    ...state,
    world: {
      ...state.world,
      chronicle,
      firedWorldEvents: [...state.world.firedWorldEvents, def.id],
    },
  };
  return appendJournal(next, { yang: 'Dunia', judul: def.fallback.judul, teks: def.fallback.teks });
}

/**
 * Dipanggil `endYear` setelah `advanceWorldYear` (mode `tahun`) atau `endMonth` lama (mode `bulan`):
 * peristiwa bercabang yang jatuh tempo menjadi pilihan pemain (`pendingWorldEventId`) bila
 * syaratnya terpenuhi, atau menjalankan `fallback` secara otomatis bila syarat tidak terpenuhi.
 */
export function advanceWorldBranches(
  state: GameState,
  events: WorldBranchEventDef[] = WORLD_BRANCH_EVENTS,
  mode: WorldBranchSchedule = 'bulan',
): GameState {
  if (state.actions.pendingWorldEventId) return state;
  let next = state;
  for (const def of events) {
    if (next.world.firedWorldEvents.includes(def.id)) continue;
    if (!worldBranchDue(def, next, mode)) continue;
    if (worldBranchEventEligible(def, next)) {
      return { ...next, actions: { ...next.actions, pendingWorldEventId: def.id } };
    }
    next = applyWorldBranchFallback(next, def);
  }
  return next;
}

/** Alasan peristiwa dunia bercabang belum bisa dijawab, atau null bila boleh. */
export function worldBranchLockReason(state: GameState): string | null {
  if (state.phase !== 'dashboard') return 'Peristiwa dunia hanya terjadi di fase kehidupan.';
  if (!state.actions.pendingWorldEventId) return 'Tidak ada peristiwa dunia yang menunggu.';
  if (!getWorldBranchEvent(state.actions.pendingWorldEventId)) return 'Peristiwa dunia tidak dikenal.';
  return null;
}

/**
 * Terapkan efek pilihan peristiwa dunia bercabang (fungsi inti murni).
 * `def` & `choiceIndex` berasal dari state tertunda; tidak memeriksa lock.
 */
export function applyWorldChoiceEffects(
  state: GameState,
  def: WorldBranchEventDef,
  choiceIndex: number,
): GameState {
  const choice = def.pilihan[choiceIndex];
  if (!choice) return state;
  const fx: WorldEventChoiceEffects = choice.efek;
  const { year, month } = state.actions;
  const world = state.world;

  // Flag dunia + pengaruh faksi (delta, dijepit).
  let worldFlags = { ...world.flags };
  if (fx.flags) worldFlags = { ...worldFlags, ...fx.flags };
  if (typeof fx.harga === 'number' && Number.isFinite(fx.harga)) {
    worldFlags[HARGA_TOKO_FLAG] = Math.max(HARGA_TOKO_MIN, Math.min(HARGA_TOKO_MAX, Math.round(fx.harga)));
  }
  let factionStandings = { ...world.factionStandings };
  if (fx.factionStandings) {
    for (const [faction, delta] of Object.entries(fx.factionStandings)) {
      factionStandings[faction] = clampStanding((factionStandings[faction] ?? 0) + delta);
    }
  }

  // Flag pemain: akses lokasi/misi (`akses_<id>`) dan flag tambahan.
  let playerFlags = state.flags;
  if ((fx.akses && fx.akses.length > 0) || (fx.playerFlags && fx.playerFlags.length > 0)) {
    const nextFlags = { ...playerFlags };
    for (const a of fx.akses ?? []) nextFlags[`akses_${a}`] = true;
    for (const f of fx.playerFlags ?? []) nextFlags[f] = true;
    playerFlags = nextFlags;
  }

  // Relasi karakter kanon: affinity/trust delta + status hidup.
  const canonRelations = { ...(state.canonRelations ?? {}) };
  if (fx.canonRelations) {
    for (const relFx of fx.canonRelations) {
      const prev = canonRelationOf(state, relFx.id);
      const touchedStats = typeof relFx.affinity === 'number' || typeof relFx.trust === 'number';
      canonRelations[relFx.id] = {
        ...prev,
        affinity: clampAffinity(prev.affinity + (relFx.affinity ?? 0)),
        trust: clampAffinity(prev.trust + (relFx.trust ?? 0)),
        alive: relFx.alive ?? prev.alive,
        met: prev.met || touchedStats,
      };
    }
  }

  // Kronik alternatif dengan sebab eksplisit; id deterministik & anti-duplikat.
  const hasil = def.hasilPerPilihan?.[choiceIndex];
  const chronicleId = `world-branch-${def.id}-${choiceIndex}`;
  const chronicle = world.chronicle.some((e) => e.id === chronicleId)
    ? world.chronicle
    : [
        ...world.chronicle,
        {
          id: chronicleId,
          tahun: year,
          bulan: month,
          judul: fx.kronik?.judul ?? hasil?.judul ?? def.judul,
          teks: fx.kronik?.teks ?? hasil?.teks ?? choice.ringkasan ?? choice.teks,
          jenis: 'alternatif' as const,
          sebab: `${def.id}: ${choice.teks}`,
        },
      ];

  const firedWorldEvents = world.firedWorldEvents.includes(def.id)
    ? world.firedWorldEvents
    : [...world.firedWorldEvents, def.id];

  const next: GameState = {
    ...state,
    flags: playerFlags,
    canonRelations,
    actions: { ...state.actions, pendingWorldEventId: null },
    world: {
      ...world,
      flags: worldFlags,
      factionStandings,
      chronicle,
      firedWorldEvents,
      branchChoices: { ...(world.branchChoices ?? {}), [def.id]: choiceIndex },
    },
  };
  return appendJournal(next, {
    yang: 'Dunia',
    judul: fx.kronik?.judul ?? hasil?.judul ?? def.judul,
    teks: fx.kronik?.teks ?? hasil?.teks ?? choice.ringkasan ?? choice.teks,
  });
}

/** Jawab peristiwa dunia bercabang yang sedang menunggu pilihan pemain. */
export function resolveWorldBranchEvent(state: GameState, choiceIndex: number): GameState {
  if (worldBranchLockReason(state)) return state;
  const def = getWorldBranchEvent(state.actions.pendingWorldEventId!);
  if (!def) return state;
  if (!Number.isInteger(choiceIndex) || !def.pilihan[choiceIndex]) return state;
  return applyWorldChoiceEffects(state, def, choiceIndex);
}

/** Satu cabang alternatif yang sudah dipilih pemain (untuk ringkasan di panel Kronik). */
export interface AlternativePath {
  id: string;
  judul: string;
  pilihan: string;
  tahun: number;
  teks: string;
}

/**
 * Ringkasan jalur alternatif yang sudah tercatat (Tahap 38, v32): urut sesuai pilihan diambil.
 * Hanya peristiwa yang pilihannya disimpan di `world.branchChoices` yang ditampilkan.
 */
export function takenAlternativePaths(state: GameState): AlternativePath[] {
  const out: AlternativePath[] = [];
  for (const [id, choiceIndex] of Object.entries(state.world.branchChoices ?? {})) {
    const def = getWorldBranchEvent(id);
    if (!def) continue;
    const choice = def.pilihan[choiceIndex];
    if (!choice) continue;
    const hasil = def.hasilPerPilihan?.[choiceIndex];
    const chronicleEntry = state.world.chronicle.find((e) => e.id === `world-branch-${def.id}-${choiceIndex}`);
    out.push({
      id: def.id,
      judul: hasil?.judul ?? def.judul,
      pilihan: choice.teks,
      tahun: chronicleEntry?.tahun ?? state.actions.year,
      teks: hasil?.teks ?? choice.ringkasan ?? choice.teks,
    });
  }
  return out;
}

/** Jumlah cabang alternatif yang sudah dipilih dan sisa peristiwa bercabang yang belum terjadi. */
export function alternativeBranchStats(state: GameState): { taken: number; remaining: number; total: number } {
  const total = WORLD_BRANCH_EVENTS.length;
  const taken = Object.keys(state.world.branchChoices ?? {}).filter((id) => Boolean(getWorldBranchEvent(id))).length;
  return { taken, remaining: Math.max(0, total - taken), total };
}

function signed(n: number): string {
  return `${n >= 0 ? '+' : ''}${n}`;
}

function factionName(id: string): string {
  const k = getKingdom(id);
  return k ? k.name.replace(/^Kerajaan\s+/i, '') : id;
}

/** Label chip efek sebuah pilihan (untuk ditampilkan sebelum pemain memilih). */
export function describeWorldChoice(choice: WorldBranchChoice): string[] {
  const fx = choice.efek;
  const out: string[] = [];
  if (fx.factionStandings) {
    for (const [id, delta] of Object.entries(fx.factionStandings)) {
      if (delta !== 0) out.push(`Pengaruh ${factionName(id)} ${signed(delta)}`);
    }
  }
  if (fx.canonRelations) {
    for (const rel of fx.canonRelations) {
      const name = getCanonCharacter(rel.id)?.name ?? rel.id;
      if (typeof rel.affinity === 'number' && rel.affinity !== 0) out.push(`${name} ${signed(rel.affinity)}`);
      if (typeof rel.trust === 'number' && rel.trust !== 0) out.push(`Kepercayaan ${name} ${signed(rel.trust)}`);
      if (rel.alive === false) out.push(`${name} gugur`);
      if (rel.alive === true && typeof rel.affinity !== 'number' && typeof rel.trust !== 'number') {
        out.push(`${name} selamat`);
      }
    }
  }
  if (fx.akses) {
    for (const a of fx.akses) out.push(`Akses: ${canonAksesLabel(a)}`);
  }
  if (typeof fx.harga === 'number' && fx.harga !== 0) {
    out.push(`Harga toko ${signed(fx.harga)}%`);
  }
  return out;
}
