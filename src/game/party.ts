// Tahap 36 (v30): Party & Roh Iblis — rekan seperjuangan (rekan kanon/pasukan) dan
// roh/iblis yang diikat kontrak. Rekan & roh aktif memberi bonus stat pasif dan
// masing-masing satu bantuan sekali per pertarungan. Semua fungsi murni.

import { PARTY_COMPANIONS, SPIRITS, getPartyCompanion, getSquad, getSpirit } from '../data';
import type {
  BattleAssist,
  GameState,
  PartyBonus,
  PartyCompanionDef,
  PartyState,
  SpiritDef,
} from '../types/game';
import { rankIndex, RANKS } from './ranks';

export const PARTY_ASSIST_KIND_LABELS: Record<BattleAssist['kind'], string> = {
  strike: 'Serangan',
  heal: 'Pemulihan',
  buff: 'Penguatan',
  guard: 'Perlindungan',
};

const SPIRIT_FLAG_LABELS: Record<string, string> = {
  chapter2Done: 'Chapter 2 — Misi Pertama',
  chapter3Done: 'Chapter 3 — Dungeon',
  chapter4Done: 'Chapter 4 — Serangan Ibu Kota',
  chapter5Done: 'Chapter 5 — Kuil Bawah Laut',
  chapter6Done: 'Chapter 6 — Hutan Penyihir',
  chapter7Done: 'Chapter 7 — Royal Knights',
  chapter8Done: 'Chapter 8 — Reinkarnasi Elf',
  chapter9Done: 'Chapter 9 — Heart Kingdom',
  chapter10Done: 'Chapter 10 — Spade Kingdom',
  chapter11Done: 'Chapter 11 — Takdir Terakhir',
};

export function emptyParty(): PartyState {
  return { companion: null, spirits: [], activeSpirit: null };
}

/** Syarat rekan belum terpenuhi, atau null bila sudah bisa dipilih. */
export function companionLockReason(state: GameState, def: PartyCompanionDef): string | null {
  const req = def.syarat;
  if (req.canonId) {
    const rel = state.canonRelations?.[req.canonId];
    if (!rel || !rel.met) return 'Belum bertemu dengan karakter ini.';
    const minAff = req.minAffinity ?? 0;
    const minTrust = req.minTrust ?? 0;
    const kurang: string[] = [];
    if (rel.trust < minTrust) kurang.push(`kepercayaan ${rel.trust}/${minTrust}`);
    if (rel.affinity < minAff) kurang.push(`kedekatan ${rel.affinity}/${minAff}`);
    if (kurang.length > 0) return `Butuh ${kurang.join(' & ')}.`;
  }
  if (req.squad) {
    if (state.character.squad !== req.squad) {
      return `Hanya untuk anggota ${getSquad(req.squad)?.name ?? req.squad}.`;
    }
    const minRank = req.minRank ?? 0;
    if (rankIndex(state.character.rank) < minRank) {
      return `Butuh pangkat minimal ${RANKS[minRank]?.name ?? minRank}.`;
    }
  }
  return null;
}

export function companionUnlocked(state: GameState, def: PartyCompanionDef): boolean {
  return companionLockReason(state, def) === null;
}

/** Pilih atau lepas rekan aktif. Hanya rekan yang sudah terbuka yang bisa dipilih. */
export function setCompanion(state: GameState, companionId: string | null): GameState {
  if (state.phase !== 'dashboard') return state;
  if (companionId === null) {
    if (state.party.companion === null) return state;
    return {
      ...state,
      party: { ...state.party, companion: null },
    };
  }
  const def = getPartyCompanion(companionId);
  if (!def || companionLockReason(state, def) !== null) return state;
  if (state.party.companion === companionId) return state;
  return {
    ...state,
    party: { ...state.party, companion: companionId },
  };
}

/** Syarat roh/iblis belum terpenuhi, atau null bila sudah bisa diikat. */
export function spiritLockReason(state: GameState, def: SpiritDef): string | null {
  const flag = def.syarat.flag;
  if (flag && !state.flags[flag]) {
    return `Selesaikan ${SPIRIT_FLAG_LABELS[flag] ?? flag} terlebih dahulu.`;
  }
  return null;
}

export function spiritUnlocked(state: GameState, def: SpiritDef): boolean {
  return spiritLockReason(state, def) === null;
}

