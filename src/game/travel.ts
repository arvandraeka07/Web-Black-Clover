// Peta dunia & perjalanan (Tahap 6): lokasi berjerat gerbang progres, biaya
// perjalanan Yul (dan AP bila menyeberang kerajaan). Semua fungsi murni.

import {
  MONTHLY_EVENTS,
  WORLD_KINGDOMS,
  WORLD_LOCATIONS,
  MISSIONS,
  getActivity,
  getKingdom,
  getLocation,
  getMission,
} from '../data';
import { rankIndex, rankName } from './ranks';
import { weightedIndex } from './rng';
import { contentRequirementMet } from './world';
import type {
  ActivityDef,
  GameState,
  JournalEntry,
  LocationDanger,
  MissionDef,
  MonthlyEventDef,
  WorldGate,
  WorldKingdomDef,
  WorldLocationDef,
} from '../types/game';

/** Lokasi awal kehidupan: Desa Hage. */
export const START_LOCATION_ID = 'hage';

/** Biaya AP bawaan untuk perjalanan antar-kerajaan. */
export const CROSS_KINGDOM_AP = 1;

export const DANGER_LABELS: Record<LocationDanger, string> = {
  aman: 'Aman',
  rendah: 'Bahaya rendah',
  sedang: 'Bahaya sedang',
  tinggi: 'Bahaya tinggi',
};

export const DANGER_TINT: Record<LocationDanger, string> = {
  aman: 'border-[#7ff0bd]/50 bg-[#7ff0bd]/10 text-[#c5f0dc]',
  rendah: 'border-gold/50 bg-gold/10 text-gold',
  sedang: 'border-magenta/60 bg-magenta/10 text-rose',
  tinggi: 'border-blood/60 bg-blood/20 text-rose',
};

export function locationName(id: string): string {
  return getLocation(id)?.name ?? id;
}

/** Daftar kunjungan setelah berpindah ke `locationId` (tahan state lama tanpa field ini). */
export function visitedAfter(world: { locationId: string; visitedLocations?: string[] }, locationId: string): string[] {
  const base = world.visitedLocations ?? (world.locationId ? [world.locationId] : []);
  return base.includes(locationId) ? base : [...base, locationId];
}

export function kingdomOf(id: string): WorldKingdomDef | undefined {
  const loc = getLocation(id);
  return loc ? getKingdom(loc.kingdom) : undefined;
}

/** Semua lokasi pada satu kerajaan, urut sesuai data. */
export function locationsOfKingdom(kingdomId: string): WorldLocationDef[] {
  return WORLD_LOCATIONS.filter((l) => l.kingdom === kingdomId);
}

export interface GateItem {
  label: string;
  met: boolean;
}

/** Rincian syarat sebuah lokasi: untuk ditampilkan apa adanya (tidak disembunyikan). */
export function gateChecklist(state: GameState, def: WorldLocationDef): GateItem[] {
  const gate: WorldGate | undefined = def.gerbang;
  if (!gate) return [];
  const c = state.character;
  const items: GateItem[] = [];
  if (gate.perluPasukan) {
    items.push({ label: 'Bergabung dengan pasukan Magic Knights', met: Boolean(c.squad) });
  }
  if (typeof gate.usiaMin === 'number') {
    items.push({ label: `Usia minimal ${gate.usiaMin}`, met: c.age >= gate.usiaMin });
  }
  if (typeof gate.pangkatMin === 'number') {
    // Pangkat ikut reputasi & misi: pemain bisa mendahului lewat misi pasukan.
    items.push({
      label: `Pangkat ${rankName(gate.pangkatMin)}`,
      met: rankIndex(c.rank) >= gate.pangkatMin,
    });
  }
  if (typeof gate.reputasiMin === 'number') {
    items.push({
      label: `Reputasi ${gate.reputasiMin}`,
      met: c.stats.reputation >= gate.reputasiMin,
    });
  }
  if (typeof gate.misiMin === 'number') {
    items.push({
      label: `${gate.misiMin} misi selesai`,
      met: state.actions.missionsDone >= gate.misiMin,
    });
  }
  if (gate.izinFlag) {
    items.push({ label: 'Izin khusus (relasi karakter)', met: Boolean(state.flags[gate.izinFlag]) });
  }
  return items;
}

