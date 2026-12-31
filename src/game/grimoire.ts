// Tahap 13: jenis grimoire khusus (kegelapan, kosong, kuno, roh, suci) — diundi saat
// grimoire dibuka dan memberi efek pasif berbeda. Aset: grimoires/lainnya/{jenis}.png.

import type { GrimoireJenis } from '../types/game';
import { weightedIndex } from './rng';

export interface GrimoireJenisCombat {
  /** Pengali Magic Power di pertarungan (mis. 1.12). */
  magicPowerMult?: number;
  /** Tambahan Max Mana. */
  maxMana?: number;
  /** Tambahan Defense. */
  defense?: number;
  /** Tambahan Luck. */
  luck?: number;
}

export interface GrimoireJenisInfo {
  id: GrimoireJenis;
  label: string;
  deskripsi: string;
  efek: string;
  /** Bobot undian saat grimoire dibuka (total 100). */
  bobot: number;
  combat: GrimoireJenisCombat;
  expMult?: number;
}

export const GRIMOIRE_JENIS_INFO: Record<GrimoireJenis, GrimoireJenisInfo> = {
  biasa: {
    id: 'biasa',
    label: 'Grimoire Biasa',
    deskripsi: 'Grimoire tiga/empat daun yang mengikuti atribut sihir pemiliknya tanpa efek khusus.',
    efek: 'Tanpa bonus tambahan.',
    bobot: 70,
    combat: {},
  },
  kegelapan: {
    id: 'kegelapan',
    label: 'Grimoire Kegelapan',
    deskripsi: 'Sampul hitam berasap yang menyerap cahaya di sekitarnya. Sihir pemiliknya terasa lebih pekat dan menekan.',
    efek: '+12% Magic Power di pertarungan.',
    bobot: 7,
    combat: { magicPowerMult: 1.12 },
  },
  kosong: {
    id: 'kosong',
    label: 'Grimoire Kosong',
    deskripsi: 'Halaman-halamannya tampak polos, tetapi menyimpan cadangan mana luas yang siap dipakai kapan saja.',
    efek: '+20 Max Mana di pertarungan.',
    bobot: 7,
    combat: { maxMana: 20 },
  },
  kuno: {
    id: 'kuno',
    label: 'Grimoire Kuno',
    deskripsi: 'Sampul batu berukir bahasa yang sudah dilupakan. Setiap lembarannya mempercepat pembelajaran pemiliknya.',
    efek: '+15% EXP dari aktivitas dan misi.',
    bobot: 5,
    combat: {},
    expMult: 1.15,
  },
  roh: {
    id: 'roh',
    label: 'Grimoire Roh',
    deskripsi: 'Daun-daunnya bergetar seperti ditiup angin tak terlihat; konon dijaga roh hutan kecil.',
    efek: '+10 Max Mana & +2 Luck di pertarungan.',
    bobot: 5,
    combat: { maxMana: 10, luck: 2 },
  },
  suci: {
    id: 'suci',
    label: 'Grimoire Suci',
    deskripsi: 'Bingkai peraknya memancarkan kehangatan lembut yang melindungi pemiliknya dari bahaya.',
    efek: '+3 Defense & +2 Luck di pertarungan.',
    bobot: 6,
    combat: { defense: 3, luck: 2 },
  },
  // Tahap 39 (v33): jenis lanjutan yang tidak diundi, hanya diperoleh lewat Ritual Grimoire Khusus.
  iblis: {
    id: 'iblis',
    label: 'Grimoire Iblis',
    deskripsi: 'Sampul hitam kemerahan dengan aura iblis yang berdenyut. Sihir pemiliknya membesar dan menekan lawan.',
    efek: '+25% Magic Power & +15 Max Mana di pertarungan.',
    bobot: 0,
    combat: { magicPowerMult: 1.25, maxMana: 15 },
  },
  sejati: {
    id: 'sejati',
    label: 'Grimoire Sejati',
    deskripsi: 'Lembaran grimoire menyatu sempurna dengan inti sihir pemiliknya, mewujudkan "True Magic".',
    efek: '+20% Magic Power, +10 Max Mana, & +10% EXP dari aktivitas dan misi.',
    bobot: 0,
    combat: { magicPowerMult: 1.2, maxMana: 10 },
    expMult: 1.1,
  },
  'anti-sihir': {
    id: 'anti-sihir',
    label: 'Grimoire Semanggi Lima Daun',
    deskripsi: 'Grimoire lima daun berisi iblis Anti-Sihir. Tubuh pemiliknya tegar dan keberuntungannya tajam.',
    efek: '+6 Defense & +8 Luck di pertarungan.',
    bobot: 0,
    combat: { defense: 6, luck: 8 },
  },
};

export const GRIMOIRE_JENIS_ORDER: GrimoireJenis[] = ['biasa', 'kegelapan', 'kosong', 'kuno', 'roh', 'suci'];

/** Info jenis grimoire; nilai kosong/tidak dikenal dianggap `biasa`. */
export function grimoireJenisInfo(jenis?: string): GrimoireJenisInfo {
  if (jenis && jenis in GRIMOIRE_JENIS_INFO) return GRIMOIRE_JENIS_INFO[jenis as GrimoireJenis];
  return GRIMOIRE_JENIS_INFO.biasa;
}

/** Undi jenis grimoire secara deterministik saat grimoire dibuka (tanpa Math.random). */
export function rollGrimoireJenis(rngState: number): { jenis: GrimoireJenis; rngState: number } {
  const step = weightedIndex(
    rngState,
    GRIMOIRE_JENIS_ORDER.map((id) => GRIMOIRE_JENIS_INFO[id].bobot),
  );
  return { jenis: GRIMOIRE_JENIS_ORDER[step.value] ?? 'biasa', rngState: step.state };
}

/** Pengali EXP dari jenis grimoire (kuno 1.15, lainnya 1). */
export function grimoireExpMult(jenis?: string): number {
  return grimoireJenisInfo(jenis).expMult ?? 1;
}

/** Terapkan bonus tempur grimoire ke angka dasar combatant. */
export function applyGrimoireCombatBonus(
  base: { magicPower: number; maxMana: number; mana: number; defense: number; luck: number },
  jenis?: string,
): { magicPower: number; maxMana: number; mana: number; defense: number; luck: number } {
  const c = grimoireJenisInfo(jenis).combat;
  const maxMana = base.maxMana + (c.maxMana ?? 0);
  return {
    magicPower: c.magicPowerMult ? Math.round(base.magicPower * c.magicPowerMult) : base.magicPower,
    maxMana,
    mana: Math.min(maxMana, base.mana + (c.maxMana ?? 0)),
    defense: base.defense + (c.defense ?? 0),
    luck: base.luck + (c.luck ?? 0),
  };
}
