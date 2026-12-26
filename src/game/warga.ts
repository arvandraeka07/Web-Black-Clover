// Tahap 13: warga sekitar (8 peran NPC: anak, bangsawan, guru, pedagang, pengelana, penjaga, tabib, tetua).
// Satu warga per peran bisa ditemui sekali per tahun di lokasi tertentu (biaya 1 AP, hadiah kecil).
// Aset: npc/{role}/potret.png + npc/{role}/idle.png. Semua fungsi murni.

import type { EffectMap, GameState, JournalEntry } from '../types/game';
import { applyEffects } from './events';
import { formatEffectSummary } from './progression';

export type WargaRole = 'anak' | 'bangsawan' | 'guru' | 'pedagang' | 'pengelana' | 'penjaga' | 'tabib' | 'tetua';

export interface WargaDef {
  role: WargaRole;
  name: string;
  title: string;
  deskripsi: string;
  efek: EffectMap;
  /** Clover tambahan (opsional). */
  clovers?: number;
  /** Perubahan kebahagiaan (opsional). */
  happiness?: number;
  lokasi: string[];
}

export const WARGA: WargaDef[] = [
  {
    role: 'tetua',
    name: 'Tetua Desa',
    title: 'Penjaga Cerita',
    deskripsi: 'Duduk di bangku kayu depan rumah; hafal semua legenda Clover dan senang menceritakannya.',
    efek: { exp: 18 },
    lokasi: ['hage', 'ibu-kota'],
  },
  {
    role: 'anak',
    name: 'Anak-Anak Desa',
    title: 'Teman Bermain',
    deskripsi: 'Berlarian di ladang dan gang; mengajak bermain sambil belajar hal kecil yang berguna.',
    efek: { exp: 8 },
    happiness: 6,
    lokasi: ['hage', 'akademi', 'markas-black-bulls'],
  },
  {
    role: 'tabib',
    name: 'Tabib Desa',
    title: 'Penyembuh',
    deskripsi: 'Meracik ramuan dari daun hutan; merawat luka dan memulihkan tenaga tanpa biaya.',
    efek: { hp: 25 },
    lokasi: ['hage', 'ibu-kota', 'pelabuhan-raque'],
  },
  {
    role: 'guru',
    name: 'Guru Akademi',
    title: 'Pengajar Sihir',
    deskripsi: 'Memberi pelajaran singkat tentang teori mana dan kendali sihir.',
    efek: { exp: 22, intelligence: 1 },
    lokasi: ['akademi', 'menara-grimoire'],
  },
  {
    role: 'penjaga',
    name: 'Penjaga Gerbang',
    title: 'Ksatria Jaga',
    deskripsi: 'Berjaga di pos perbatasan; berbagi pengalaman lapangan dengan siapa pun yang mau mendengar.',
    efek: { reputation: 1, exp: 10 },
    lokasi: ['markas-black-bulls', 'markas-golden-dawn', 'benteng-diamond', 'kuil-bawah-laut', 'dungeon-bawah-tanah'],
  },
  {
    role: 'pedagang',
    name: 'Pedagang Keliling',
    title: 'Tukang Tawar',
    deskripsi: 'Membongkar dagangan di gerobak; membayar jasa kecil dengan koin Yul.',
    efek: { yul: 18 },
    lokasi: ['hage', 'ibu-kota', 'pelabuhan-raque'],
  },
  {
    role: 'pengelana',
    name: 'Pengelana',
    title: 'Tamu dari Jauh',
    deskripsi: 'Singgah sebentar sambil berbagi kabar dari kerajaan lain.',
    efek: { exp: 14, luck: 1 },
    lokasi: ['menara-grimoire', 'reruntuhan-kuno', 'pelabuhan-raque', 'istana-heart', 'istana-spade', 'hutan-penyihir'],
  },
  {
    role: 'bangsawan',
    name: 'Bangsawan Clover',
    title: 'Tuan Tanah',
    deskripsi: 'Berbincang soal politik kerajaan; menghargai sopan santun dan senang memberi hadiah kecil.',
    efek: { reputation: 2 },
    clovers: 1,
    lokasi: ['ibu-kota', 'istana-heart', 'istana-spade'],
  },
];

export const HARGA_WARGA_AP = 1;

export function getWarga(role: string): WargaDef | undefined {
  return WARGA.find((w) => w.role === role);
}

/** Warga yang ada di lokasi ini. */
export function wargaForLocation(locationId: string): WargaDef[] {
  return WARGA.filter((w) => w.lokasi.includes(locationId));
}

export function wargaFlagKey(role: WargaRole): string {
  return `warga_${role}_tahun`;
}

/** Apakah warga ini sudah ditemui pada tahun berjalan. */
export function wargaMetThisYear(state: GameState, role: WargaRole): boolean {
  return state.flags[wargaFlagKey(role)] === state.actions.year;
}

/** Alasan warga belum bisa ditemui, atau null bila boleh. */
export function wargaLockReason(state: GameState, role: string): string | null {
  const def = getWarga(role);
  if (!def) return 'Warga tidak dikenal.';
  if (state.phase !== 'dashboard') return 'Warga hanya bisa ditemui di fase kehidupan.';
  if (!def.lokasi.includes(state.world.locationId)) return `${def.name} tidak ada di tempat ini.`;
  if (wargaMetThisYear(state, def.role)) return `${def.name} sudah ditemui tahun ini.`;
  if (state.actions.ap < HARGA_WARGA_AP) return 'AP tahun ini habis. Akhiri tahun untuk mengisi ulang.';
  return null;
}

function appendJournal(state: GameState, entry: { yang: string; judul: string; teks: string }): GameState {
  const id = `j${state.journalCounter + 1}`;
  const full: JournalEntry = { ...entry, id, usia: state.character.age };
  return { ...state, journal: [...state.journal, full], journalCounter: state.journalCounter + 1 };
}

/** Ringkasan hadiah warga untuk chip di UI. */
export function describeWargaEffects(def: WargaDef): string[] {
  const out = formatEffectSummary(def.efek);
  if (typeof def.happiness === 'number' && def.happiness !== 0) out.push(`Kebahagiaan +${def.happiness}`);
  if (def.clovers) out.push(`Clover +${def.clovers}`);
  return out;
}

/** Temui warga: potong 1 AP, terapkan efek, tandai sudah ditemui tahun ini, catat di jurnal. */
export function meetWarga(state: GameState, role: string): GameState {
  if (wargaLockReason(state, role)) return state;
  const def = getWarga(role)!;
  const applied = applyEffects(state.character, def.efek);
  const summary = describeWargaEffects(def);
  let next: GameState = {
    ...state,
    character: applied.levelResult.character,
    flags: { ...state.flags, [wargaFlagKey(def.role)]: state.actions.year },
    actions: {
      ...state.actions,
      ap: state.actions.ap - HARGA_WARGA_AP,
      clovers: Math.max(0, state.actions.clovers + (def.clovers ?? 0)),
      happiness: Math.max(0, Math.min(100, Math.round(state.actions.happiness + (def.happiness ?? 0)))),
    },
  };
  for (const lv of applied.levelResult.levelsGained) {
    next = appendJournal(next, {
      yang: 'Pencapaian',
      judul: `Level ${lv}`,
      teks: `${next.character.name} mencapai Level ${lv} dan mendapat 3 poin atribut serta 1 poin skill.`,
    });
  }
  return appendJournal(next, {
    yang: 'Warga',
    judul: `${def.name} — ${def.title}`,
    teks: `Menemui ${def.name} di ${state.world.locationId}: ${summary.join(', ') || 'tidak ada perubahan'}.`,
  });
}
