// Sistem Takdir (port gameplay v5): kartu Ras/Keluarga/Tempat Lahir/Sifat diundi dengan
// Tiket/Putaran Takdir, bisa dikunci, punya jaminan (pity) Epik+ tiap 10 putaran, dan
// Putaran Diberkati yang dijamin Legendaris/Mitos. Semua fungsi murni.

import { FATE_CARDS, RARITY_LABELS, RARITY_ORDER } from '../data';
import type { FateCardDef, FateCategoryDef, GameState, JournalEntry, Rarity, Stats } from '../types/game';
import { applyStatEffects } from './progression';
import { applyRaceChange, raceCardFrom, RACE_SLOT } from './race';
import { nextFloat } from './rng';

/** Kartu dengan peringkat >= ini dihitung "langka" untuk jaminan. */
export const RARE_RANK = 3; // epik
/** Putaran Diberkati minimal Legendaris (peringkat 4). */
export const BLESSED_MIN_RANK = 4;
/** Jaminan Epik+ aktif saat pity mencapai ambang ini (putaran ke-10). */
export const PITY_LIMIT = 10;
/** Nama kartu Sifat yang mematikan Mana dan menambah Kekuatan. */
export const NO_MANA_CARD = 'Tubuh Tanpa Mana';

export const FATE_RARITY_COLORS: Record<Rarity, string> = {
  umum: '#9aa0ad',
  'tidak-biasa': '#56c271',
  langka: '#4aa3ff',
  epik: '#b37bff',
  legendaris: '#f2b73d',
  mitos: '#ff5a5a',
};

export function createFateLocks(): boolean[] {
  return FATE_CARDS.map(() => false);
}

export function fateRarityRank(rarity: Rarity): number {
  return Math.max(0, RARITY_ORDER.indexOf(rarity));
}

export function fateRarityLabel(card: FateCardDef): string {
  return RARITY_LABELS[card.rarity];
}

/** Kartu hasil undian pada satu slot, atau null bila slot belum pernah diundi. */
export function fateCardAt(state: { actions: { fateCards: number[] } }, slot: number): FateCardDef | null {
  const cat = FATE_CARDS[slot];
  const idx = state.actions.fateCards[slot];
  if (!cat || idx === undefined) return null;
  return cat.cards[idx] ?? null;
}

/** Slot kategori Sifat (indeks mengikuti urutan fateCards.json). */
export const FATE_SIFAT_SLOT = FATE_CARDS.findIndex((c) => c.id === 'sifat');

/** Bonus hasil aktivitas dari kelangkaan kartu Sifat: +10% per tingkat kelangkaan. */
export function sifatRarityBonus(state: GameState): number {
  const card = fateCardAt(state, FATE_SIFAT_SLOT);
  return card ? fateRarityRank(card.rarity) * 0.1 : 0;
}

/** Apakah kartu Sifat saat ini adalah Tubuh Tanpa Mana (Mana dikunci 0). */
export function isNoManaSifat(state: GameState): boolean {
  return fateCardAt(state, FATE_SIFAT_SLOT)?.name === NO_MANA_CARD;
}

/** Tabel peluang tiap kartu dalam satu kategori (persen, 1 desimal). */
export function fateChance(slot: number): { card: FateCardDef; rank: number; percent: number }[] {
  const cat = FATE_CARDS[slot];
  if (!cat) return [];
  const total = cat.cards.reduce((sum, c) => sum + c.weight, 0) || 1;
  return cat.cards.map((card) => ({
    card,
    rank: fateRarityRank(card.rarity),
    percent: Math.round((card.weight / total) * 1000) / 10,
  }));
}

function locksOf(state: GameState): boolean[] {
  const raw = Array.isArray(state.actions.fateLocks) ? state.actions.fateLocks : [];
  return FATE_CARDS.map((_, i) => Boolean(raw[i]));
}

/** Alasan Putaran Takdir tidak bisa dilakukan, atau null bila boleh. */
export function fateSpinLockReason(state: GameState): string | null {
  if (state.phase !== 'dashboard') return 'Putaran Takdir hanya tersedia di fase kehidupan.';
  const locks = locksOf(state);
  if (locks.every(Boolean)) return 'Semua kartu terkunci. Buka minimal satu kunci untuk mengundi ulang.';
  if (state.actions.spins < 1 && state.actions.tickets < 1) {
    return 'Putaran dan Tiket Takdir habis. Tukar kode atau beli Tiket di Toko Clover.';
  }
  return null;
}

