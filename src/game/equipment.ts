// Tahap 13 (save v15): sistem perlengkapan — 36 senjata (6 jenis × 6 kelangkaan) dan
// 18 perlengkapan (zirah/sepatu/jimat × 6 kelangkaan). Semua fungsi murni.
// Memakai aset senjata/{jenis}/{kelangkaan}.png & perlengkapan/{jenis}/{kelangkaan}.png.

import { equipmentAssetKey } from '../art/assets';
import type { EffectMap, EquipmentDef, EquipmentSlot, EquipmentState, GameState, JournalEntry, Rarity } from '../types/game';
import { applyStatEffects, formatEffectSummary } from './progression';

export interface RarityTier {
  id: Rarity;
  label: string;
  /** Pengali efek stat. */
  mult: number;
  /** Pengali harga Yul. */
  costMult: number;
}

export const RARITY_TIERS: RarityTier[] = [
  { id: 'umum', label: 'Umum', mult: 1, costMult: 1 },
  { id: 'tidak-biasa', label: 'Tidak Biasa', mult: 1.25, costMult: 1.6 },
  { id: 'langka', label: 'Langka', mult: 1.55, costMult: 2.4 },
  { id: 'epik', label: 'Epik', mult: 1.9, costMult: 3.6 },
  { id: 'legendaris', label: 'Legendaris', mult: 2.3, costMult: 5.2 },
  { id: 'mitos', label: 'Mitos', mult: 2.8, costMult: 7.5 },
];

export interface EquipmentKind {
  id: string;
  name: string;
  slot: EquipmentSlot;
  /** Efek dasar (sebelum dikali kelangkaan). */
  base: EffectMap;
  baseCost: number;
  deskripsi: string;
}

export const WEAPON_KINDS: EquipmentKind[] = [
  { id: 'sword', name: 'Pedang', slot: 'weapon', base: { strength: 4 }, baseCost: 80, deskripsi: 'Bilah lurus seimbang untuk serangan fisik.' },
  { id: 'dagger', name: 'Belati', slot: 'weapon', base: { speed: 3, luck: 1 }, baseCost: 80, deskripsi: 'Ringan dan cepat; mengasah kelincahan pemakainya.' },
  { id: 'hammer', name: 'Palu Perang', slot: 'weapon', base: { strength: 5 }, baseCost: 80, deskripsi: 'Berat di ujung; hantaman fisiknya paling kuat.' },
  { id: 'spear', name: 'Tombak', slot: 'weapon', base: { strength: 3, speed: 1 }, baseCost: 80, deskripsi: 'Jangkauan panjang dengan keseimbangan serang dan gerak.' },
  { id: 'staff', name: 'Tongkat Sihir', slot: 'weapon', base: { magicPower: 4 }, baseCost: 80, deskripsi: 'Saluran mana untuk memperkuat sihir.' },
  { id: 'wand', name: 'Tongkat Peri', slot: 'weapon', base: { magicPower: 3, maxMana: 6 }, baseCost: 80, deskripsi: 'Halus dan ringan; menambah cadangan mana.' },
];

export const ARMOR_KINDS: EquipmentKind[] = [
  { id: 'zirah', name: 'Zirah', slot: 'zirah', base: { defense: 5, maxHp: 8 }, baseCost: 60, deskripsi: 'Pelindung tubuh; menambah pertahanan dan ketahanan.' },
  { id: 'sepatu', name: 'Sepatu', slot: 'sepatu', base: { speed: 4, luck: 1 }, baseCost: 60, deskripsi: 'Melindungi kaki dan mempercepat gerak.' },
  { id: 'jimat', name: 'Jimat', slot: 'jimat', base: { luck: 3, intelligence: 2, maxMana: 5 }, baseCost: 60, deskripsi: 'Batu keberuntungan; menajamkan pikiran dan keberuntungan.' },
];

export const EQUIPMENT_KINDS: EquipmentKind[] = [...WEAPON_KINDS, ...ARMOR_KINDS];

export const EQUIPMENT_SLOT_LABELS: Record<EquipmentSlot, string> = {
  weapon: 'Senjata',
  zirah: 'Zirah',
  sepatu: 'Sepatu',
  jimat: 'Jimat',
};

export const EQUIPMENT_SLOTS: EquipmentSlot[] = ['weapon', 'zirah', 'sepatu', 'jimat'];