export function hasSpiritContract(state: GameState, spiritId: string): boolean {
  return state.party.spirits.includes(spiritId);
}

/** Ikat kontrak dengan roh/iblis yang syaratnya sudah terpenuhi. */
export function contractSpirit(state: GameState, spiritId: string): GameState {
  if (state.phase !== 'dashboard') return state;
  const def = getSpirit(spiritId);
  if (!def || spiritLockReason(state, def) !== null) return state;
  if (hasSpiritContract(state, spiritId)) return state;
  const spirits = [...state.party.spirits, spiritId];
  const activeSpirit = state.party.activeSpirit ?? spiritId;
  const next: GameState = { ...state, party: { ...state.party, spirits, activeSpirit } };
  const id = `j${next.journalCounter + 1}`;
  return {
    ...next,
    journal: [
      ...next.journal,
      {
        id,
        yang: 'Kontrak',
        judul: `Kontrak ${def.name}`,
        teks: `${state.character.name} mengikat kontrak dengan ${def.name} (${def.title}). ${def.kutipan}`,
        usia: state.character.age,
      },
    ],
    journalCounter: next.journalCounter + 1,
  };
}

/** Aktifkan roh/iblis yang sudah terikat kontrak, atau istirahatkan (null). */
export function setActiveSpirit(state: GameState, spiritId: string | null): GameState {
  if (state.phase !== 'dashboard') return state;
  if (spiritId === null) {
    if (state.party.activeSpirit === null) return state;
    return { ...state, party: { ...state.party, activeSpirit: null } };
  }
  if (!hasSpiritContract(state, spiritId) || !getSpirit(spiritId)) return state;
  if (state.party.activeSpirit === spiritId) return state;
  return { ...state, party: { ...state.party, activeSpirit: spiritId } };
}

/** Jumlahkan bonus stat rekan aktif + roh aktif. */
export function partyBonus(state: GameState): PartyBonus {
  const out: PartyBonus = {};
  const add = (bonus: PartyBonus) => {
    for (const key of ['maxHp', 'maxMana', 'magicPower', 'defense', 'speed', 'luck'] as const) {
      const value = bonus[key];
      if (typeof value === 'number' && value !== 0) out[key] = (out[key] ?? 0) + value;
    }
  };
  const comp = state.party.companion ? getPartyCompanion(state.party.companion) : undefined;
  if (comp && companionUnlocked(state, comp)) add(comp.bonus);
  const spirit = state.party.activeSpirit ? getSpirit(state.party.activeSpirit) : undefined;
  if (spirit && hasSpiritContract(state, spirit.id)) add(spirit.bonus);
  return out;
}

/** Daftar bantuan yang dibawa ke pertarungan (rekan aktif & roh aktif). */
export function partyAssists(state: GameState): BattleAssist[] {
  const out: BattleAssist[] = [];
  const comp = state.party.companion ? getPartyCompanion(state.party.companion) : undefined;
  if (comp && companionUnlocked(state, comp)) {
    out.push({
      id: `companion:${comp.id}`,
      source: 'companion',
      name: comp.bantuan.name,
      kind: comp.bantuan.kind,
      power: comp.bantuan.power,
      used: false,
    });
  }
  const spirit = state.party.activeSpirit ? getSpirit(state.party.activeSpirit) : undefined;
  if (spirit && hasSpiritContract(state, spirit.id)) {
    out.push({
      id: `spirit:${spirit.id}`,
      source: 'spirit',
      name: spirit.bantuan.name,
      kind: spirit.bantuan.kind,
      power: spirit.bantuan.power,
      used: false,
    });
  }
  return out;
}

/** Ringkasan bonus untuk teks UI, mis. ["Max HP +25", "Magic Power +2"]. */
export function describePartyBonus(bonus: PartyBonus): string[] {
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

/** Jumlah rekan yang sudah terbuka & roh yang sudah dikontrak (untuk ringkasan/Goal). */
export function partyProgress(state: GameState): { companions: number; contracted: number } {
  const companions = PARTY_COMPANIONS.filter((c) => companionUnlocked(state, c)).length;
  const contracted = SPIRITS.filter((s) => hasSpiritContract(state, s.id)).length;
  return { companions, contracted };
}