/**
 * Biaya AP perjalanan menuju lokasi: 0 bila masih di kerajaan yang sama,
 * selain itu `biaya.ap` (bawaan 1).
 */
export function travelApCost(state: GameState, def: WorldLocationDef): number {
  const from = getLocation(state.world.locationId);
  if (from && from.kingdom === def.kingdom) return 0;
  return Math.max(1, def.biaya.ap ?? CROSS_KINGDOM_AP);
}

/** Alasan belum bisa pergi ke lokasi ini, atau null bila boleh. */
export function travelLockReason(state: GameState, locationId: string): string | null {
  if (state.phase !== 'dashboard') return 'Perjalanan hanya tersedia di fase kehidupan.';
  const def = getLocation(locationId);
  if (!def) return 'Lokasi tidak dikenal.';
  if (state.world.locationId === locationId) return `Kamu sudah berada di ${def.name}.`;

  const failed = gateChecklist(state, def).filter((item) => !item.met);
  if (failed.length > 0) return `Terkunci: ${failed.map((f) => f.label).join(', ')}.`;

  const yul = def.biaya.yul;
  if (state.character.stats.yul < yul) {
    return `Butuh ${yul} Yul untuk perjalanan (punya ${state.character.stats.yul}).`;
  }
  const ap = travelApCost(state, def);
  if (state.actions.ap < ap) {
    return ap === 1 ? 'Butuh 1 AP untuk menyeberang kerajaan (AP habis).' : `Butuh ${ap} AP (sisa ${state.actions.ap}).`;
  }
  return null;
}

function appendJournal(state: GameState, entry: { yang: string; judul: string; teks: string }): GameState {
  const id = `j${state.journalCounter + 1}`;
  const full: JournalEntry = { ...entry, id, usia: state.character.age };
  return { ...state, journal: [...state.journal, full], journalCounter: state.journalCounter + 1 };
}

export interface TravelEventPick {
  event: MonthlyEventDef;
  rngState: number;
}

/**
 * Tahap 15: pilih peristiwa perjalanan (`perjalanan: true`) yang syaratnya terpenuhi.
 * Event perjalanan tidak pernah masuk pool event tahunan; dipicu hanya saat tiba di lokasi baru.
 */
export function pickTravelEvent(rngState: number, state: GameState): TravelEventPick | null {
  const eligible = MONTHLY_EVENTS.filter(
    (e) =>
      e.perjalanan === true &&
      (typeof e.minAge !== 'number' || state.character.age >= e.minAge) &&
      contentRequirementMet(e.syarat, state),
  );
  if (eligible.length === 0) return null;
  const lastId = typeof state.flags.monthlyLastEventId === 'string' ? state.flags.monthlyLastEventId : null;
  const pool = eligible.length > 1 ? eligible.filter((e) => e.id !== lastId) : eligible;
  const list = pool.length > 0 ? pool : eligible;
  const step = weightedIndex(
    rngState,
    list.map((e) => e.bobot),
  );
  return { event: list[step.value] ?? list[0]!, rngState: step.state };
}

