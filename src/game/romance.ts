// Romansa, pernikahan, dan anak (Tahap 16 / v17).
//
// Alur: dekatkan diri dengan satu kandidat (1 AP per tahun per kandidat) →
// affinity & trust naik → bila syarat terpenuhi, resmikan sebagai kekasih →
// menikah (1 AP) → anak lahir → anak bisa dilatih sekali per tahun untuk
// memperbesar warisan yang dibawa ke generasi berikutnya.
//
// Semua fungsi murni: tidak memutasi state, hanya mengembalikan state baru.

import { PARTNERS, getPartner } from '../data';
import type {
  ChildRecord,
  CourtshipEntry,
  EffectMap,
  GameState,
  JournalEntry,
  PartnerDef,
  RomanceState,
} from '../types/game';
import { clampHappiness } from './actions';
import { formatEffectSummary } from './progression';

/** Biaya AP untuk satu kali mendekati kandidat. */
export const COURTSHIP_AP_COST = 1;
/** Biaya AP untuk melamar/menikah. */
export const MARRY_AP_COST = 1;
/** Biaya AP untuk melatih satu anak. */
export const TRAIN_CHILD_AP_COST = 1;
/** Batas atas kedekatan dan kepercayaan. */
export const ROMANCE_MAX = 100;
/** Usia minimum untuk menikah (berbeda dari syarat tiap kandidat). */
export const MARRIAGE_MIN_AGE = 18;
/** Usia minimum untuk punya anak setelah menikah. */
export const CHILD_MIN_AGE = 19;
/** Jumlah anak maksimum per kehidupan. */
export const MAX_CHILDREN = 5;
/** Panjang maksimum nama anak yang boleh diisi pemain. */
export const CHILD_NAME_MAX = 16;
/** Tambahan affinity/trust per sekali mendekat. */
export const COURTSHIP_GAIN = 6;
/** Tambahan bonus warisan per latihan anak. */
export const TRAIN_BONUS = { maxHp: 2, maxMana: 1, magicPower: 1, luck: 1 } as const;
/** Batas latihan per anak seumur hidup. */
export const MAX_CHILD_TRAINING = 5;

export function emptyRomance(): RomanceState {
  return { partnerId: null, partnerSince: null, marriedYear: null, courtship: {}, children: [] };
}

/** Kemajuan pendekatan dengan satu kandidat (default nol). */
export function courtshipOf(state: GameState, partnerId: string): CourtshipEntry {
  const found = state.romance?.courtship?.[partnerId];
  return found ?? { affinity: 0, trust: 0, met: false, lastYear: null };
}

export function romancePartner(state: GameState): PartnerDef | undefined {
  return state.romance?.partnerId ? getPartner(state.romance.partnerId) : undefined;
}

export function isMarried(state: GameState): boolean {
  return state.romance?.marriedYear !== null && state.romance?.marriedYear !== undefined;
}

/** Tag sifat pemain untuk cocok/tidak cocok dengan kesukaan kandidat. */
function playerTags(state: GameState): string[] {
  const c = state.character;
  const tags = [`sifat:${c.nature}`, `asal:${c.origin}`];
  if (c.squad) tags.push(`pasukan:${c.squad}`);
  return tags;
}

/** Kandidat menyukai/membenci sifat pemain (untuk chip kartu). */
export function partnerAttitude(
  state: GameState,
  def: PartnerDef,
): { suka: string[]; tidakSuka: string[] } {
  const tags = playerTags(state);
  return {
    suka: def.suka.filter((t) => tags.includes(t)),
    tidakSuka: def.tidakSuka.filter((t) => tags.includes(t)),
  };
}

