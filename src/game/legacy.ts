// Warisan (legacy) lintas kehidupan: ringkasan kehidupan sebelumnya yang memberi
// bonus kecil permanen pada generasi berikutnya. Semua fungsi murni.
// Tahap 8 (v13): epilog menyimpan ringkasan hidup mendiang, gelar, pusaka, porsi Yul,
// sebab kematian, dan catatan sejarah; kematian bisa datang dari encounter mematikan.

import { getCanonCharacter, getShopItem, getSquad } from '../data';
import type { DeathCause, EpilogueSummary, GameState, JournalEntry, LegacyChild, LegacyState } from '../types/game';
import { rankIndex } from './ranks';
import { summarizeRomance } from './romance';

/** Jumlah generasi maksimum yang dihitung untuk bonus (biar tidak membengkak tanpa batas). */
export const LEGACY_MAX_LIVES = 10;
/** Porsi Yul mendiang yang diwariskan ke penerus (10%). */
export const LEGACY_YUL_RATIO = 0.1;
/** Batas atas porsi Yul yang diwariskan per generasi. */
export const LEGACY_YUL_CAP = 150;
/** Jumlah pusaka keluarga yang disimpan. */
export const LEGACY_MAX_HEIRLOOMS = 4;
/** Jumlah catatan sejarah yang disimpan di warisan. */
export const LEGACY_MAX_HIGHLIGHTS = 6;

export function emptyLegacy(): LegacyState {
  return {
    lives: 0,
    bestRank: '',
    totalReputation: 0,
    names: [],
    titles: [],
    heirlooms: [],
    inheritedYul: 0,
    causeOfDeath: '',
    ageAtDeath: 0,
    chronicleHighlights: [],
    rebirths: 0,
    clanId: null,
    raceId: null,
    traits: [],
  };
}

/** Gelar yang disandang pemain semasa hidup (diturunkan dari pangkat, pasukan, pencapaian, dan flag). */
export function deriveTitles(state: GameState): string[] {
  const out: string[] = [];
  const rank = state.character.rank;
  if (rank) out.push(rank);
  const squad = state.character.squad ? getSquad(state.character.squad) : undefined;
  if (squad) out.push(`Ksatria ${squad.name}`);
  if (state.actions.missionsDone >= 10) out.push('Veteran Misi');
  if (state.flags.festivalJuara) out.push('Juara Lomba Kendali Mana');
  if (state.flags.festivalPeduliWarga) out.push('Sahabat Warga Hage');
  if (state.flags.hutanAlternatif) out.push('Sahabat Asta');
  if (state.flags.hutanDijagaPemain) out.push('Penjaga Perbatasan');
  if (state.world.chronicle.some((e) => e.jenis === 'alternatif')) out.push('Penulis Sejarah Alternatif');
  return [...new Set(out)];
}

/** Nama pusaka keluarga dari daftar gear yang dimiliki (maks. LEGACY_MAX_HEIRLOOMS). */
export function heirloomNames(gear: readonly string[]): string[] {
  return gear
    .map((id) => getShopItem(id)?.name ?? id)
    .filter((name) => typeof name === 'string' && name.length > 0)
    .slice(-LEGACY_MAX_HEIRLOOMS);
}

/** Porsi Yul mendiang yang diwariskan ke penerus. */
export function inheritedYulFrom(yul: number): number {
  return Math.min(LEGACY_YUL_CAP, Math.max(0, Math.floor(Math.max(0, yul) * LEGACY_YUL_RATIO)));
}

/** Ringkasan catatan sejarah penting dari Kronik Kerajaan (terakhir). */
function chronicleHighlightsFrom(state: GameState): string[] {
  return state.world.chronicle
    .slice(-LEGACY_MAX_HIGHLIGHTS)
    .map((e) => `Tahun ${e.tahun} · Bulan ${e.bulan} — ${e.judul}`);
}

