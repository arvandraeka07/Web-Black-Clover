// Karakter kanon & relasi (Tahap 5): dialog bercabang yang berefek nyata pada
// relasi, flag, akses misi, barang, dan Kronik. Semua fungsi murni.

import { CANON_CHARACTERS, getCanonCharacter, getShopItem } from '../data';
import type {
  CanonAttitude,
  CanonCharacterDef,
  CanonChoiceEffects,
  CanonDialogChoice,
  CanonDialogNode,
  CanonRelation,
  EffectMap,
  GameState,
  JournalEntry,
} from '../types/game';
import { applyEffects } from './events';
import { applyShopItemEffect, shopItemEffectLabel } from './shop';

export { CANON_CHARACTERS };

export const CANON_AFFINITY_MIN = -100;
export const CANON_AFFINITY_MAX = 100;
export const CANON_AP_COST = 1;

export interface CanonAttitudeInfo {
  attitude: CanonAttitude;
  /** Tag pemain yang cocok dengan kesukaan karakter. */
  suka: string[];
  /** Tag pemain yang cocok dengan ketidaksukaan karakter. */
  tidakSuka: string[];
}

export interface CanonDialogEntry {
  nodeId: string;
  /** true = melanjutkan node lanjutan bulan ini (tanpa biaya AP). */
  resumed: boolean;
}

const LOCATION_NAMES: Record<string, string> = { hage: 'Desa Hage' };

const AKSES_LABELS: Record<string, string> = {
  'latihan-asta': 'Latihan Bersama Asta (misi)',
  'latihan-kendali-air': 'Latihan Kendali Air',
};

export const CANON_ATTITUDE_LABELS: Record<CanonAttitude, string> = {
  suka: 'Suka',
  netral: 'Netral',
  'tidak-suka': 'Tidak Suka',
};

export function emptyCanonRelations(): Record<string, CanonRelation> {
  return {};
}

/** Indeks bulan absolut sejak Tahun 1 Bulan 1 (mulai 1). */
export function canonMonthIndex(actions: { year: number; month: number }): number {
  return (actions.year - 1) * 12 + actions.month;
}

function clampAffinity(value: number): number {
  return Math.max(CANON_AFFINITY_MIN, Math.min(CANON_AFFINITY_MAX, Math.round(value)));
}

/** Relasi pemain dengan satu karakter kanon (default netral bila belum tercatat). */
export function canonRelationOf(state: GameState, characterId: string): CanonRelation {
  const found = state.canonRelations?.[characterId];
  return found ?? { affinity: 0, trust: 0, met: false, alive: true };
}

export function canonLocationName(id: string): string {
  return LOCATION_NAMES[id] ?? id;
}

export function canonAksesLabel(id: string): string {
  return AKSES_LABELS[id] ?? id.replace(/-/g, ' ');
}

export function canonScheduleLabel(def: CanonCharacterDef): string {
  const lokasi = def.availability.lokasi;
  const where = lokasi && lokasi.length > 0 ? lokasi.map(canonLocationName).join(' / ') : 'Di mana saja';
  const bulan = def.availability.bulan;
  if (!bulan || bulan.length === 0) return `Setiap bulan · ${where}`;
  return `Bulan ${bulan.join(', ')} · ${where}`;
}

/** Tag sifat/asal/pasukan pemain yang dicocokkan dengan aturan suka/tidak suka karakter. */
export function playerTraitTags(state: GameState): string[] {
  const c = state.character;
  const tags = [`sifat:${c.nature}`, `asal:${c.origin}`];
  if (c.squad) tags.push(`pasukan:${c.squad}`);
  return tags;
}

/** Sikap karakter kanon terhadap pemain: ditentukan sifat/asal/pasukan dan relasi berjalan. */
export function canonAttitude(state: GameState, def: CanonCharacterDef): CanonAttitudeInfo {
  const tags = playerTraitTags(state);
  const suka = def.relationshipRules.suka.filter((t) => tags.includes(t));
  const tidakSuka = def.relationshipRules.tidakSuka.filter((t) => tags.includes(t));
  const rel = canonRelationOf(state, def.id);
  let score = suka.length - tidakSuka.length;
  if (rel.met) {
    if (rel.affinity >= 25) score += 1;
    else if (rel.affinity <= -15) score -= 1;
  }
  const attitude: CanonAttitude = score > 0 ? 'suka' : score < 0 ? 'tidak-suka' : 'netral';
  return { attitude, suka, tidakSuka };
}

/** Kalimat pembuka karakter sesuai sikapnya, atau teks node awal. */
export function canonGreeting(state: GameState, def: CanonCharacterDef): string {
  const info = canonAttitude(state, def);
  const key = info.attitude === 'suka' ? 'suka' : info.attitude === 'tidak-suka' ? 'tidakSuka' : 'netral';
  return def.sikap?.[key] ?? def.dialog[0]?.teks ?? '';
}

