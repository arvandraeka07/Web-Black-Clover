// Tahap 39 (save v33): grimoire khusus (iblis, True Magic, Anti-Sihir) yang tidak bisa
// dipilih saat pembuatan karakter, tetapi dapat diperoleh lewat Ritual Grimoire Khusus
// setelah grimoire terbuka. Deterministik: syarat terlihat, tanpa undian.

import { SPECIAL_GRIMOIRES, getAttribute, getSpecialGrimoire } from '../data';
import type { SpecialGrimoire } from '../data';
import type { GameState, JournalEntry, StatKey } from '../types/game';
import { grimoireJenisInfo } from './grimoire';
import { STAT_LABELS } from './progression';
import { rankIndex, rankName } from './ranks';

export interface SpecialRitualCheck {
  id: string;
  label: string;
  met: boolean;
}

/** Grimoire khusus yang sedang dimiliki pemain (berdasarkan `grimoire.specialId`). */
export function specialGrimoireOf(state: GameState): SpecialGrimoire | undefined {
  return state.grimoire.specialId ? getSpecialGrimoire(state.grimoire.specialId) : undefined;
}

/** Grimoire khusus yang relevan untuk atribut pemain (bentuk iblis/True Magic + Anti-Sihir). */
export function specialGrimoiresFor(state: GameState): SpecialGrimoire[] {
  return SPECIAL_GRIMOIRES.filter((g) => !g.attribute || g.attribute === state.character.attribute);
}

/** Daftar syarat ritual beserta status terpenuhinya (ditampilkan di panel Grimoire & Skills). */
export function specialRitualChecks(state: GameState, def: SpecialGrimoire): SpecialRitualCheck[] {
  const c = state.character;
  const s = def.syarat;
  const checks: SpecialRitualCheck[] = [
    { id: 'phase', label: 'Ritual dilakukan di dasbor (fase kehidupan).', met: state.phase === 'dashboard' },
    { id: 'opened', label: 'Buka grimoire terlebih dahulu di upacara usia 15.', met: Boolean(state.flags.grimoireOpened) },
    { id: 'owned', label: 'Belum memiliki grimoire khusus ini.', met: state.grimoire.specialId !== def.id },
  ];
  if (def.attribute) {
    const attrName = getAttribute(def.attribute).name;
    checks.push({
      id: 'attribute',
      label: `Atribut sihir ${attrName}.`,
      met: c.attribute === def.attribute,
    });
  }
  checks.push({ id: 'level', label: `Level ${s.minLevel}+.`, met: c.level >= s.minLevel });
  checks.push({ id: 'rank', label: `Pangkat ${rankName(s.minRank)}+.`, met: rankIndex(c.rank) >= s.minRank });
  for (const [key, min] of Object.entries(s.minStats ?? {}) as [StatKey, number | undefined][]) {
    if (typeof min === 'number') {
      checks.push({ id: `stat-${key}`, label: `${STAT_LABELS[key]} ${min}+.`, met: c.stats[key] >= min });
    }
  }
  checks.push({ id: 'yul', label: `Biaya ${s.costYul} Yul.`, met: c.stats.yul >= s.costYul });
  checks.push({ id: 'ap', label: `AP ${s.apCost}.`, met: state.actions.ap >= s.apCost });
  return checks;
}

/** Alasan ritual tidak bisa dijalani (syarat pertama yang belum terpenuhi), atau null bila boleh. */
export function specialRitualLockReason(state: GameState, def: SpecialGrimoire): string | null {
  const first = specialRitualChecks(state, def).find((check) => !check.met);
  return first ? first.label : null;
}

/**
 * Jalani Ritual Grimoire Khusus: potong Yul & AP, ubah grimoire pemain menjadi bentuk khusus,
 * dan catat di jurnal. Mengembalikan state yang sama bila ada syarat yang belum terpenuhi.
 */
export function performSpecialRitual(state: GameState, id: string): GameState {
  const def = getSpecialGrimoire(id);
  if (!def) return state;
  if (specialRitualLockReason(state, def) !== null) return state;
  const cost = def.syarat.costYul;
  const info = grimoireJenisInfo(def.jenis);
  const entry: JournalEntry = {
    id: `j${state.journalCounter + 1}`,
    yang: 'Pencapaian',
    judul: `Grimoire Khusus: ${def.name}`,
    teks: `${state.character.name} menjalani ritual dan memperoleh ${def.grimoireName} (${def.name}). ${info.efek}`,
    usia: state.character.age,
  };
  return {
    ...state,
    character: {
      ...state.character,
      stats: { ...state.character.stats, yul: Math.max(0, state.character.stats.yul - cost) },
    },
    actions: { ...state.actions, ap: Math.max(0, state.actions.ap - def.syarat.apCost) },
    grimoire: {
      ...state.grimoire,
      name: def.grimoireName,
      jenis: def.jenis,
      specialId: def.id,
    },
    journal: [...state.journal, entry],
    journalCounter: state.journalCounter + 1,
  };
}