function pickWeighted(cat: FateCategoryDef, r: number, minRank: number): number {
  let total = 0;
  for (const c of cat.cards) {
    if (fateRarityRank(c.rarity) >= minRank) total += c.weight;
  }
  if (total <= 0) return 0;
  let x = r * total;
  for (let i = 0; i < cat.cards.length; i++) {
    const c = cat.cards[i]!;
    if (fateRarityRank(c.rarity) < minRank) continue;
    x -= c.weight;
    if (x < 0) return i;
  }
  return 0;
}

/** Terapkan efek kartu Sifat saat baru didapat (Tubuh Tanpa Mana: Mana 0, Kekuatan +20). */
function applySifatCardEffect(stats: Stats, prev: FateCardDef | null, next: FateCardDef | null): Stats {
  if (!next || next.name !== NO_MANA_CARD) return stats;
  if (prev?.name === NO_MANA_CARD) return stats;
  const boosted = applyStatEffects(stats, { strength: 20 });
  return { ...boosted, mana: 0, maxMana: 0 };
}

function appendFateJournal(state: GameState, judul: string, teks: string): GameState {
  const id = `j${state.journalCounter + 1}`;
  const entry: JournalEntry = { id, yang: 'Takdir', judul, teks, usia: state.character.age };
  return { ...state, journal: [...state.journal, entry], journalCounter: state.journalCounter + 1 };
}

function cardsLabel(cards: number[]): string {
  return FATE_CARDS.map((cat, i) => {
    const c = cat.cards[cards[i] ?? -1];
    return `${cat.name}: ${c ? `${c.name} (${RARITY_LABELS[c.rarity]})` : '—'}`;
  }).join(' · ');
}

/**
 * Putar Takdir: undi tiap slot yang tidak terkunci secara berbobot.
 * Biaya: 1 token Putaran Takdir bila ada, selain itu 1 Tiket Takdir.
 * Jaminan: bila pity >= 9 dan tidak ada Epik+ di slot tak terkunci, satu slot dipaksa Epik+.
 */
export function fateSpin(state: GameState): GameState {
  if (fateSpinLockReason(state)) return state;
  const locks = locksOf(state);
  const prevCards = Array.isArray(state.actions.fateCards) ? state.actions.fateCards : [];
  const cards: number[] = [];
  let rng = state.rngState;
  const roll = () => {
    const step = nextFloat(rng);
    rng = step.state;
    return step.value;
  };

  FATE_CARDS.forEach((cat, i) => {
    const locked = locks[i] && prevCards[i] !== undefined;
    cards[i] = locked ? prevCards[i]! : pickWeighted(cat, roll(), 0);
  });

  const hasRare = (list: number[]) =>
    list.some((c, i) => !locks[i] && c !== undefined && fateRarityRank(FATE_CARDS[i]!.cards[c]!.rarity) >= RARE_RANK);
  let rare = hasRare(cards);
  if (state.actions.pity >= PITY_LIMIT - 1 && !rare) {
    const open = FATE_CARDS.map((_, i) => i).filter((i) => !locks[i]);
    const slot = open[Math.floor(roll() * open.length)] ?? open[0]!;
    cards[slot] = pickWeighted(FATE_CARDS[slot]!, roll(), RARE_RANK);
    rare = hasRare(cards);
  }

  const useSpinToken = state.actions.spins > 0;
  const prevSifat = prevCards[FATE_SIFAT_SLOT] === undefined ? null : (FATE_CARDS[FATE_SIFAT_SLOT]!.cards[prevCards[FATE_SIFAT_SLOT]!] ?? null);
  const nextSifat = FATE_CARDS[FATE_SIFAT_SLOT]!.cards[cards[FATE_SIFAT_SLOT]!] ?? null;
  // Ras: kembalikan bonus lama, lalu terapkan ras baru.
  const afterSifat = applySifatCardEffect(state.character.stats, prevSifat, nextSifat);
  const stats = applyRaceChange(afterSifat, raceCardFrom(prevCards), raceCardFrom(cards));

  const next: GameState = {
    ...state,
    rngState: rng,
    character: stats === state.character.stats ? state.character : { ...state.character, stats },
    actions: {
      ...state.actions,
      fateCards: cards,
      fateLocks: locks,
      spins: useSpinToken ? state.actions.spins - 1 : state.actions.spins,
      tickets: useSpinToken ? state.actions.tickets : state.actions.tickets - 1,
      pity: rare ? 0 : Math.min(PITY_LIMIT, state.actions.pity + 1),
    },
  };
  return appendFateJournal(next, 'Putaran Takdir', cardsLabel(cards));
}

