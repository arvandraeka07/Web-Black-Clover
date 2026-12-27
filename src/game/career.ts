// Karier tahunan (Tahap 15): jalur pekerjaan yang memberi gaji tiap Akhiri Tahun
// dan lembur sekali per tahun (biaya 1 AP). Semua fungsi murni.

import { getCareer } from '../data';
import type { CareerDef, EffectMap, GameState, JournalEntry, StatKey } from '../types/game';
import { applyEffects } from './events';
import { STAT_LABELS, formatEffectSummary } from './progression';
import { rankIndex, rankName } from './ranks';

export interface CareerRequirementItem {
  label: string;
  met: boolean;
}

/** Gaji tahunan: gajiDasar + gajiPerLevel untuk setiap level di atas 1. */
export function careerSalary(def: CareerDef, level: number): number {
  return def.gajiDasar + Math.max(0, Math.floor(level) - 1) * def.gajiPerLevel;
}

/** Efek lembur karier sebagai EffectMap (dipakai logika & UI). */
export function careerLemburEffects(def: CareerDef): EffectMap {
  const out: EffectMap = { yul: def.lembur.yul, exp: def.lembur.exp };
  if (def.lembur.reputation) out.reputation = def.lembur.reputation;
  for (const [key, value] of Object.entries(def.lembur.stat ?? {}) as [StatKey, number | undefined][]) {
    if (typeof value === 'number' && value !== 0) out[key] = value;
  }
  return out;
}

/** Rincian syarat karier untuk ditampilkan apa adanya. */
export function careerSyaratChecklist(state: GameState, def: CareerDef): CareerRequirementItem[] {
  const s = def.syarat;
  if (!s) return [];
  const c = state.character;
  const items: CareerRequirementItem[] = [];
  if (typeof s.minAge === 'number') items.push({ label: `Usia minimal ${s.minAge}`, met: c.age >= s.minAge });
  if (typeof s.minLevel === 'number') items.push({ label: `Level minimal ${s.minLevel}`, met: c.level >= s.minLevel });
  if (s.perluPasukan) items.push({ label: 'Anggota Magic Knights', met: Boolean(c.squad) });
  if (typeof s.minRank === 'number') {
    items.push({ label: `Pangkat ${rankName(s.minRank)}+`, met: rankIndex(c.rank) >= s.minRank });
  }
  if (s.minStat) {
    for (const [key, value] of Object.entries(s.minStat) as [StatKey, number | undefined][]) {
      if (typeof value !== 'number') continue;
      items.push({ label: `${STAT_LABELS[key]} ${value}`, met: c.stats[key] >= value });
    }
  }
  return items;
}

/** Alasan karier belum bisa dijalani, atau null bila boleh. */
export function careerLockReason(state: GameState, careerId: string): string | null {
  if (state.phase !== 'dashboard') return 'Karier hanya tersedia di fase kehidupan.';
  const def = getCareer(careerId);
  if (!def) return 'Karier tidak dikenal.';
  if (state.actions.careerId === def.id) return `Kamu sudah menjalani karier ${def.name}.`;
  const s = def.syarat;
  if (s) {
    const c = state.character;
    if (typeof s.minAge === 'number' && c.age < s.minAge) {
      return `Butuh usia minimal ${s.minAge} tahun (sekarang ${c.age}).`;
    }
    if (s.perluPasukan && !c.squad) return 'Butuh keanggotaan pasukan Magic Knights.';
    if (typeof s.minRank === 'number' && rankIndex(c.rank) < s.minRank) {
      return `Butuh pangkat ${rankName(s.minRank)}+.`;
    }
    if (typeof s.minLevel === 'number' && c.level < s.minLevel) {
      return `Butuh Level ${s.minLevel} (sekarang ${c.level}).`;
    }
    if (s.minStat) {
      for (const [key, value] of Object.entries(s.minStat) as [StatKey, number | undefined][]) {
        if (typeof value === 'number' && c.stats[key] < value) {
          return `Butuh ${STAT_LABELS[key]} ${value} (sekarang ${c.stats[key]}).`;
        }
      }
    }
  }
  return null;
}

function appendJournal(state: GameState, entry: { yang: string; judul: string; teks: string }): GameState {
  const id = `j${state.journalCounter + 1}`;
  const full: JournalEntry = { ...entry, id, usia: state.character.age };
  return { ...state, journal: [...state.journal, full], journalCounter: state.journalCounter + 1 };
}

function appendLevelJournal(state: GameState, levelsGained: number[]): GameState {
  let next = state;
  for (const lv of levelsGained) {
    next = appendJournal(next, {
      yang: 'Pencapaian',
      judul: `Level ${lv}`,
      teks: `${next.character.name} mencapai Level ${lv} dan mendapat 3 poin atribut serta 1 poin skill.`,
    });
  }
  return next;
}

/** Pilih karier (boleh berganti karier; gaji dihitung dari karier yang aktif saat Akhiri Tahun). */
export function chooseCareer(state: GameState, careerId: string): GameState {
  if (careerLockReason(state, careerId)) return state;
  const def = getCareer(careerId)!;
  const salary = careerSalary(def, state.character.level);
  const ganti = state.actions.careerId !== null;
  const next: GameState = {
    ...state,
    actions: { ...state.actions, careerId: def.id },
  };
  return appendJournal(next, {
    yang: 'Karier',
    judul: ganti ? `Pindah Karier: ${def.name}` : `Karier Baru: ${def.name}`,
    teks: `${state.character.name} ${ganti ? 'berpindah menjadi' : 'mulai bekerja sebagai'} ${def.name}. Gaji tahunan saat ini ${salary} Yul (${def.gajiDasar} + ${def.gajiPerLevel} per level di atas 1), dibayarkan setiap Akhiri Tahun.`,
  });
}

/** Alasan lembur belum bisa diambil, atau null bila boleh. */
export function overtimeLockReason(state: GameState): string | null {
  if (state.phase !== 'dashboard') return 'Lembur hanya tersedia di fase kehidupan.';
  const def = state.actions.careerId ? getCareer(state.actions.careerId) : undefined;
  if (!def) return 'Pilih karier terlebih dahulu.';
  if (state.actions.careerOvertimeYear === state.actions.year) return 'Lembur sudah dipakai tahun ini.';
  if (state.actions.ap < 1) return 'AP tahun ini habis. Akhiri tahun untuk mengisi ulang.';
  return null;
}

/** Ambil lembur karier (biaya 1 AP, sekali per tahun): Yul, EXP, dan bonus stat/reputasi. */
export function doOvertime(state: GameState): GameState {
  if (overtimeLockReason(state)) return state;
  const def = getCareer(state.actions.careerId!)!;
  const effects = careerLemburEffects(def);
  const applied = applyEffects(state.character, effects);
  let next: GameState = {
    ...state,
    character: applied.levelResult.character,
    actions: { ...state.actions, ap: state.actions.ap - 1, careerOvertimeYear: state.actions.year },
  };
  next = appendJournal(next, {
    yang: 'Karier',
    judul: `Lembur: ${def.name}`,
    teks: `Mengambil lembur ${def.name}: ${formatEffectSummary(effects).join(', ') || 'tidak ada perubahan'}.`,
  });
  next = appendLevelJournal(next, applied.levelResult.levelsGained);
  return next;
}