/** Alasan belum bisa mendekati kandidat, atau null bila boleh. */
export function courtshipLockReason(state: GameState, partnerId: string): string | null {
  if (state.phase !== 'dashboard') return 'Romansa hanya tersedia di fase kehidupan.';
  const def = getPartner(partnerId);
  if (!def) return 'Kandidat tidak dikenal.';
  if (state.romance?.partnerId === partnerId) return `${def.name} sudah menjadi pasanganmu.`;
  if (state.romance?.partnerId) return `Kamu sudah berpasangan dengan ${getPartner(state.romance.partnerId)?.name ?? 'seseorang'}.`;
  if (!def.lokasi.includes(state.world.locationId)) return `${def.name} sedang berada di lokasi lain.`;
  if (courtshipOf(state, partnerId).lastYear === state.actions.year) {
    return `Sudah mendekati ${def.name} tahun ini.`;
  }
  if (state.actions.ap < COURTSHIP_AP_COST) return 'AP tahun ini habis. Akhiri tahun untuk mengisi ulang.';
  if (courtshipOf(state, partnerId).affinity >= ROMANCE_MAX) {
    return `${def.name} sudah sangat dekat; cukup resmikan hubungan.`;
  }
  return null;
}

/** Alasan belum bisa meresmikan hubungan, atau null bila boleh. */
export function partnerLockReason(state: GameState, partnerId: string): string | null {
  if (state.phase !== 'dashboard') return 'Romansa hanya tersedia di fase kehidupan.';
  const def = getPartner(partnerId);
  if (!def) return 'Kandidat tidak dikenal.';
  if (state.romance?.partnerId) return 'Kamu sudah berpasangan.';
  if (state.character.age < def.syarat.minAge) return `Butuh usia minimal ${def.syarat.minAge} tahun.`;
  const entry = courtshipOf(state, partnerId);
  if (entry.affinity < def.syarat.minAffinity) {
    return `Kedekatan kurang (${entry.affinity}/${def.syarat.minAffinity}).`;
  }
  if (entry.trust < def.syarat.minTrust) {
    return `Kepercayaan kurang (${entry.trust}/${def.syarat.minTrust}).`;
  }
  if (!def.lokasi.includes(state.world.locationId)) return `${def.name} tidak ada di tempat ini.`;
  return null;
}

/** Alasan belum bisa menikah, atau null bila boleh. */
export function marriageLockReason(state: GameState): string | null {
  if (state.phase !== 'dashboard') return 'Pernikahan hanya bisa dilakukan di fase kehidupan.';
  if (!state.romance?.partnerId) return 'Belum ada pasangan.';
  if (isMarried(state)) return 'Kamu sudah menikah di kehidupan ini.';
  if (state.character.age < MARRIAGE_MIN_AGE) return `Butuh usia minimal ${MARRIAGE_MIN_AGE} tahun untuk menikah.`;
  if (state.actions.ap < MARRY_AP_COST) return 'AP tahun ini habis. Akhiri tahun untuk mengisi ulang.';
  return null;
}

/** Alasan belum bisa punya anak lagi, atau null bila boleh. */
export function childLockReason(state: GameState): string | null {
  if (state.phase !== 'dashboard') return 'Keluarga hanya bisa bertambah di fase kehidupan.';
  if (!isMarried(state)) return 'Menikah dulu sebelum punya anak.';
  if (state.character.age < CHILD_MIN_AGE) return `Butuh usia minimal ${CHILD_MIN_AGE} tahun.`;
  if ((state.romance?.children.length ?? 0) >= MAX_CHILDREN) return `Sudah mencapai batas ${MAX_CHILDREN} anak.`;
  if (state.actions.ap < 1) return 'AP tahun ini habis. Akhiri tahun untuk mengisi ulang.';
  return null;
}

/** Alasan anak belum bisa dilatih, atau null bila boleh. */
export function childTrainLockReason(state: GameState, childIndex: number): string | null {
  if (state.phase !== 'dashboard') return 'Latihan anak hanya ada di fase kehidupan.';
  const child = state.romance?.children[childIndex];
  if (!child) return 'Anak tidak dikenal.';
  if (child.latihan >= MAX_CHILD_TRAINING) return `${child.name} sudah mencapai batas latihan.`;
  if (child.latihanTahun === state.actions.year) return `${child.name} sudah berlatih tahun ini.`;
  if (state.actions.ap < TRAIN_CHILD_AP_COST) return 'AP tahun ini habis. Akhiri tahun untuk mengisi ulang.';
  return null;
}