/** Alasan karakter belum bisa ditemui, atau null bila boleh (biaya 1 AP, sekali per bulan). */
export function canonLockReason(state: GameState, characterId: string): string | null {
  if (state.phase !== 'dashboard') return 'Karakter kanon hanya bisa ditemui di fase kehidupan.';
  const def = getCanonCharacter(characterId);
  if (!def) return 'Karakter tidak dikenal.';
  const rel = canonRelationOf(state, characterId);
  if (!rel.alive) return `${def.name} sudah tidak bisa ditemui.`;
  const bulan = def.availability.bulan;
  if (bulan && bulan.length > 0 && !bulan.includes(state.actions.month)) {
    return `${def.name} tidak ada di sini bulan ini (hanya Bulan ${bulan.join(', ')}).`;
  }
  const lokasi = def.availability.lokasi;
  if (lokasi && lokasi.length > 0 && !lokasi.includes(state.world.locationId)) {
    return `${def.name} sedang berada di ${lokasi.map(canonLocationName).join(', ')}.`;
  }
  if (rel.lastMonth === canonMonthIndex(state.actions)) return `Sudah menemui ${def.name} bulan ini.`;
  if (state.actions.ap < CANON_AP_COST) return 'AP bulan ini habis. Akhiri bulan untuk mengisi ulang.';
  return null;
}

function findNode(def: CanonCharacterDef, nodeId: string): CanonDialogNode | undefined {
  return def.dialog.find((n) => n.id === nodeId);
}

function reachableByNext(def: CanonCharacterDef, nodeId: string): boolean {
  return def.dialog.some((n) => n.pilihan.some((c) => c.next === nodeId));
}

/** Node lanjutan yang masih bisa dilanjutkan bulan ini (tanpa biaya AP), atau null. */
export function canonResumeNodeId(state: GameState, characterId: string): string | null {
  if (state.phase !== 'dashboard') return null;
  const def = getCanonCharacter(characterId);
  if (!def) return null;
  const rel = canonRelationOf(state, characterId);
  if (!rel.alive || !rel.met || rel.lastMonth !== canonMonthIndex(state.actions)) return null;
  const rootId = def.dialog[0]?.id;
  const reached = [...(rel.reached ?? [])].reverse();
  for (const nodeId of reached) {
    if (nodeId === rootId || !reachableByNext(def, nodeId)) continue;
    if ((rel.answered ?? []).includes(nodeId)) continue;
    if (findNode(def, nodeId)) return nodeId;
  }
  return null;
}

/** Node yang dibuka saat tombol "Temui" diklik, atau null bila karakter belum bisa ditemui. */
export function canonDialogEntry(state: GameState, characterId: string): CanonDialogEntry | null {
  if (canonLockReason(state, characterId) === null) {
    const def = getCanonCharacter(characterId);
    const root = def?.dialog[0];
    return root ? { nodeId: root.id, resumed: false } : null;
  }
  const resume = canonResumeNodeId(state, characterId);
  return resume ? { nodeId: resume, resumed: true } : null;
}

/** Alasan sebuah pilihan dialog terkunci, atau null bila boleh dipilih. */
export function choiceLockReason(
  state: GameState,
  rel: CanonRelation,
  choice: CanonDialogChoice,
): string | null {
  const req = choice.syarat;
  if (!req) return null;
  if (typeof req.minAffinity === 'number' && rel.affinity < req.minAffinity) {
    return req.label ?? `Butuh Affinity ${req.minAffinity}.`;
  }
  if (typeof req.minTrust === 'number' && rel.trust < req.minTrust) {
    return req.label ?? `Butuh Trust ${req.minTrust}.`;
  }
  if (req.flag && !state.flags[req.flag]) return req.label ?? `Butuh syarat: ${req.flag}.`;
  return null;
}

/** Ringkasan teks eksplisit untuk efek sebuah pilihan dialog. */
export function describeCanonEffects(effects: CanonChoiceEffects): string[] {
  const out: string[] = [];
  if (effects.affinity) out.push(`Affinity ${effects.affinity > 0 ? '+' : ''}${effects.affinity}`);
  if (effects.trust) out.push(`Trust ${effects.trust > 0 ? '+' : ''}${effects.trust}`);
  if (effects.reputation) out.push(`Reputasi ${effects.reputation > 0 ? '+' : ''}${effects.reputation}`);
  for (const id of effects.akses ?? []) out.push(`Akses: ${canonAksesLabel(id)}`);
  for (const flag of effects.flags ?? []) out.push(`Flag: ${flag}`);
  if (effects.item) {
    const item = getShopItem(effects.item);
    out.push(`Barang: ${item ? `${item.name} (${shopItemEffectLabel(item)})` : effects.item}`);
  }
  if (effects.kronik) out.push(`Kronik: ${effects.kronik.judul}`);
  if (effects.worldFlags) {
    for (const [key, value] of Object.entries(effects.worldFlags)) {
      out.push(`Dunia: ${key} = ${String(value)}`);
    }
  }
  return out;
}