/** Ringkasan warisan setelah sebuah kehidupan berakhir (dipakai saat memulai kehidupan baru). */
export function legacyFromState(state: GameState, causeLabel?: string): LegacyState {
  const prev = state.legacy ?? emptyLegacy();
  const name = state.character.name.trim();
  // Nama generasi dicatat sekali; disimpan 8 nama terakhir saja.
  const withoutName = prev.names.filter((n) => n !== name);
  const names = name ? [...withoutName, name].slice(-8) : withoutName;
  // Tahap 8 (v13): gelar, pusaka, porsi Yul, sebab kematian, dan catatan sejarah.
  const titles = [...new Set([...(prev.titles ?? []), ...deriveTitles(state)])];
  const heirlooms = [...new Set([...(prev.heirlooms ?? []), ...heirloomNames(state.actions.gear)])].slice(
    -LEGACY_MAX_HEIRLOOMS,
  );
  const highlights = [
    ...new Set([...(prev.chronicleHighlights ?? []), ...chronicleHighlightsFrom(state)]),
  ].slice(-LEGACY_MAX_HIGHLIGHTS);
  // Tahap 16 (v17): pasangan & anak ikut diwariskan.
  const romance = summarizeRomance(state);
  const children: LegacyChild[] = romance.children.map((c) => ({
    id: c.id,
    name: c.name,
    bornYear: c.bornYear,
    bonus: c.bonus,
    warisan: c.warisan,
  }));
  return {
    lives: prev.lives + 1,
    bestRank: state.character.rank,
    totalReputation: prev.totalReputation + Math.max(0, state.character.stats.reputation),
    names,
    titles,
    heirlooms,
    inheritedYul: inheritedYulFrom(state.character.stats.yul),
    causeOfDeath: causeLabel ?? prev.causeOfDeath ?? '',
    ageAtDeath: state.character.age,
    chronicleHighlights: highlights,
    partnerName: romance.partnerName ?? prev.partnerName,
    children: children.length > 0 ? children : prev.children,
    // v18: rebirth menumpuk lintas kehidupan — jumlah rebirth, klan/ras keluarga terakhir,
    // dan seluruh trait permanen harus ikut ke warisan berikutnya (bukan ter-reset).
    rebirths: prev.rebirths ?? 0,
    clanId: prev.clanId ?? null,
    raceId: prev.raceId ?? null,
    traits: [...(prev.traits ?? [])],
  };
}

export interface LegacyBonus {
  maxHp: number;
  maxMana: number;
  magicPower: number;
  luck: number;
  yul: number;
}

/** Bonus tambahan dari pangkat terbaik yang pernah dicapai (warisan bertingkat). */
export function legacyRankBonus(legacy: LegacyState | undefined): LegacyBonus {
  const tier = rankIndex(legacy?.bestRank ?? '');
  const empty: LegacyBonus = { maxHp: 0, maxMana: 0, magicPower: 0, luck: 0, yul: 0 };
  if (tier <= 2) return empty;
  return {
    maxHp: 0,
    maxMana: (tier - 2) * 4,
    magicPower: Math.floor((tier - 2) / 3),
    luck: Math.floor((tier - 2) / 3),
    yul: tier * 8,
  };
}

/** Bonus warisan dari anak-anak mendiang (Tahap 16 / v17): total bonus warisan anak. */
export function legacyChildBonus(legacy: LegacyState | undefined): LegacyBonus {
  const empty: LegacyBonus = { maxHp: 0, maxMana: 0, magicPower: 0, luck: 0, yul: 0 };
  const children = legacy?.children ?? [];
  if (children.length === 0) return empty;
  return children.reduce<LegacyBonus>(
    (acc, c) => ({
      maxHp: acc.maxHp + Math.max(0, c.bonus.maxHp),
      maxMana: acc.maxMana + Math.max(0, c.bonus.maxMana),
      magicPower: acc.magicPower + Math.max(0, c.bonus.magicPower),
      luck: acc.luck + Math.max(0, c.bonus.luck),
      yul: acc.yul,
    }),
    { ...empty },
  );
}

/** Bonus statistik warisan: +6 HP, +3 Mana, +1 Magic Power, +1 Luck per generasi (maks. 10),
 *  ditambah bonus pangkat terbaik (warisan bertingkat), porsi Yul mendiang (v13), dan
 *  warisan anak-anak (v17). */
export function legacyBonus(legacy: LegacyState | undefined): LegacyBonus {
  const lives = Math.max(0, Math.min(LEGACY_MAX_LIVES, legacy?.lives ?? 0));
  const rank = legacyRankBonus(legacy);
  const child = legacyChildBonus(legacy);
  return {
    maxHp: lives * 6 + rank.maxHp + child.maxHp,
    maxMana: lives * 3 + rank.maxMana + child.maxMana,
    magicPower: lives + rank.magicPower + child.magicPower,
    luck: lives + rank.luck + child.luck,
    yul: rank.yul + Math.max(0, Math.round(legacy?.inheritedYul ?? 0)),
  };
}

export function legacyBonusLabel(legacy: LegacyState | undefined): string {
  const b = legacyBonus(legacy);
  if (b.maxHp === 0 && b.maxMana === 0 && b.yul === 0) return 'Belum ada warisan';
  const parts = [`+${b.maxHp} HP`, `+${b.maxMana} Mana`, `+${b.magicPower} Magic`, `+${b.luck} Luck`];
  if (b.yul > 0) parts.push(`+${b.yul} Yul`);
  return parts.join(', ');
}

/** Apakah state ini layak dijadikan warisan (sudah masuk fase kehidupan). */
export function canInherit(state: GameState): boolean {
  return state.phase === 'dashboard' || state.phase === 'squad' || state.phase === 'battle';
}

