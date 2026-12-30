// Tahap 37 (v31): Relationships penuh — Chemistry antar karakter kanon/anggota
// pasukan dan Squad Members dengan sesi latihan bersama berbiaya AP.
// Semua fungsi murni.

import { CANON_CHARACTERS, CHEMISTRY, SQUADS, getSquad } from '../data';
import type {
  ChemistryDef,
  GameState,
  JournalEntry,
  PartyBonus,
  SquadBond,
  SquadDef,
  SquadMemberDef,
} from '../types/game';
import { partyBonus } from './party';

export const BOND_AP_COST = 1;
/** Maksimal sesi latihan bersama satu anggota pasukan. */
export const BOND_MAX_SESSIONS = 5;

/** Ikatan dengan satu anggota pasukan (default belum pernah berlatih). */
export function bondOf(state: GameState, memberId: string): SquadBond {
  return state.squadBonds?.[memberId] ?? { sesi: 0 };
}

export function emptySquadBonds(): Record<string, SquadBond> {
  return {};
}

/** Tingkat ikatan: 0–5 sesi dipetakan ke empat tingkat. */
export function bondTier(sesi: number): { level: 0 | 1 | 2 | 3; label: string } {
  if (sesi >= 5) return { level: 3, label: 'Satu Jiwa' };
  if (sesi >= 3) return { level: 2, label: 'Kawan Dekat' };
  if (sesi >= 1) return { level: 1, label: 'Rekan Latihan' };
  return { level: 0, label: 'Belum Kenal' };
}

/** Bonus pasif satu anggota per tingkat ikatan (Max HP +5, Defense +1, Luck +1). */
export function bondBonus(sesi: number): PartyBonus {
  const out: PartyBonus = {};
  const { level } = bondTier(sesi);
  if (level === 0) return out;
  out.maxHp = 5 * level;
  out.defense = level;
  out.luck = level;
  return out;
}

/** Daftar anggota pasukan pemain (kosong bila belum bergabung). */
export function squadMembers(state: GameState): SquadMemberDef[] {
  const squad: SquadDef | undefined = state.character.squad ? getSquad(state.character.squad) : undefined;
  return squad?.anggota ?? [];
}

/** Cari definisi anggota pasukan pemain berdasarkan id. */
export function getSquadMember(state: GameState, memberId: string): SquadMemberDef | undefined {
  return squadMembers(state).find((m) => m.id === memberId);
}

/** Alasan tidak bisa berlatih bersama anggota ini tahun ini, atau null bila boleh. */
export function bondLockReason(state: GameState, memberId: string): string | null {
  if (state.phase !== 'dashboard') return 'Latihan bersama hanya di fase kehidupan.';
  if (!state.character.squad) return 'Gabung pasukan Magic Knights dulu.';
  const member = getSquadMember(state, memberId);
  if (!member) return 'Anggota ini bukan bagian dari pasukanmu.';
  const bond = bondOf(state, memberId);
  if (bond.sesi >= BOND_MAX_SESSIONS) return `${member.nama} sudah menjadi salah satu rekan terdekatmu.`;
  if (bond.lastYear === state.actions.year) return `Sudah berlatih bersama ${member.nama} tahun ini.`;
  if (state.actions.ap < BOND_AP_COST) return 'AP tahun ini habis. Akhiri tahun untuk mengisi ulang.';
  return null;
}

/** Latih bersama satu anggota pasukan: 1 AP, menaikkan sesi ikatan (maksimal 5), dicatat di Jurnal. */
export function trainWithMember(state: GameState, memberId: string): GameState {
  if (bondLockReason(state, memberId) !== null) return state;
  const member = getSquadMember(state, memberId);
  if (!member) return state;
  const prev = bondOf(state, memberId);
  const sesi = prev.sesi + 1;
  const tierBefore = bondTier(prev.sesi);
  const tierAfter = bondTier(sesi);
  const gains = tierAfter.level > tierBefore.level ? ` Ikatan naik ke ${tierAfter.label}.` : '';
  const entry: JournalEntry = {
    id: `j${state.journalCounter + 1}`,
    yang: 'Relasi',
    judul: `Latihan Bersama ${member.nama}`,
    teks: `${state.character.name} berlatih bersama ${member.nama} (sesi ${sesi}/${BOND_MAX_SESSIONS}).${gains} ${member.kutipan}`,
    usia: state.character.age,
  };
  return {
    ...state,
    actions: { ...state.actions, ap: Math.max(0, state.actions.ap - BOND_AP_COST) },
    squadBonds: { ...(state.squadBonds ?? {}), [memberId]: { sesi, lastYear: state.actions.year } },
    journal: [...state.journal, entry],
    journalCounter: state.journalCounter + 1,
  };
}