/**
 * Jawab pilihan dialog karakter kanon.
 * - Node akar: butuh karakter tersedia (bulan/lokasi), belum ditemui bulan ini, AP cukup;
 *   memakai 1 AP dan mencatat `lastMonth`.
 * - Node lanjutan (`next`): hanya bisa dijawab dalam kunjungan bulan yang sama, tanpa AP,
 *   dan tiap pilihan hanya sekali.
 * Semua efek (affinity/trust/reputasi/flag/akses/barang/flag dunia/Kronik) diterapkan
 * dan interaksi dicatat di Jurnal dengan `yang: 'Relasi'`.
 */
export function resolveCanonChoice(
  state: GameState,
  characterId: string,
  nodeId: string,
  choiceIndex: number,
): GameState {
  if (state.phase !== 'dashboard') return state;
  const def = getCanonCharacter(characterId);
  if (!def) return state;
  const rel = canonRelationOf(state, characterId);
  if (!rel.alive) return state;

  const node = findNode(def, nodeId);
  if (!node) return state;
  const choice = node.pilihan[choiceIndex];
  if (!choice) return state;

  const rootId = def.dialog[0]?.id;
  const isRoot = node.id === rootId;
  const monthIndex = canonMonthIndex(state.actions);

  if (isRoot) {
    if (canonLockReason(state, characterId) !== null) return state;
  } else {
    if (!rel.met || rel.lastMonth !== monthIndex) return state;
    if (!reachableByNext(def, node.id)) return state;
    if (!(rel.reached ?? []).includes(node.id)) return state;
    if ((rel.answered ?? []).includes(node.id)) return state;
  }
  if (choiceLockReason(state, rel, choice) !== null) return state;

  const fx = choice.efek;
  const effectMap: EffectMap = {};
  if (typeof fx.reputation === 'number' && fx.reputation !== 0) effectMap.reputation = fx.reputation;
  const applied = applyEffects(state.character, effectMap);
  let character = applied.levelResult.character;
  let actions = isRoot
    ? { ...state.actions, ap: Math.max(0, state.actions.ap - CANON_AP_COST) }
    : state.actions;

  let flags = state.flags;
  if ((fx.flags && fx.flags.length > 0) || (fx.akses && fx.akses.length > 0)) {
    const nextFlags = { ...flags };
    for (const f of fx.flags ?? []) nextFlags[f] = true;
    for (const a of fx.akses ?? []) nextFlags[`akses_${a}`] = true;
    flags = nextFlags;
  }

  if (fx.item) {
    const item = getShopItem(fx.item);
    if (item) {
      const itemApplied = applyShopItemEffect(character, actions, item);
      character = itemApplied.character;
      actions = itemApplied.actions;
    }
  }

  let world = state.world;
  if (fx.worldFlags || fx.kronik) {
    const chronicleId = `canon-${characterId}-${node.id}-${choiceIndex}`;
    const chronicle = world.chronicle.some((e) => e.id === chronicleId)
      ? world.chronicle
      : [
          ...world.chronicle,
          {
            id: chronicleId,
            tahun: state.actions.year,
            bulan: state.actions.month,
            judul: fx.kronik?.judul ?? `${def.name}: ${choice.teks}`,
            teks: fx.kronik?.teks ?? choice.balasan,
            jenis: 'alternatif' as const,
            sebab: def.name,
          },
        ];
    world = {
      ...world,
      flags: fx.worldFlags ? { ...world.flags, ...fx.worldFlags } : world.flags,
      chronicle,
    };
  }

  const prevAnswered = isRoot ? [] : rel.answered ?? [];
  const prevReached = isRoot ? [node.id] : rel.reached ?? [node.id];
  const answered = [...prevAnswered, node.id];
  const reached = choice.next && !prevReached.includes(choice.next) ? [...prevReached, choice.next] : prevReached;
  const nextRel: CanonRelation = {
    affinity: clampAffinity(rel.affinity + (fx.affinity ?? 0)),
    trust: clampAffinity(rel.trust + (fx.trust ?? 0)),
    met: true,
    alive: rel.alive,
    lastMonth: isRoot ? monthIndex : rel.lastMonth,
    answered,
    reached,
  };

  const summary = describeCanonEffects(fx);
  const entry: JournalEntry = {
    id: `j${state.journalCounter + 1}`,
    yang: 'Relasi',
    judul: `${def.name}: ${choice.teks}`,
    teks: `${choice.balasan}${summary.length > 0 ? ` (${summary.join(', ')})` : ''}`,
    usia: character.age,
  };

  return {
    ...state,
    character,
    actions,
    flags,
    world,
    canonRelations: { ...(state.canonRelations ?? {}), [characterId]: nextRel },
    journal: [...state.journal, entry],
    journalCounter: state.journalCounter + 1,
  };
}