function appendJournal(state: GameState, entry: { yang: string; judul: string; teks: string }): GameState {
  const id = `j${state.journalCounter + 1}`;
  const full: JournalEntry = { ...entry, id, usia: state.character.age };
  return { ...state, journal: [...state.journal, full], journalCounter: state.journalCounter + 1 };
}

function setRomance(state: GameState, romance: RomanceState): GameState {
  return { ...state, romance };
}

/** Mendekati kandidat: potong AP, naikkan affinity/trust sesuai kecocokan sifat, catat jurnal. */
export function courtPartner(state: GameState, partnerId: string): GameState {
  if (courtshipLockReason(state, partnerId)) return state;
  const def = getPartner(partnerId)!;
  const entry = courtshipOf(state, partnerId);
  const attitude = partnerAttitude(state, def);
  const affinityGain = COURTSHIP_GAIN + attitude.suka.length * 2 - attitude.tidakSuka.length * 2;
  const trustGain = Math.max(2, Math.round(COURTSHIP_GAIN * 0.5) - attitude.tidakSuka.length);
  const nextEntry: CourtshipEntry = {
    affinity: Math.max(0, Math.min(ROMANCE_MAX, entry.affinity + affinityGain)),
    trust: Math.max(0, Math.min(ROMANCE_MAX, entry.trust + trustGain)),
    met: true,
    lastYear: state.actions.year,
  };
  let next = setRomance(state, {
    ...state.romance,
    courtship: { ...state.romance.courtship, [partnerId]: nextEntry },
  });
  next = {
    ...next,
    actions: {
      ...next.actions,
      ap: next.actions.ap - COURTSHIP_AP_COST,
      happiness: clampHappiness(next.actions.happiness + 2),
    },
  };
  return appendJournal(next, {
    yang: 'Romansa',
    judul: `Mendekati ${def.name}`,
    teks: `Menghabiskan waktu dengan ${def.name} di ${def.peran}. Kedekatan +${affinityGain}, kepercayaan +${trustGain}.`,
  });
}

/** Resmikan pasangan: syarat affinity/trust/usia terpenuhi. */
export function choosePartner(state: GameState, partnerId: string): GameState {
  if (partnerLockReason(state, partnerId)) return state;
  const def = getPartner(partnerId)!;
  let next = setRomance(state, {
    ...state.romance,
    partnerId,
    partnerSince: state.actions.year,
  });
  next = {
    ...next,
    actions: { ...next.actions, happiness: clampHappiness(next.actions.happiness + 6) },
  };
  return appendJournal(next, {
    yang: 'Romansa',
    judul: `Berpasangan dengan ${def.name}`,
    teks: `${def.name} kini menjadi pasangan hidupmu. ${def.kutipan}`,
  });
}

/** Menikah: butuh pasangan resmi dan usia minimum. */
export function marryPartner(state: GameState): GameState {
  if (marriageLockReason(state)) return state;
  const partner = romancePartner(state);
  const partnerName = partner?.name ?? 'pasanganmu';
  let next = setRomance(state, { ...state.romance, marriedYear: state.actions.year });
  next = {
    ...next,
    actions: {
      ...next.actions,
      ap: next.actions.ap - MARRY_AP_COST,
      happiness: clampHappiness(next.actions.happiness + 10),
    },
  };
  next = appendJournal(next, {
    yang: 'Keluarga',
    judul: `Menikah dengan ${partnerName}`,
    teks: `Pernikahan kecil digelar di ${state.world.locationId}. ${state.character.name} dan ${partnerName} resmi menjadi suami-istri.`,
  });
  // Varian berat: pernikahan memberi warisan tambahan kecil berupa reputasi keluarga.
  next = {
    ...next,
    character: { ...next.character, stats: { ...next.character.stats, reputation: next.character.stats.reputation + 2 } },
  };
  return next;
}