/** Alasan Putaran Diberkati tidak bisa dilakukan. */
export function blessedSpinLockReason(state: GameState): string | null {
  if (state.phase !== 'dashboard') return 'Putaran Diberkati hanya tersedia di fase kehidupan.';
  if (state.actions.blessedSpins < 1) return 'Tidak punya Putaran Diberkati. Tukar kode atau beli di Toko Clover.';
  if (locksOf(state).every(Boolean)) return 'Semua kartu terkunci. Buka minimal satu kunci.';
  return null;
}

/** Putaran Diberkati: pilih satu slot tak terkunci acak, hasil dijamin Legendaris/Mitos. */
export function fateBlessedSpin(state: GameState): GameState {
  if (blessedSpinLockReason(state)) return state;
  const locks = locksOf(state);
  const open = FATE_CARDS.map((_, i) => i).filter((i) => !locks[i]);
  let rng = state.rngState;
  const roll = () => {
    const step = nextFloat(rng);
    rng = step.state;
    return step.value;
  };
  const slot = open[Math.floor(roll() * open.length)] ?? open[0]!;
  const prevCards = Array.isArray(state.actions.fateCards) ? state.actions.fateCards : [];
  const cards = prevCards.length === FATE_CARDS.length ? [...prevCards] : FATE_CARDS.map(() => -1);
  const picked = pickWeighted(FATE_CARDS[slot]!, roll(), BLESSED_MIN_RANK);
  cards[slot] = picked;

  const prevSifat = prevCards[slot] === undefined ? null : (FATE_CARDS[slot]!.cards[prevCards[slot]!] ?? null);
  const nextSifat = FATE_CARDS[slot]!.cards[picked] ?? null;
  let stats = slot === FATE_SIFAT_SLOT ? applySifatCardEffect(state.character.stats, prevSifat, nextSifat) : state.character.stats;
  // Hanya ubah bonus ras bila undian ini benar-benar mengubah slot ras.
  if (slot === RACE_SLOT) {
    const prevRace = prevCards.length === FATE_CARDS.length ? raceCardFrom(prevCards) : null;
    stats = applyRaceChange(stats, prevRace, raceCardFrom(cards));
  }

  const next: GameState = {
    ...state,
    rngState: rng,
    character: stats === state.character.stats ? state.character : { ...state.character, stats },
    actions: {
      ...state.actions,
      fateCards: cards,
      fateLocks: locks,
      blessedSpins: state.actions.blessedSpins - 1,
    },
  };
  const card = FATE_CARDS[slot]!.cards[picked]!;
  return appendFateJournal(next, 'Putaran Berkah', `${FATE_CARDS[slot]!.name}: ${card.name} (${RARITY_LABELS[card.rarity]})`);
}

/** Alasan kartu pada slot tidak bisa dikunci/dibuka. */
export function fateLockToggleReason(state: GameState, slot: number): string | null {
  if (state.phase !== 'dashboard') return 'Kunci kartu takdir hanya tersedia di fase kehidupan.';
  const cat = FATE_CARDS[slot];
  if (!cat) return 'Slot takdir tidak dikenal.';
  if (state.actions.fateCards[slot] === undefined) return 'Putar takdir dulu sebelum mengunci kartu.';
  return null;
}

/** Kunci/buka satu slot agar tidak ikut diundi ulang. */
export function toggleFateLock(state: GameState, slot: number): GameState {
  if (fateLockToggleReason(state, slot)) return state;
  const locks = locksOf(state).map((l, i) => (i === slot ? !l : l));
  return { ...state, actions: { ...state.actions, fateLocks: locks } };
}