/** Pemain sudah "mengenal" id ini (karakter kanon ditemui atau pernah berlatih sebagai anggota). */
function playerKnows(state: GameState, id: string): boolean {
  if (state.canonRelations?.[id]?.met) return true;
  return (state.squadBonds?.[id]?.sesi ?? 0) > 0;
}

/** Chemistry aktif: salah satu anggotanya sudah dikenal pemain. */
export function activeChemistry(state: GameState): ChemistryDef[] {
  return CHEMISTRY.filter((c) => playerKnows(state, c.a) || playerKnows(state, c.b));
}

/** Jumlahkan bonus chemistry aktif + bonus ikatan pasukan. */
export function relationshipBonus(state: GameState): PartyBonus {
  const out: PartyBonus = {};
  const add = (bonus: PartyBonus) => {
    for (const key of ['maxHp', 'maxMana', 'magicPower', 'defense', 'speed', 'luck'] as const) {
      const value = bonus[key];
      if (typeof value === 'number' && value !== 0) out[key] = (out[key] ?? 0) + value;
    }
  };
  for (const chem of activeChemistry(state)) add(chem.bonus);
  for (const [memberId, bond] of Object.entries(state.squadBonds ?? {})) {
    // Ikatan hanya berlaku untuk anggota pasukan pemain saat ini.
    if (!getSquadMember(state, memberId)) continue;
    add(bondBonus(bond.sesi));
  }
  return out;
}



/** Ringkasan teks bonus relationships untuk UI. */
export function describeRelationshipBonus(bonus: PartyBonus): string[] {
  const labels: Record<keyof PartyBonus, string> = {
    maxHp: 'Max HP',
    maxMana: 'Max Mana',
    magicPower: 'Magic Power',
    defense: 'Defense',
    speed: 'Speed',
    luck: 'Luck',
  };
  return (Object.keys(labels) as Array<keyof PartyBonus>)
    .filter((k) => typeof bonus[k] === 'number' && bonus[k] !== 0)
    .map((k) => `${labels[k]} +${bonus[k]}`);
}

/** Progres relationships untuk ringkasan panel/Goal. */
export function relationshipProgress(state: GameState): {
  chemistry: number;
  chemistryTotal: number;
  bonds: number;
  bondSessions: number;
} {
  const bonds = Object.values(state.squadBonds ?? {}).filter((b) => b.sesi > 0);
  return {
    chemistry: activeChemistry(state).length,
    chemistryTotal: CHEMISTRY.length,
    bonds: bonds.length,
    bondSessions: bonds.reduce((sum, b) => sum + b.sesi, 0),
  };
}

/** Nama tampilan untuk id karakter/anggota yang muncul di chemistry. */
export function displayNameFor(_state: GameState, id: string): string {
  for (const squad of SQUADS) {
    const member = squad.anggota?.find((m) => m.id === id);
    if (member) return member.nama;
  }
  const canon = CANON_CHARACTERS.find((c) => c.id === id);
  return canon?.name ?? id;
}

/** Gabungan bonus party (rekan + roh) dan bonus relasi (chemistry + ikatan pasukan). */
export function totalBattleBonus(state: GameState): PartyBonus {
  const out: PartyBonus = {};
  const add = (bonus: PartyBonus) => {
    for (const key of ['maxHp', 'maxMana', 'magicPower', 'defense', 'speed', 'luck'] as const) {
      const value = bonus[key];
      if (typeof value === 'number' && value !== 0) out[key] = (out[key] ?? 0) + value;
    }
  };
  add(partyBonus(state));
  add(relationshipBonus(state));
  return out;
}