function scaleEffects(base: EffectMap, mult: number): EffectMap {
  const out: EffectMap = {};
  for (const [key, value] of Object.entries(base) as [keyof EffectMap, number | undefined][]) {
    if (typeof value !== 'number' || value === 0) continue;
    out[key] = Math.max(1, Math.round(value * mult));
  }
  return out;
}

function buildEquipment(): EquipmentDef[] {
  const defs: EquipmentDef[] = [];
  for (const kind of EQUIPMENT_KINDS) {
    for (const tier of RARITY_TIERS) {
      const id = `${kind.id}-${tier.id}`;
      defs.push({
        id,
        name: `${kind.name} ${tier.label}`,
        slot: kind.slot,
        kind: kind.id,
        rarity: tier.id,
        rarityLabel: tier.label,
        cost: Math.round(kind.baseCost * tier.costMult),
        effects: scaleEffects(kind.base, tier.mult),
        assetKey: equipmentAssetKey(kind.slot, kind.id, tier.id) ?? '',
        deskripsi: kind.deskripsi,
      });
    }
  }
  return defs;
}

/** Seluruh 54 perlengkapan (36 senjata + 18 zirah/sepatu/jimat). */
export const EQUIPMENT: EquipmentDef[] = buildEquipment();

export function getEquipmentDef(id: string): EquipmentDef | undefined {
  return EQUIPMENT.find((e) => e.id === id);
}

export function equipmentBySlot(slot: EquipmentSlot): EquipmentDef[] {
  return EQUIPMENT.filter((e) => e.slot === slot);
}

export function emptyEquipment(): EquipmentState {
  return { weapon: null, zirah: null, sepatu: null, jimat: null };
}

function appendJournal(state: GameState, entry: { yang: string; judul: string; teks: string }): GameState {
  const id = `j${state.journalCounter + 1}`;
  const full: JournalEntry = { ...entry, id, usia: state.character.age };
  return { ...state, journal: [...state.journal, full], journalCounter: state.journalCounter + 1 };
}

/** Alasan belum bisa membeli perlengkapan, atau null bila boleh. */
export function equipmentBuyLockReason(state: GameState, id: string): string | null {
  const def = getEquipmentDef(id);
  if (!def) return 'Perlengkapan tidak dikenal.';
  if (state.phase !== 'dashboard') return 'Perlengkapan hanya bisa dibeli di fase kehidupan.';
  if ((state.actions.ownedEquipment ?? []).includes(id)) return 'Sudah dimiliki.';
  const yul = state.character.stats.yul;
  if (yul < def.cost) return `Yul kurang ${def.cost - yul}. Butuh ${def.cost} Yul.`;
  return null;
}

/** Beli perlengkapan dengan Yul (belum otomatis dipakai). */
export function buyEquipment(state: GameState, id: string): GameState {
  if (equipmentBuyLockReason(state, id)) return state;
  const def = getEquipmentDef(id)!;
  const next: GameState = {
    ...state,
    character: {
      ...state.character,
      stats: applyStatEffects(state.character.stats, { yul: -def.cost }),
    },
    actions: {
      ...state.actions,
      ownedEquipment: [...(state.actions.ownedEquipment ?? []), id],
    },
  };
  return appendJournal(next, {
    yang: 'Peralatan',
    judul: def.name,
    teks: `Membeli ${def.name} (${def.cost} Yul) sebagai ${EQUIPMENT_SLOT_LABELS[def.slot]}.`,
  });
}

/** Alasan belum bisa memakai perlengkapan, atau null bila boleh. */
export function equipLockReason(state: GameState, id: string): string | null {
  const def = getEquipmentDef(id);
  if (!def) return 'Perlengkapan tidak dikenal.';
  if (state.phase !== 'dashboard') return 'Perlengkapan hanya bisa dipakai di fase kehidupan.';
  if (!(state.actions.ownedEquipment ?? []).includes(id)) return 'Belum dimiliki.';
  if (state.actions.equipment?.[def.slot] === id) return 'Sedang dipakai.';
  return null;
}