/** Perjalanan ke lokasi lain: potong Yul (+AP bila antar-kerajaan), pindahkan pemain, lalu picu encounter perjalanan bila belum ada peristiwa tertunda. */
export function travel(state: GameState, locationId: string): GameState {
  if (travelLockReason(state, locationId)) return state;
  const def = getLocation(locationId)!;
  const from = locationName(state.world.locationId);
  const ap = travelApCost(state, def);
  const kingdom = getKingdom(def.kingdom);
  const nepak = [`Dari ${from} menuju ${def.name}`, `-${def.biaya.yul} Yul`];
  if (ap > 0) nepak.push(`-${ap} AP`);

  let next: GameState = {
    ...state,
    character: {
      ...state.character,
      stats: { ...state.character.stats, yul: Math.max(0, state.character.stats.yul - def.biaya.yul) },
    },
    actions: { ...state.actions, ap: Math.max(0, state.actions.ap - ap) },
    world: {
      ...state.world,
      locationId: def.id,
      visitedLocations: visitedAfter(state.world, def.id),
    },
  };
  next = appendJournal(next, {
    yang: 'Perjalanan',
    judul: `Tiba di ${def.name}`,
    teks: `${nepak.join(' · ')}${kingdom ? ` — ${kingdom.name}` : ''}. ${def.deskripsi}`,
  });
  if (!next.actions.pendingEventId) {
    const picked = pickTravelEvent(next.rngState, next);
    if (picked) {
      next = {
        ...next,
        rngState: picked.rngState,
        flags: { ...next.flags, monthlyLastEventId: picked.event.id },
        actions: { ...next.actions, pendingEventId: picked.event.id },
      };
    }
  }
  return next;
}

/**
 * Misi yang bisa diambil di lokasi ini: misi khusus (`misiLokal`) lebih dulu,
 * lalu misi pasukan lain yang daftar `lokasi`-nya memuat tempat ini.
 */
export function localMissions(def: WorldLocationDef | undefined): MissionDef[] {
  if (!def) return [];
  const out: MissionDef[] = [];
  const seen = new Set<string>();
  const add = (m: MissionDef | undefined) => {
    if (!m || seen.has(m.id)) return;
    seen.add(m.id);
    out.push(m);
  };
  for (const id of def.misiLokal ?? []) add(getMission(id));
  for (const m of MISSIONS) {
    if (m.lokasi?.includes(def.id)) add(m);
  }
  return out;
}

/** Aktivitas yang hanya ada di lokasi ini. */
export function localActivities(def: WorldLocationDef | undefined): ActivityDef[] {
  if (!def?.aktivitasLokal) return [];
  return def.aktivitasLokal.map((id) => getActivity(id)).filter((a): a is ActivityDef => Boolean(a));
}

/** Lokasi sekarang (fallback ke Hage bila id tak dikenal, mis. save lama). */
export function currentLocationDef(state: GameState): WorldLocationDef {
  return getLocation(state.world.locationId) ?? getLocation(START_LOCATION_ID)!;
}

/**
 * Bonus latihan lokasi sekarang (v11). Lokasi khusus memberi pengali EXP, Yul,
 * atau Mana pada aktivitas; lokasi tanpa bonus mengembalikan 1 untuk semuanya.
 */
export function locationBonus(state: GameState): { exp: number; yul: number; mana: number } {
  const def = currentLocationDef(state);
  const b = def.bonus;
  return { exp: b?.exp ?? 1, yul: b?.yul ?? 1, mana: b?.mana ?? 1 };
}

/** Label ringkas bonus lokasi untuk ditampilkan di kartu tempat, mis. "EXP x1.15". */
export function locationBonusLabels(def: WorldLocationDef | undefined): string[] {
  if (!def?.bonus) return [];
  const out: string[] = [];
  if (def.bonus.exp) out.push(`EXP x${def.bonus.exp.toFixed(2).replace(/0$/, '')}`);
  if (def.bonus.yul) out.push(`Yul x${def.bonus.yul.toFixed(2).replace(/0$/, '')}`);
  if (def.bonus.mana) out.push(`Mana x${def.bonus.mana.toFixed(2).replace(/0$/, '')}`);
  return out;
}

/** Apakah lokasi sudah pernah dikunjungi pada kehidupan ini. */
export function hasVisited(state: GameState, locationId: string): boolean {
  return (state.world.visitedLocations ?? []).includes(locationId) || state.world.locationId === locationId;
}

/** Ringkasan jumlah lokasi per kerajaan untuk header peta. */
export function kingdomSummary(kingdomId: string): { total: number; unlocked: number } {
  const list = locationsOfKingdom(kingdomId);
  return { total: list.length, unlocked: list.filter((l) => !l.gerbang).length };
}

export const WORLD_KINGDOM_ORDER = WORLD_KINGDOMS.map((k) => k.id);
