// Tahap 21: tabel peluang Upacara Takdir ("Peluang Takdir") — fungsi murni yang
// mengubah bobot data atribut, sifat, dan asal keluarga menjadi persentase tampilan.

import { ATTRIBUTES, NATURES, ORIGINS, RARITY_LABELS } from '../data';
import type { Rarity } from '../types/game';
import { ORIGIN_RARITY, type DestinyKey } from './destiny';

export const ODDS_RARITIES: Rarity[] = ['umum', 'tidak-biasa', 'langka', 'epik', 'legendaris', 'mitos'];

export interface OddsEntry {
  id: string;
  name: string;
  rarity: Rarity;
  /** Bobot mentah (untuk Asal Keluarga yang seragam, tiap asal berbobot 1). */
  weight: number;
  /** Peluang dalam persen (0..100), sudah dihitung dari bobot / total bobot. */
  chance: number;
}

export interface OddsRarityTotal {
  rarity: Rarity;
  label: string;
  chance: number;
  count: number;
}

export interface OddsTable {
  key: DestinyKey;
  title: string;
  entries: OddsEntry[];
  rarityTotals: OddsRarityTotal[];
}

const TABLE_TITLE: Record<DestinyKey, string> = {
  attribute: 'Grimoire (Atribut)',
  nature: 'Sifat',
  origin: 'Asal Keluarga',
};

function buildEntries(raw: { id: string; name: string; rarity: Rarity; weight: number }[]): OddsEntry[] {
  const total = raw.reduce((sum, item) => sum + Math.max(0, item.weight), 0);
  return raw.map((item) => ({
    id: item.id,
    name: item.name,
    rarity: item.rarity,
    weight: item.weight,
    chance: total > 0 ? (Math.max(0, item.weight) / total) * 100 : 0,
  }));
}

/** Tabel peluang untuk satu slot Takdir, terurut dari peluang terbesar. */
export function oddsTable(key: DestinyKey): OddsTable {
  let entries: OddsEntry[];
  if (key === 'attribute') {
    entries = buildEntries(ATTRIBUTES.map((a) => ({ id: a.id, name: a.name, rarity: a.rarity, weight: a.weight })));
  } else if (key === 'nature') {
    entries = buildEntries(NATURES.map((n) => ({ id: n.id, name: n.name, rarity: n.rarity, weight: n.weight })));
  } else {
    entries = buildEntries(
      ORIGINS.map((o) => ({ id: o.id, name: o.name, rarity: ORIGIN_RARITY[o.id] ?? 'umum', weight: 1 })),
    );
  }
  entries.sort((a, b) => b.chance - a.chance || a.name.localeCompare(b.name));

  const rarityTotals: OddsRarityTotal[] = [];
  for (const rarity of ODDS_RARITIES) {
    const group = entries.filter((entry) => entry.rarity === rarity);
    if (group.length === 0) continue;
    rarityTotals.push({
      rarity,
      label: RARITY_LABELS[rarity],
      chance: group.reduce((sum, entry) => sum + entry.chance, 0),
      count: group.length,
    });
  }
  return { key, title: TABLE_TITLE[key], entries, rarityTotals };
}

/** Ketiga tabel peluang (Grimoire, Sifat, Asal Keluarga). */
export function oddsTables(): OddsTable[] {
  return (['attribute', 'nature', 'origin'] as DestinyKey[]).map(oddsTable);
}

/** Saring entri tabel berdasarkan kelangkaan; `'semua'` mengembalikan semuanya. */
export function filterOdds(entries: OddsEntry[], rarity: Rarity | 'semua'): OddsEntry[] {
  if (rarity === 'semua') return entries;
  return entries.filter((entry) => entry.rarity === rarity);
}

/**
 * Format persentase ala layar peluang BitGrimoire: 1 angka desimal untuk >= 10%,
 * 2 desimal untuk >= 1%, dan 3 desimal untuk peluang kecil. Koma desimal gaya Indonesia.
 */
export function formatOddsChance(chance: number): string {
  const value = Number.isFinite(chance) ? Math.max(0, chance) : 0;
  const digits = value >= 10 ? 1 : value >= 1 ? 2 : 3;
  const text = value.toFixed(digits).replace(/\.?0+$/, '');
  return `${text.replace('.', ',')}%`;
}