const CHILD_NAMES = [
  'Aria',
  'Elio',
  'Kira',
  'Navi',
  'Rowan',
  'Sena',
  'Tirta',
  'Vela',
  'Yura',
  'Zeva',
];

/** Nama cadangan (deterministik dari id pasangan + jumlah anak) bila pemain tidak mengisi nama. */
export function childNameFor(partnerId: string, index: number): string {
  const seed = partnerId.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return CHILD_NAMES[(seed + index * 3) % CHILD_NAMES.length] ?? 'Anak';
}

/** Bersihkan nama anak dari input pemain: rapikan spasi, potong ke CHILD_NAME_MAX, fallback ke nama cadangan. */
export function sanitizeChildName(raw: string | undefined, partnerId: string, index: number): string {
  const trimmed = (raw ?? '').replace(/\s+/g, ' ').trim().slice(0, CHILD_NAME_MAX);
  return trimmed.length > 0 ? trimmed : childNameFor(partnerId, index);
}

/** Alasan nama anak ditolak (null bila diterima). */
export function childNameError(raw: string | undefined): string | null {
  const trimmed = (raw ?? '').trim();
  if (trimmed.length === 0) return null;
  if (trimmed.length > CHILD_NAME_MAX) return `Nama anak maksimal ${CHILD_NAME_MAX} huruf.`;
  if (!/^[\p{L}\p{N} '\-.]+$/u.test(trimmed)) return 'Nama anak hanya boleh huruf, angka, spasi, titik, dan tanda hubung.';
  return null;
}

/** Sifat turunan dari pasangan. */
function childSifat(def: PartnerDef): string {
  const primary = def.suka[0]?.replace('sifat:', '') ?? 'tenang';
  return `Sifat ${primary} dari ${def.name}`;
}

/** Bonus warisan anak = bonus pasangan + latihan × TRAIN_BONUS. */
export function childBonus(def: PartnerDef, latihan: number): ChildRecord['bonus'] {
  const t = Math.max(0, Math.min(MAX_CHILD_TRAINING, latihan));
  return {
    maxHp: def.warisanAnak.maxHp + TRAIN_BONUS.maxHp * t,
    maxMana: def.warisanAnak.maxMana + TRAIN_BONUS.maxMana * t,
    magicPower: def.warisanAnak.magicPower + TRAIN_BONUS.magicPower * t,
    luck: def.warisanAnak.luck + TRAIN_BONUS.luck * t,
  };
}

/** Ringkasan bonus anak untuk chip dan jurnal. */
export function childBonusLabel(bonus: ChildRecord['bonus']): string {
  const parts: string[] = [];
  if (bonus.maxHp) parts.push(`+${bonus.maxHp} HP`);
  if (bonus.maxMana) parts.push(`+${bonus.maxMana} Mana`);
  if (bonus.magicPower) parts.push(`+${bonus.magicPower} Magic`);
  if (bonus.luck) parts.push(`+${bonus.luck} Luck`);
  return parts.length > 0 ? parts.join(', ') : 'Belum ada warisan';
}

/** Lahirkan anak: nama dari pemain (atau cadangan), warisan dari pasangan, catat jurnal. */
export function haveChild(state: GameState, rawName?: string): GameState {
  if (childLockReason(state)) return state;
  const def = romancePartner(state);
  if (!def) return state;
  const index = state.romance.children.length;
  const name = sanitizeChildName(rawName, def.id, index);
  const child: ChildRecord = {
    id: `${def.id}-anak-${index + 1}`,
    name,
    bornYear: state.actions.year,
    bonus: childBonus(def, 0),
    warisan: def.warisanNama,
    latihan: 0,
    latihanTahun: null,
    sifat: childSifat(def),
  };
  let next = setRomance(state, { ...state.romance, children: [...state.romance.children, child] });
  next = {
    ...next,
    actions: {
      ...next.actions,
      ap: next.actions.ap - 1,
      happiness: clampHappiness(next.actions.happiness + 8),
    },
  };
  return appendJournal(next, {
    yang: 'Keluarga',
    judul: `Anak Baru: ${name}`,
    teks: `${state.character.name} dan ${def.name} menyambut ${name} pada Tahun ${state.actions.year}. ${child.sifat}; warisan keluarga: ${def.warisanNama}.`,
  });
}

/** Latih satu anak: potong AP, tambah bonus warisannya, catat jurnal. */
export function trainChild(state: GameState, childIndex: number): GameState {
  if (childTrainLockReason(state, childIndex)) return state;
  const def = romancePartner(state);
  if (!def) return state;
  const child = state.romance.children[childIndex]!;
  const latihan = child.latihan + 1;
  const updated: ChildRecord = {
    ...child,
    latihan,
    latihanTahun: state.actions.year,
    bonus: childBonus(def, latihan),
  };
  const children = state.romance.children.map((c, i) => (i === childIndex ? updated : c));
  let next = setRomance(state, { ...state.romance, children });
  next = {
    ...next,
    actions: {
      ...next.actions,
      ap: next.actions.ap - TRAIN_CHILD_AP_COST,
      happiness: clampHappiness(next.actions.happiness + 3),
    },
  };
  return appendJournal(next, {
    yang: 'Keluarga',
    judul: `Melatih ${child.name}`,
    teks: `${child.name} berlatih bersama ${state.character.name}. Warisan anak kini ${childBonusLabel(updated.bonus)} (latihan ${latihan}/${MAX_CHILD_TRAINING}).`,
  });
}

/** Efek tahunan dari keluarga: pasangan menambah kebahagiaan tiap Akhiri Tahun. */
export function romanceYearlyEffects(state: GameState): EffectMap {
  if (!state.romance?.partnerId) return {};
  return { exp: 6 };
}

/** Jumlah kebahagiaan tambahan tiap Akhiri Tahun dari pasangan & anak. */
export function romanceYearlyHappiness(state: GameState): number {
  if (!state.romance?.partnerId) return 0;
  const married = isMarried(state) ? 2 : 1;
  return married + (state.romance.children.length ?? 0);
}

/** Ringkasan kehidupan romansa untuk epilog & pohon keluarga. */
export interface RomanceSummary {
  partnerName: string | null;
  married: boolean;
  children: ChildRecord[];
  totalChildBonus: { maxHp: number; maxMana: number; magicPower: number; luck: number };
}

export function summarizeRomance(state: GameState): RomanceSummary {
  const partner = romancePartner(state);
  const children = state.romance?.children ?? [];
  const total = children.reduce(
    (acc, c) => ({
      maxHp: acc.maxHp + c.bonus.maxHp,
      maxMana: acc.maxMana + c.bonus.maxMana,
      magicPower: acc.magicPower + c.bonus.magicPower,
      luck: acc.luck + c.bonus.luck,
    }),
    { maxHp: 0, maxMana: 0, magicPower: 0, luck: 0 },
  );
  return {
    partnerName: partner?.name ?? null,
    married: isMarried(state),
    children,
    totalChildBonus: total,
  };
}

/** Kandidat yang punya satu kesempatan mendekat pada tahun ini (untuk label UI). */
export function partnerAvailableThisYear(state: GameState, partnerId: string): boolean {
  return courtshipOf(state, partnerId).lastYear === state.actions.year;
}

/** Semua kandidat pasangan untuk panel. */
export function partnerList(): PartnerDef[] {
  return PARTNERS;
}

/** Total bonus warisan seluruh anak (dipakai generasi berikutnya). */
export function totalChildBonus(state: GameState): { maxHp: number; maxMana: number; magicPower: number; luck: number } {
  return summarizeRomance(state).totalChildBonus;
}

/** Ringkasan efek latihan anak untuk UI (sebelum diterapkan). */
export function trainPreview(bonus: ChildRecord['bonus']): string[] {
  return formatEffectSummary({
    maxHp: bonus.maxHp,
    maxMana: bonus.maxMana,
    magicPower: bonus.magicPower,
    luck: bonus.luck,
  });
}