/** Pakai perlengkapan: efek perlengkapan lama di slot yang sama dilepas, efek baru ditambahkan. */
export function equipItem(state: GameState, id: string): GameState {
  if (equipLockReason(state, id)) return state;
  const def = getEquipmentDef(id)!;
  const current = emptyEquipment();
  const eq: EquipmentState = { ...current, ...(state.actions.equipment ?? {}) };
  const oldId = eq[def.slot];
  const oldDef = oldId ? getEquipmentDef(oldId) : undefined;
  let stats = state.character.stats;
  if (oldDef) {
    const negated: EffectMap = {};
    for (const [k, v] of Object.entries(oldDef.effects) as [keyof EffectMap, number | undefined][]) {
      if (typeof v === 'number') negated[k] = -v;
    }
    stats = applyStatEffects(stats, negated);
  }
  stats = applyStatEffects(stats, def.effects);
  const next: GameState = {
    ...state,
    character: { ...state.character, stats },
    actions: { ...state.actions, equipment: { ...eq, [def.slot]: id } },
  };
  const summary = formatEffectSummary(def.effects).join(', ');
  return appendJournal(next, {
    yang: 'Peralatan',
    judul: `Pakai ${def.name}`,
    teks: `${state.character.name} memakai ${def.name}${summary ? ` (${summary})` : ''}.`,
  });
}

/** Lepas perlengkapan pada satu slot; efeknya dikurangi dari statistik. */
export function unequipSlot(state: GameState, slot: EquipmentSlot): GameState {
  if (state.phase !== 'dashboard') return state;
  const eq: EquipmentState = { ...emptyEquipment(), ...(state.actions.equipment ?? {}) };
  const oldId = eq[slot];
  if (!oldId) return state;
  const def = getEquipmentDef(oldId);
  let stats = state.character.stats;
  if (def) {
    const negated: EffectMap = {};
    for (const [k, v] of Object.entries(def.effects) as [keyof EffectMap, number | undefined][]) {
      if (typeof v === 'number') negated[k] = -v;
    }
    stats = applyStatEffects(stats, negated);
  }
  const next: GameState = {
    ...state,
    character: { ...state.character, stats },
    actions: { ...state.actions, equipment: { ...eq, [slot]: null } },
  };
  return appendJournal(next, {
    yang: 'Peralatan',
    judul: `Lepas ${def?.name ?? oldId}`,
    teks: `${state.character.name} melepas ${def?.name ?? oldId} dari slot ${EQUIPMENT_SLOT_LABELS[slot]}.`,
  });
}

/** Harga jual perlengkapan: setengah harga beli (dibulatkan ke bawah). */
export function equipmentSellValue(def: EquipmentDef): number {
  return Math.max(1, Math.floor(def.cost / 2));
}

export function equipmentSellLockReason(state: GameState, id: string): string | null {
  const def = getEquipmentDef(id);
  if (!def) return 'Perlengkapan tidak dikenal.';
  if (state.phase !== 'dashboard') return 'Perlengkapan hanya bisa dijual di fase kehidupan.';
  if (!(state.actions.ownedEquipment ?? []).includes(id)) return 'Belum dimiliki.';
  if (state.actions.equipment?.[def.slot] === id) return 'Sedang dipakai — lepas dulu sebelum dijual.';
  return null;
}

/** Jual perlengkapan yang tidak sedang dipakai; Yul kembali setengah harga beli. */
export function sellEquipment(state: GameState, id: string): GameState {
  if (equipmentSellLockReason(state, id)) return state;
  const def = getEquipmentDef(id)!;
  const refund = equipmentSellValue(def);
  const next: GameState = {
    ...state,
    character: {
      ...state.character,
      stats: applyStatEffects(state.character.stats, { yul: refund }),
    },
    actions: {
      ...state.actions,
      ownedEquipment: (state.actions.ownedEquipment ?? []).filter((e) => e !== id),
    },
  };
  return appendJournal(next, {
    yang: 'Peralatan',
    judul: `Jual ${def.name}`,
    teks: `Menjual ${def.name} dan menerima ${refund} Yul.`,
  });
}

/** Ringkasan perlengkapan yang sedang dipakai (nama + efek) untuk ditampilkan di profil. */
export function equippedSummary(state: GameState): { slot: EquipmentSlot; def: EquipmentDef | null }[] {
  const eq: EquipmentState = { ...emptyEquipment(), ...(state.actions.equipment ?? {}) };
  return EQUIPMENT_SLOTS.map((slot) => ({ slot, def: eq[slot] ? (getEquipmentDef(eq[slot]!) ?? null) : null }));
}