/** Usia saat kehidupan berakhir karena usia tua. */
export const OLD_AGE_LIMIT = 60;

/** Ringkasan hidup mendiang untuk layar epilog (tahap 8 / v13). */
export function buildEpilogueSummary(
  state: GameState,
  cause: DeathCause,
  causeLabel?: string,
): EpilogueSummary {
  const c = state.character;
  const squad = c.squad ? getSquad(c.squad) : undefined;
  const defaultLabel =
    cause === 'usia tua'
      ? `Menutup usia pada ${c.age} tahun dengan tenang.`
      : cause === 'pensiun'
        ? `Memilih pensiun pada usia ${c.age} tahun.`
        : `Gugur dalam pertempuran pada usia ${c.age} tahun.`;
  const relations = Object.entries(state.canonRelations ?? {})
    .filter(([, rel]) => rel.met && (rel.affinity >= 10 || rel.trust >= 10))
    .map(([id, rel]) => ({ id, name: getCanonCharacter(id)?.name ?? id, affinity: rel.affinity, trust: rel.trust }))
    .sort((a, b) => b.trust + b.affinity - (a.trust + a.affinity))
    .slice(0, 6);
  const achievements = [
    ...new Set(
      state.journal
        .filter((j) => j.yang === 'Pencapaian' || j.yang === 'Promosi')
        .map((j) => j.judul),
    ),
  ].slice(-6);
  const heirlooms = heirloomNames(state.actions.gear);
  return {
    cause,
    causeLabel: causeLabel ?? defaultLabel,
    age: c.age,
    name: c.name,
    rank: c.rank,
    level: c.level,
    squadName: squad?.name ?? null,
    titles: deriveTitles(state),
    achievements,
    relations,
    assets: {
      yul: Math.max(0, Math.round(c.stats.yul)),
      clovers: Math.max(0, state.actions.clovers),
      gear: state.actions.gear.length,
      inheritedYul: inheritedYulFrom(c.stats.yul),
      heirlooms,
    },
    chronicleHighlights: chronicleHighlightsFrom(state),
  };
}

function appendJournal(state: GameState, entry: { yang: string; judul: string; teks: string }): GameState {
  const id = `j${state.journalCounter + 1}`;
  const full: JournalEntry = { ...entry, id, usia: state.character.age };
  return { ...state, journal: [...state.journal, full], journalCounter: state.journalCounter + 1 };
}

/** Tutup kehidupan ini: hitung warisan, isi ringkasan epilog, masuk fase epilog, catat di jurnal. */
export function retireLife(state: GameState, reason: 'pensiun' | 'usia tua' = 'pensiun'): GameState {
  const causeLabel =
    reason === 'usia tua'
      ? `Menutup usia pada ${state.character.age} tahun dengan tenang.`
      : `Memilih pensiun pada usia ${state.character.age} tahun.`;
  const legacy = legacyFromState(state, causeLabel);
  const epilogue = buildEpilogueSummary(state, reason === 'usia tua' ? 'usia tua' : 'pensiun', causeLabel);
  const next: GameState = {
    ...state,
    phase: 'epilogue',
    legacy,
    epilogue,
    actions: { ...state.actions, pendingEventId: null, pendingWorldEventId: null },
  };
  const teks =
    reason === 'usia tua'
      ? `${state.character.name} menutup usia pada ${state.character.age} tahun dengan pangkat ${state.character.rank}. Kehidupan berakhir dengan tenang; warisannya diteruskan ke generasi berikutnya.`
      : `${state.character.name} memilih pensiun pada usia ${state.character.age} dengan pangkat ${state.character.rank} dan reputasi ${state.character.stats.reputation}. Warisan diteruskan ke generasi berikutnya.`;
  return appendJournal(next, {
    yang: 'Warisan',
    judul: `Kehidupan ${legacy.lives} Berakhir`,
    teks,
  });
}

/** Tahap 8 (v13): kehidupan berakhir karena kalah dalam encounter mematikan. */
export function dieInBattle(state: GameState, missionName: string, enemyName: string): GameState {
  const causeLabel = `Gugur dalam misi ${missionName} melawan ${enemyName} pada usia ${state.character.age} tahun.`;
  const legacy = legacyFromState(state, causeLabel);
  const epilogue = buildEpilogueSummary(state, 'gugur', causeLabel);
  const next: GameState = {
    ...state,
    phase: 'epilogue',
    legacy,
    epilogue,
    battle: null,
    actions: { ...state.actions, pendingEventId: null, pendingWorldEventId: null },
  };
  return appendJournal(next, {
    yang: 'Warisan',
    judul: `Kehidupan ${legacy.lives} Berakhir`,
    teks: `${causeLabel} ${state.character.name} tercatat dalam sejarah keluarga sebagai pahlawan yang berani; warisannya diteruskan ke generasi berikutnya.`,
  });
}
