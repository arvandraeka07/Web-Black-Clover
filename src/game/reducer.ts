import {
  CHAPTER1,
  CHAPTER2,
  CHAPTER3,
  CHAPTER4,
  CHAPTER5,
  CHAPTER6,
  CHAPTER7,
  CHAPTER8,
  CHAPTER9,
  CHAPTER10,
  CHAPTER11,
  ENEMIES,
  EXAM_DATA,
  getAttribute,
  getBabyEvent,
  getChildhoodEvent,
  getClan,
  getRace,
  getSquad,
  getTrait,
  getTraining,
} from '../data';
import type {
  BattleAction,
  Character,
  CharacterInput,
  DeathRisk,
  EffectMap,
  EquipmentSlot,
  ExamState,
  GameState,
  Grimoire,
  JournalEntry,
  LegacyState,
  SkillLookup,
  StatKey,
} from '../types/game';
import { createActionState, doActivity, doMission, endYear, redeemCode, resolveMonthlyEvent } from './actions';
import { canInherit, emptyLegacy, retireLife } from './legacy';
import { applyRebirth } from './rebirth';
import { finishLethalEncounter } from './lethal';
import { grimoireJenisInfo, rollGrimoireJenis } from './grimoire';
import { buyEquipment, equipItem, sellEquipment, unequipSlot } from './equipment';
import { buyMarketGood } from './market';
import { buyProperty, sellProperty } from './property';
import { buyBusiness, sellBusiness } from './business';
import { buyTradeGood, sellTradeGood } from './trade';
import { chooseCareer, doOvertime } from './career';
import { meetWarga } from './warga';
import { fateBlessedSpin, fateSpin, toggleFateLock } from './fate';
import { buyItem } from './shop';
import { allSkillIds, createCharacter } from './character';
import { performPlayerAction, startBattle } from './combat';
import {
  applyEffects,
  applyRelationships,
  isRequirementMet,
  pickNextEvent,
  trainingExpMultiplier,
} from './events';
import { computeExamTotal, computeSquadOffers, makeDuelResult, resolveExamTest } from './exam';
import { drainVitality, healAtClinic } from './vitality';
import { emptyWorldState } from './world';
import { emptyCanonRelations, resolveCanonChoice } from './canon';
import { choosePartner, courtPartner, emptyRomance, haveChild, marryPartner, trainChild } from './romance';
import { contractSpirit, emptyParty, partyAssists, setActiveSpirit, setCompanion } from './party';
import { emptySquadBonds, totalBattleBonus, trainWithMember } from './relationships';
import { performSpecialRitual } from './specialGrimoires';
import { travel } from './travel';
import { resolveWorldBranchEvent } from './worldEvents';
import {
  applyStatEffects,
  allocateAttrPoint,
  formatEffectSummary,
  validateCharacterInput,
} from './progression';
import { SAVE_VERSION } from './save';
import { CHAPTER2_CLOVERS, CHAPTER2_DONE_FLAG, CHAPTER2_REWARD } from './chapter2';
import { CHAPTER3_CLOVERS, CHAPTER3_DONE_FLAG, CHAPTER3_REWARD } from './chapter3';
import { CHAPTER4_CLOVERS, CHAPTER4_DONE_FLAG, CHAPTER4_REWARD } from './chapter4';
import { CHAPTER5_CLOVERS, CHAPTER5_DONE_FLAG, CHAPTER5_REWARD } from './chapter5';
import { CHAPTER6_CLOVERS, CHAPTER6_DONE_FLAG, CHAPTER6_REWARD } from './chapter6';
import { CHAPTER7_CLOVERS, CHAPTER7_DONE_FLAG, CHAPTER7_REWARD } from './chapter7';
import { CHAPTER8_CLOVERS, CHAPTER8_DONE_FLAG, CHAPTER8_REWARD } from './chapter8';
import { CHAPTER9_CLOVERS, CHAPTER9_DONE_FLAG, CHAPTER9_REWARD } from './chapter9';
import { CHAPTER10_CLOVERS, CHAPTER10_DONE_FLAG, CHAPTER10_REWARD } from './chapter10';
import { CHAPTER11_CLOVERS, CHAPTER11_DONE_FLAG, CHAPTER11_REWARD } from './chapter11';

type BonusChapterId = 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11;

interface BonusChapterConfig {
  flag: string;
  reward: EffectMap;
  clovers: number;
  startTitle: string;
  startText: (name: string) => string;
  doneTitle: string;
  doneText: (name: string, rewardText: string) => string;
}

/** Chapter sampingan (2–11) yang dimulai dari dasbor setelah Chapter 1 selesai. Pilihan bebas selama urutannya terjaga. */
const BONUS_CHAPTERS: Record<BonusChapterId, BonusChapterConfig> = {
  2: {
    flag: CHAPTER2_DONE_FLAG,
    reward: CHAPTER2_REWARD,
    clovers: CHAPTER2_CLOVERS,
    startTitle: 'Misi Pertama Dimulai',
    startText: (name) =>
      `${name} menerima misi pasukan pertama: menanggapi serangan penyihir Diamond Kingdom di desa perbatasan.`,
    doneTitle: 'Misi Pertama Selesai',
    doneText: (name, rewardText) =>
      `${name} berhasil mempertahankan desa perbatasan dari penyihir Diamond Kingdom. Hadiah: ${rewardText}, ${CHAPTER2_CLOVERS} Clover, dan 1 misi pasukan tercatat.`,
  },
  3: {
    flag: CHAPTER3_DONE_FLAG,
    reward: CHAPTER3_REWARD,
    clovers: CHAPTER3_CLOVERS,
    startTitle: 'Eksplorasi Dungeon Dimulai',
    startText: (name) =>
      `${name} berangkat bersama regu kecil untuk menjelajahi dungeon kuno di perbatasan Clover dan Diamond Kingdom.`,
    doneTitle: 'Eksplorasi Dungeon Selesai',
    doneText: (name, rewardText) =>
      `${name} menuntaskan eksplorasi dungeon kuno dan menghadang Mars dari Diamond Kingdom. Hadiah: ${rewardText}, ${CHAPTER3_CLOVERS} Clover, dan 1 misi pasukan tercatat.`,
  },
  4: {
    flag: CHAPTER4_DONE_FLAG,
    reward: CHAPTER4_REWARD,
    clovers: CHAPTER4_CLOVERS,
    startTitle: 'Upacara Penghargaan Dimulai',
    startText: (name) =>
      `${name} berangkat ke ibu kota bersama pasukan untuk menghadiri upacara penghargaan Magic Knights.`,
    doneTitle: 'Serangan Ibu Kota Digagalkan',
    doneText: (name, rewardText) =>
      `${name} berhasil melindungi ibu kota dari serangan Eye of the Midnight Sun saat upacara penghargaan. Hadiah: ${rewardText}, ${CHAPTER4_CLOVERS} Clover, dan 1 misi pasukan tercatat.`,
  },
  5: {
    flag: CHAPTER5_DONE_FLAG,
    reward: CHAPTER5_REWARD,
    clovers: CHAPTER5_CLOVERS,
    startTitle: 'Ekspedisi Kuil Bawah Laut Dimulai',
    startText: (name) =>
      `${name} berlayar bersama pasukan menuju kuil kuno di dasar laut untuk merebut batu sihir sebelum Eye of the Midnight Sun.`,
    doneTitle: 'Kuil Bawah Laut Tersegel',
    doneText: (name, rewardText) =>
      `${name} berhasil merebut batu sihir dari Vetto dan menyegel kuil bawah laut, meski kutukan roh iblis membayangi rekan pasukan. Hadiah: ${rewardText}, ${CHAPTER5_CLOVERS} Clover, dan 1 misi pasukan tercatat.`,
  },
  6: {
    flag: CHAPTER6_DONE_FLAG,
    reward: CHAPTER6_REWARD,
    clovers: CHAPTER6_CLOVERS,
    startTitle: 'Ekspedisi Hutan Penyihir Dimulai',
    startText: (name) =>
      `${name} berangkat bersama pasukan menuju Hutan Penyihir untuk mencari penawar kutukan Vetto dan menghadang invasi Diamond Kingdom.`,
    doneTitle: 'Hutan Penyihir Ditembus',
    doneText: (name, rewardText) =>
      `${name} menahan invasi Diamond Kingdom dan menghadapi Fana beserta roh api Salamander, lalu membawa pulang penawar kutukan dari Ratu Penyihir. Hadiah: ${rewardText}, ${CHAPTER6_CLOVERS} Clover, dan 1 misi pasukan tercatat.`,
  },
  7: {
    flag: CHAPTER7_DONE_FLAG,
    reward: CHAPTER7_REWARD,
    clovers: CHAPTER7_CLOVERS,
    startTitle: 'Seleksi Royal Knights Dimulai',
    startText: (name) =>
      `${name} mengikuti turnamen seleksi Royal Knights dan bersiap menyerbu markas Eye of the Midnight Sun.`,
    doneTitle: 'Royal Knights Terbentuk',
    doneText: (name, rewardText) =>
      `${name} lolos seleksi Royal Knights, menyerbu markas Eye of the Midnight Sun, dan memaksa Patry mundur sambil membawa rahasia grimoire-nya. Hadiah: ${rewardText}, ${CHAPTER7_CLOVERS} Clover, dan 1 misi pasukan tercatat.`,
  },
  8: {
    flag: CHAPTER8_DONE_FLAG,
    reward: CHAPTER8_REWARD,
    clovers: CHAPTER8_CLOVERS,
    startTitle: 'Reinkarnasi Elf Dimulai',
    startText: (name) =>
      `${name} menghadapi gelombang reinkarnasi Elf yang mengambil alih tubuh para penyihir Clover dan menelusuri sumbernya hingga ke hutan terlarang.`,
    doneTitle: 'Reinkarnasi Elf Berakhir',
    doneText: (name, rewardText) =>
      `${name} membebaskan para penyihir yang dirasuki Elf, mengungkap iblis Zagred sebagai dalang di balik altar, dan menghancurkan grimoire-nya. Hadiah: ${rewardText}, ${CHAPTER8_CLOVERS} Clover, dan 1 misi pasukan tercatat.`,
  },
  9: {
    flag: CHAPTER9_DONE_FLAG,
    reward: CHAPTER9_REWARD,
    clovers: CHAPTER9_CLOVERS,
    startTitle: 'Pengadilan Heart Kingdom Dimulai',
    startText: (name) =>
      `${name} menghadapi pengadilan Magic Parliament, lalu berangkat ke Heart Kingdom untuk berlatih di bawah pengawasan para roh penjaga.`,
    doneTitle: 'Heart Kingdom Terlindungi',
    doneText: (name, rewardText) =>
      `${name} menahan serangan Dark Triad dari Spade Kingdom dan melindungi Heart Kingdom bersama para roh penjaga. Hadiah: ${rewardText}, ${CHAPTER9_CLOVERS} Clover, dan 1 misi pasukan tercatat.`,
  },
  10: {
    flag: CHAPTER10_DONE_FLAG,
    reward: CHAPTER10_REWARD,
    clovers: CHAPTER10_CLOVERS,
    startTitle: 'Operasi Spade Dimulai',
    startText: (name) =>
      `${name} menyusun operasi penyelamatan para kapten dan menyusup ke Spade Kingdom, tempat Dante, Vanica, dan Zenon menunggu.`,
    doneTitle: 'Operasi Spade Berhasil',
    doneText: (name, rewardText) =>
      `${name} membebaskan para kapten dari segel kristal dan menghadapi Dante, Vanica, serta Zenon di Spade Kingdom. Hadiah: ${rewardText}, ${CHAPTER10_CLOVERS} Clover, dan 1 misi pasukan tercatat.`,
  },
  11: {
    flag: CHAPTER11_DONE_FLAG,
    reward: CHAPTER11_REWARD,
    clovers: CHAPTER11_CLOVERS,
    startTitle: 'Menuju Takdir Terakhir',
    startText: (name) =>
      `${name} mengumpulkan para kapten dan menyusup ke istana Kerajaan Clover untuk menghadapi Lucius Zogratis, penulis takdir di balik Dark Triad.`,
    doneTitle: 'Takdir Terakhir Dituntaskan',
    doneText: (name, rewardText) =>
      `${name} mengalahkan Lucius Zogratis di menara takdir dan membebaskan Kerajaan Clover dari takdir yang sudah ditulis. Hadiah: ${rewardText}, ${CHAPTER11_CLOVERS} Clover, dan 1 misi pasukan tercatat.`,
  },
};

function storyChapterDef(id: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11) {
  if (id === 11) return CHAPTER11;
  if (id === 10) return CHAPTER10;
  if (id === 9) return CHAPTER9;
  if (id === 8) return CHAPTER8;
  if (id === 7) return CHAPTER7;
  if (id === 6) return CHAPTER6;
  if (id === 5) return CHAPTER5;
  if (id === 4) return CHAPTER4;
  if (id === 3) return CHAPTER3;
  if (id === 2) return CHAPTER2;
  return CHAPTER1;
}

/** Chapter prasyarat yang harus selesai sebelum chapter sampingan tertentu terbuka. */
const BONUS_CHAPTER_PREREQ: Partial<Record<BonusChapterId, BonusChapterId>> = {
  3: 2,
  4: 3,
  5: 4,
  6: 5,
  7: 6,
  8: 7,
  9: 8,
  10: 9,
  11: 10,
};

/** Mulai chapter sampingan dari dasbor; butuh pasukan, urutan chapter terjaga, dan hadiah sekali saja. */
function startBonusChapter(state: GameState, id: BonusChapterId): GameState {
  const config = BONUS_CHAPTERS[id];
  if (state.phase !== 'dashboard' || !state.character.squad) return state;
  if (state.flags[config.flag]) return state;
  const prereq = BONUS_CHAPTER_PREREQ[id];
  if (prereq && !state.flags[BONUS_CHAPTERS[prereq].flag]) return state;
  const next: GameState = {
    ...state,
    phase: 'story',
    story: { chapter: id, sceneIndex: 0, revealed: 1, chosenIndex: null },
  };
  return addJournal(next, {
    yang: 'Misi',
    judul: config.startTitle,
    teks: config.startText(state.character.name),
  });
}

export type GameAction =
  | { type: 'NEW_GAME'; input: CharacterInput; seed: number; createdAt?: string; legacy?: LegacyState; inheritBonus?: boolean }
  | { type: 'LOAD_STATE'; state: GameState }
  | { type: 'CHILDHOOD_CHOOSE'; index: number }
  | { type: 'CHILDHOOD_CONTINUE' }
  | { type: 'CHILDHOOD_TRAIN'; trainingId: string }
  | { type: 'CHILDHOOD_NEXT_YEAR' }
  | { type: 'GRIMOIRE_OPEN' }
  | { type: 'GRIMOIRE_CONTINUE' }
  | { type: 'STORY_NEXT' }
  | { type: 'STORY_CHOOSE'; index: number }
  | { type: 'STORY_CONTINUE' }
  /** Tahap 26: mulai Chapter 2 — Misi Pertama dari dasbor (butuh pasukan & belum selesai). */
  | { type: 'START_CHAPTER2' }
  /** Tahap 27: mulai Chapter 3 — Dungeon dari dasbor (butuh Chapter 2 selesai & belum selesai). */
  | { type: 'START_CHAPTER3' }
  /** Tahap 28: mulai Chapter 4 — Serangan Ibu Kota dari dasbor (butuh Chapter 3 selesai & belum selesai). */
  | { type: 'START_CHAPTER4' }
  /** Tahap 29: mulai Chapter 5 — Kuil Bawah Laut dari dasbor (butuh Chapter 4 selesai & belum selesai). */
  | { type: 'START_CHAPTER5' }
  /** Tahap 30: mulai Chapter 6 — Hutan Penyihir dari dasbor (butuh Chapter 5 selesai & belum selesai). */
  | { type: 'START_CHAPTER6' }
  /** Tahap 31: mulai Chapter 7 — Royal Knights dari dasbor (butuh Chapter 6 selesai & belum selesai). */
  | { type: 'START_CHAPTER7' }
  /** Tahap 32: mulai Chapter 8 — Reinkarnasi Elf dari dasbor (butuh Chapter 7 selesai & belum selesai). */
  | { type: 'START_CHAPTER8' }
  /** Tahap 33: mulai Chapter 9 — Heart Kingdom dari dasbor (butuh Chapter 8 selesai & belum selesai). */
  | { type: 'START_CHAPTER9' }
  /** Tahap 34: mulai Chapter 10 — Spade Kingdom dari dasbor (butuh Chapter 9 selesai & belum selesai). */
  | { type: 'START_CHAPTER10' }
  /** Tahap 35: mulai Chapter 11 — Takdir Terakhir dari dasbor (butuh Chapter 10 selesai & belum selesai). */
  | { type: 'START_CHAPTER11' }
  | { type: 'EXAM_CHOOSE'; optionId: string }
  | { type: 'EXAM_CONTINUE' }
  | { type: 'BATTLE_ACTION'; action: BattleAction }
  | { type: 'BATTLE_FINISH'; deathRisk?: DeathRisk }
  | { type: 'SQUAD_CHOOSE'; index: number }
  | { type: 'SQUAD_CONTINUE' }
  | { type: 'ALLOCATE_STAT'; stat: StatKey }
  | { type: 'DO_ACTIVITY'; activityId: string; multiplier?: number }
  | { type: 'END_YEAR' }
  | { type: 'RESOLVE_EVENT'; choiceIndex: number }
  | { type: 'RESOLVE_WORLD_EVENT'; choiceIndex: number }
  | { type: 'DO_MISSION'; missionId: string }
  | { type: 'REDEEM_CODE'; code: string }
  | { type: 'FATE_SPIN' }
  | { type: 'FATE_BLESSED_SPIN' }
  | { type: 'TOGGLE_FATE_LOCK'; slot: number }
  | { type: 'BUY_ITEM'; itemId: string }
  | { type: 'HEAL_CLINIC' }
  | { type: 'RETIRE_LIFE'; reason?: 'pensiun' | 'usia tua' }
  | { type: 'INHERIT_LIFE' }
  /** v18: jalani rebirth dengan klan & ras pilihan; trait diundi dari state RNG. */
  | { type: 'REBIRTH_APPLY'; clanId: string; raceId: string }
  /** v18: lewati rebirth dan langsung ke pembuatan karakter. */
  | { type: 'REBIRTH_SKIP' }
  /** v18: lanjut ke pembuatan karakter setelah rebirth diterapkan. */
  | { type: 'REBIRTH_CONFIRM' }
  | { type: 'CANON_RESPOND'; characterId: string; nodeId: string; choiceIndex: number }
  | { type: 'TRAVEL'; locationId: string }
  | { type: 'BUY_EQUIPMENT'; itemId: string }
  | { type: 'EQUIP_ITEM'; itemId: string }
  | { type: 'UNEQUIP_SLOT'; slot: EquipmentSlot }
  | { type: 'SELL_EQUIPMENT'; itemId: string }
  | { type: 'MEET_WARGA'; role: string }
  | { type: 'CHOOSE_CAREER'; careerId: string }
  | { type: 'CAREER_OVERTIME' }
  | { type: 'BUY_MARKET_GOOD'; goodId: string }
  | { type: 'BUY_PROPERTY'; propertyId: string }
  | { type: 'SELL_PROPERTY'; propertyId: string }
  /** Tahap 40 (v34): ekonomi lanjutan — usaha & dagang komoditas. */
  | { type: 'BUY_BUSINESS'; businessId: string }
  | { type: 'SELL_BUSINESS'; businessId: string }
  | { type: 'BUY_TRADE_GOOD'; goodId: string }
  | { type: 'SELL_TRADE_GOOD'; goodId: string; amount?: number }
  | { type: 'COURT_PARTNER'; partnerId: string }
  | { type: 'CHOOSE_PARTNER'; partnerId: string }
  | { type: 'MARRY_PARTNER' }
  | { type: 'HAVE_CHILD'; name?: string }
  | { type: 'TRAIN_CHILD'; childIndex: number }
  /** Tahap 36 (v30): pilih/lepas rekan seperjuangan aktif (null = tanpa rekan). */
  | { type: 'PARTY_SET_COMPANION'; companionId: string | null }
  /** Tahap 36 (v30): ikat kontrak dengan roh/iblis yang syaratnya terpenuhi. */
  | { type: 'SPIRIT_CONTRACT'; spiritId: string }
  /** Tahap 36 (v30): aktifkan/istirahatkan roh/iblis yang sudah terikat kontrak. */
  | { type: 'SPIRIT_SET_ACTIVE'; spiritId: string | null }
  /** Tahap 37 (v31): latihan bersama anggota pasukan (1 AP, sekali per tahun per anggota). */
  | { type: 'TRAIN_SQUAD_MEMBER'; memberId: string }
  /** Tahap 39 (v33): jalani Ritual Grimoire Khusus (syarat, Yul, dan AP diperiksa). */
  | { type: 'SPECIAL_GRIMOIRE_RITUAL'; specialId: string };

export const DUEL_ENEMY_ID = ENEMIES[0]?.id ?? 'kael';
export const CHILDHOOD_START_AGE = 0;
export const BABY_END_AGE = 5;
export const CHILDHOOD_END_AGE = 14;
export const TRAINING_PICKS_PER_YEAR = 2;

/** State minimal untuk fase 'create' (belum pernah disimpan ke autosave). */
export function createPlaceholderState(): GameState {
  return {
    version: SAVE_VERSION,
    phase: 'create',
    seed: 0,
    rngState: 0,
    createdAt: '',
    turn: 0,
    character: {
      name: '',
      gender: 'other',
      appearance: { hairColor: '#2b1846', skinColor: '#e8c39e', eyeColor: '#4a2b74', hairStyle: 'short' },
      nature: 'brave',
      origin: 'commoner',
      attribute: 'fire',
      age: CHILDHOOD_START_AGE,
      level: 1,
      exp: 0,
      attrPoints: 0,
      skillPoints: 0,
      stats: {
        hp: 1,
        maxHp: 1,
        mana: 0,
        maxMana: 0,
        magicPower: 1,
        strength: 1,
        defense: 0,
        speed: 1,
        intelligence: 0,
        luck: 0,
        reputation: 0,
        yul: 0,
      },
      lineage: { id: 'none', hidden: false, revealed: true },
      rank: 'Calon Magic Knight',
      squad: null,
      skillMastery: {},
    },
    childhood: {
      age: CHILDHOOD_START_AGE,
      step: 'event',
      eventId: '',
      chosenIndex: null,
      trainingPicks: [],
      yearSummary: [],
    },
    story: { chapter: 1, sceneIndex: 0, revealed: 0, chosenIndex: null },
    grimoire: {
      id: 'placeholder',
      leafCount: 3,
      attribute: 'fire',
      name: '',
      whatIf: false,
      grantedAtAge: 15,
      jenis: 'biasa',
    },
    exam: null,
    battle: null,
    offers: [],
    relationships: {},
    flags: {},
    journal: [],
    journalCounter: 0,
    eventHistory: {},
    actions: createActionState(),
    legacy: emptyLegacy(),
    world: emptyWorldState(),
    canonRelations: emptyCanonRelations(),
    epilogue: null,
    romance: emptyRomance(),
    party: emptyParty(),
    squadBonds: emptySquadBonds(),
  };
}

function addJournal(state: GameState, entry: { yang: string; judul: string; teks: string }): GameState {
  const id = `j${state.journalCounter + 1}`;
  const full: JournalEntry = { ...entry, id, usia: state.character.age };
  return { ...state, journal: [...state.journal, full], journalCounter: state.journalCounter + 1 };
}

interface OutcomeParams {
  effects?: EffectMap;
  relationships?: Record<string, number>;
  flag?: string;
  expMultiplier?: number;
  journal?: { yang: string; judul: string; teks: string } | null;
}

/** Terapkan efek pilihan/latihan ke karakter: stat, EXP, level-up, hubungan, flag, jurnal. */
function applyOutcome(state: GameState, params: OutcomeParams): { state: GameState; summary: string[] } {
  const multiplier = params.expMultiplier ?? 1;
  const applied = applyEffects(state.character, params.effects ?? {}, multiplier);
  const character: Character = applied.levelResult.character;
  const flags = params.flag ? { ...state.flags, [params.flag]: true } : state.flags;
  const relationships = applyRelationships(state.relationships, params.relationships);
  const summary = formatEffectSummary(params.effects, multiplier);
  const levels = applied.levelResult.levelsGained;
  if (levels.length > 0) summary.push(`Naik ke Level ${character.level}!`);

  let next: GameState = { ...state, character, flags, relationships };
  if (params.journal) next = addJournal(next, params.journal);
  for (const lv of levels) {
    next = addJournal(next, {
      yang: 'Pencapaian',
      judul: `Level ${lv}`,
      teks: `${character.name} mencapai Level ${lv} dan mendapat 3 poin atribut serta 1 poin skill.`,
    });
  }
  return { state: next, summary };
}

/** Buat state GameState baru dari input pembuatan karakter. */
export function createNewGame(
  input: CharacterInput,
  seed: number,
  createdAt: string = new Date().toISOString(),
  legacy: LegacyState = emptyLegacy(),
): GameState {
  const inputError = validateCharacterInput(input);
  if (inputError) throw new Error(inputError);
  const normalizedSeed = (Math.floor(seed) >>> 0) || 1;
  const created = createCharacter(input, normalizedSeed, legacy?.lives ? legacy : undefined);
  const babyEvent = getBabyEvent(CHILDHOOD_START_AGE);
  const turn = 1;

  const state: GameState = {
    version: SAVE_VERSION,
    phase: 'childhood',
    seed: normalizedSeed,
    rngState: created.rngState,
    createdAt,
    turn,
    character: { ...created.character, age: CHILDHOOD_START_AGE },
    childhood: {
      age: CHILDHOOD_START_AGE,
      step: 'event',
      eventId: babyEvent?.id ?? '',
      chosenIndex: null,
      trainingPicks: [],
      yearSummary: [],
    },
    story: { chapter: 1, sceneIndex: 0, revealed: 0, chosenIndex: null },
    grimoire: created.grimoire,
    exam: null,
    battle: null,
    offers: [],
    relationships: created.relationships,
    flags: created.flags,
    journal: [],
    journalCounter: 0,
    eventHistory: {},
    actions: createActionState(),
    legacy,
    world: emptyWorldState(),
    canonRelations: emptyCanonRelations(),
    epilogue: null,
    romance: emptyRomance(),
    party: emptyParty(),
    squadBonds: emptySquadBonds(),
  };
  return addJournal(state, {
    yang: 'Awal',
    judul: 'Takdir Dimulai',
    teks: `${state.character.name} lahir di Desa Hage, Kerajaan Clover, dan memulai perjalanan pada usia ${CHILDHOOD_START_AGE} tahun.`,
  });
}

/** Reducer utama game. Fungsi murni: (state, action) => state baru. */
export function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'NEW_GAME': {
      if (validateCharacterInput(action.input)) return state;
      const carried = action.legacy ?? state?.legacy ?? emptyLegacy();
      const inherited = action.inheritBonus === false ? emptyLegacy() : carried;
      return createNewGame(action.input, action.seed, action.createdAt ?? new Date().toISOString(), inherited);
    }
    case 'LOAD_STATE':
      return action.state;

    // -----------------------------------------------------------------------
    // Warisan lintas kehidupan (v5)
    // -----------------------------------------------------------------------
    case 'RETIRE_LIFE': {
      if (!canInherit(state)) return state;
      if (state.phase === 'battle' && state.battle?.status === 'ongoing') return state;
      return retireLife(state, action.reason ?? 'pensiun');
    }
    case 'INHERIT_LIFE': {
      // v18: sebelum membuat penerus, pemain memilih klan, ras, dan trait lewat Rebirth.
      if (state.phase !== 'epilogue') return state;
      return { ...state, phase: 'rebirth', epilogue: null };
    }
    case 'REBIRTH_APPLY': {
      if (state.phase !== 'rebirth') return state;
      const applied = applyRebirth(state.legacy, { clanId: action.clanId, raceId: action.raceId }, state.rngState);
      const clan = getClan(applied.legacy.clanId ?? '');
      const race = getRace(applied.legacy.raceId ?? '');
      const trait = getTrait(applied.traitId);
      const next: GameState = {
        ...state,
        legacy: applied.legacy,
        rngState: applied.rngState,
      };
      return addJournal(next, {
        yang: 'Rebirth',
        judul: `Rebirth ke-${applied.legacy.rebirths ?? 1}`,
        teks: `Keluarga bersiap untuk generasi baru: ${clan?.name ?? 'klan tak dikenal'}, ras ${race?.name ?? 'tak dikenal'}, dan trait ${trait?.name ?? 'tak dikenal'}. Bonusnya menumpuk di atas warisan yang sudah ada.`,
      });
    }
    case 'REBIRTH_SKIP': {
      if (state.phase !== 'rebirth') return state;
      return { ...state, phase: 'create' };
    }
    case 'REBIRTH_CONFIRM': {
      if (state.phase !== 'rebirth') return state;
      return { ...state, phase: 'create' };
    }

    // -----------------------------------------------------------------------
    // Masa kecil (usia 6-14)
    // -----------------------------------------------------------------------
    case 'CHILDHOOD_CHOOSE': {
      if (state.phase !== 'childhood' || state.childhood.step !== 'event') return state;
      const event = getChildhoodEvent(state.childhood.eventId);
      if (!event) return state;
      const choice = event.pilihan[action.index];
      if (!choice) return state;
      if (!isRequirementMet(choice.syarat, state.character, state.flags)) return state;
      const out = applyOutcome(state, {
        effects: choice.efekStat,
        relationships: choice.efekHubungan,
        flag: choice.flag,
        journal: {
          yang: 'Peristiwa',
          judul: event.judul,
          teks: choice.journal ?? `Memilih: ${choice.teks}`,
        },
      });
      return {
        ...out.state,
        childhood: {
          ...state.childhood,
          step: 'consequence',
          chosenIndex: action.index,
          yearSummary: [...state.childhood.yearSummary, ...out.summary],
        },
        eventHistory: { ...state.eventHistory, [event.id]: state.turn },
      };
    }
    case 'CHILDHOOD_CONTINUE': {
      if (state.phase !== 'childhood' || state.childhood.step !== 'consequence') return state;
      // Masa bayi/balita (usia 0–5): tanpa latihan tahunan, langsung ke akhir tahun.
      if (state.childhood.age <= BABY_END_AGE) {
        return {
          ...state,
          childhood: { ...state.childhood, step: 'year-end', trainingPicks: [] },
        };
      }
      return { ...state, childhood: { ...state.childhood, step: 'training', trainingPicks: [] } };
    }
    case 'CHILDHOOD_TRAIN': {
      if (state.phase !== 'childhood' || state.childhood.step !== 'training') return state;
      if (state.childhood.age <= BABY_END_AGE) return state;
      const picks = state.childhood.trainingPicks;
      if (picks.length >= TRAINING_PICKS_PER_YEAR || picks.includes(action.trainingId)) return state;
      const training = getTraining(action.trainingId);
      if (!training) return state;
      const multiplier = trainingExpMultiplier(state.character);
      const out = applyOutcome(state, { effects: training.effects, expMultiplier: multiplier });
      const summary = out.summary.map((line) => `${training.name}: ${line}`);
      const newPicks = [...picks, training.id];
      return {
        ...out.state,
        childhood: {
          ...state.childhood,
          trainingPicks: newPicks,
          step: newPicks.length >= TRAINING_PICKS_PER_YEAR ? 'year-end' : 'training',
          yearSummary: [...state.childhood.yearSummary, ...summary],
        },
      };
    }
    case 'CHILDHOOD_NEXT_YEAR': {
      if (state.phase !== 'childhood' || state.childhood.step !== 'year-end') return state;
      const c = state.childhood;
      if (c.age < CHILDHOOD_END_AGE) {
        const nextAge = c.age + 1;
        const character: Character = { ...state.character, age: nextAge };
        // Usia 1–5: peristiwa bayi yang tetap untuk usia itu; usia 6–14: undian peristiwa masa kecil.
        if (nextAge <= BABY_END_AGE) {
          const baby = getBabyEvent(nextAge);
          return {
            ...state,
            character,
            turn: state.turn + 1,
            childhood: {
              age: nextAge,
              step: 'event',
              eventId: baby?.id ?? '',
              chosenIndex: null,
              trainingPicks: [],
              yearSummary: [],
            },
          };
        }
        const picked = pickNextEvent(state.rngState, character, state.flags, state.eventHistory, state.turn + 1);
        return {
          ...state,
          character,
          rngState: picked.rngState,
          turn: state.turn + 1,
          childhood: {
            age: nextAge,
            step: 'event',
            eventId: picked.event.id,
            chosenIndex: null,
            trainingPicks: [],
            yearSummary: [],
          },
        };
      }
      // Tahun terakhir (usia 14) selesai: menginjak usia 15 dan masuk Chapter 1.
      const character: Character = { ...state.character, age: 15 };
      const next: GameState = {
        ...state,
        character,
        phase: 'story',
        story: { chapter: 1, sceneIndex: 0, revealed: 1, chosenIndex: null },
      };
      return addJournal(next, {
        yang: 'Tonggak',
        judul: 'Usia 15 Tahun',
        teks: `${character.name} menginjak usia 15 dan berangkat ke Menara Grimoire untuk upacara grimoire.`,
      });
    }

    // -----------------------------------------------------------------------
    // Grimoire
    // -----------------------------------------------------------------------
    case 'GRIMOIRE_OPEN': {
      if (state.phase !== 'grimoire' || state.flags.grimoireOpened) return state;
      const attr = getAttribute(state.character.attribute);
      const mastery = { ...state.character.skillMastery };
      for (const id of allSkillIds(state.character.attribute)) {
        if (mastery[id] === undefined) mastery[id] = 0;
      }
      // Tahap 13: jenis grimoire khusus diundi secara deterministik saat grimoire dibuka.
      const rolled = rollGrimoireJenis(state.rngState);
      const g: Grimoire = { ...state.grimoire, jenis: rolled.jenis };
      const info = grimoireJenisInfo(rolled.jenis);
      const next: GameState = {
        ...state,
        flags: { ...state.flags, grimoireOpened: true },
        character: { ...state.character, skillMastery: mastery },
        grimoire: g,
        rngState: rolled.rngState,
      };
      const leafText =
        g.leafCount === 4
          ? 'Grimoire EMPAT daun (What If 1%) — keajaiban langka!'
          : 'Grimoire tiga daun (99% penyihir).';
      const jenisText = rolled.jenis !== 'biasa' ? ` Grimoire ini adalah ${info.label}: ${info.efek}` : '';
      return addJournal(next, {
        yang: 'Pencapaian',
        judul: 'Upacara Grimoire',
        teks: `${state.character.name} menerima ${g.name} (atribut ${attr.name}). ${leafText}${jenisText}`,
      });
    }
    case 'GRIMOIRE_CONTINUE': {
      if (state.phase !== 'grimoire' || !state.flags.grimoireOpened) return state;
      return { ...state, phase: 'story', story: { chapter: 1, sceneIndex: 1, revealed: 1, chosenIndex: null } };
    }

    // -----------------------------------------------------------------------
    // Cerita (Chapter 1–11)
    // -----------------------------------------------------------------------
    case 'START_CHAPTER2':
      return startBonusChapter(state, 2);
    case 'START_CHAPTER3':
      return startBonusChapter(state, 3);
    case 'START_CHAPTER4':
      return startBonusChapter(state, 4);
    case 'START_CHAPTER5':
      return startBonusChapter(state, 5);
    case 'START_CHAPTER6':
      return startBonusChapter(state, 6);
    case 'START_CHAPTER7':
      return startBonusChapter(state, 7);
    case 'START_CHAPTER8':
      return startBonusChapter(state, 8);
    case 'START_CHAPTER9':
      return startBonusChapter(state, 9);
    case 'START_CHAPTER10':
      return startBonusChapter(state, 10);
    case 'START_CHAPTER11':
      return startBonusChapter(state, 11);
    case 'STORY_NEXT': {
      if (state.phase !== 'story' && state.phase !== 'squad') return state;
      const chapter = state.phase === 'squad' ? CHAPTER1 : storyChapterDef(state.story.chapter);
      const scene = chapter.scenes[state.story.sceneIndex];
      if (!scene) return state;
      if (state.story.revealed >= scene.blocks.length) return state;
      return { ...state, story: { ...state.story, revealed: state.story.revealed + 1 } };
    }
    case 'STORY_CHOOSE': {
      if (state.phase !== 'story') return state;
      const chapter = storyChapterDef(state.story.chapter);
      const scene = chapter.scenes[state.story.sceneIndex];
      if (!scene || state.story.chosenIndex !== null) return state;
      if (state.story.revealed < scene.blocks.length) return state;
      const choice = scene.choices[action.index];
      if (!choice) return state;
      const out = applyOutcome(state, {
        effects: choice.efekStat,
        relationships: choice.efekHubungan,
        flag: choice.flag,
        journal: {
          yang: 'Keputusan',
          judul: scene.title,
          teks: choice.journal ?? `Memilih: ${choice.teks}`,
        },
      });
      return { ...out.state, story: { ...state.story, chosenIndex: action.index } };
    }
    case 'STORY_CONTINUE': {
      if (state.phase !== 'story') return state;
      const chapterId = state.story.chapter;
      const chapter = storyChapterDef(chapterId);
      const scene = chapter.scenes[state.story.sceneIndex];
      if (!scene) return state;
      // Adegan dengan pilihan wajib dipilih dulu; adegan tanpa pilihan boleh langsung lanjut.
      if (state.story.chosenIndex === null && scene.choices.length > 0) return state;

      if (chapterId !== 1) {
        const config = BONUS_CHAPTERS[chapterId];
        if (scene.onComplete === 'next') {
          const nextIndex = state.story.sceneIndex + 1;
          if (!chapter.scenes[nextIndex]) return state;
          return {
            ...state,
            story: { chapter: chapterId, sceneIndex: nextIndex, revealed: 1, chosenIndex: null },
          };
        }
        if (scene.onComplete !== 'dashboard') return state;
        const out = applyOutcome(state, { effects: config.reward });
        const rewardText = formatEffectSummary(config.reward).join(', ');
        const completed: GameState = {
          ...out.state,
          phase: 'dashboard',
          flags: { ...out.state.flags, [config.flag]: true },
          actions: {
            ...out.state.actions,
            missionsDone: out.state.actions.missionsDone + 1,
            clovers: out.state.actions.clovers + config.clovers,
          },
        };
        return addJournal(completed, {
          yang: 'Pencapaian',
          judul: config.doneTitle,
          teks: config.doneText(state.character.name, rewardText),
        });
      }

      switch (scene.onComplete) {
        case 'grimoire':
          return {
            ...state,
            phase: 'grimoire',
            story: { chapter: 1, sceneIndex: state.story.sceneIndex + 1, revealed: 0, chosenIndex: null },
          };
        case 'next':
          return {
            ...state,
            story: { chapter: 1, sceneIndex: state.story.sceneIndex + 1, revealed: 1, chosenIndex: null },
          };
        case 'exam':
          return {
            ...state,
            phase: 'exam',
            story: { chapter: 1, sceneIndex: state.story.sceneIndex + 1, revealed: 0, chosenIndex: null },
            exam: { step: 0, pending: null, results: [], duel: null, total: null },
          };
        case 'battle': {
          const started = startBattle(
            state.character,
            DUEL_ENEMY_ID,
            state.rngState,
            'exam-duel',
            undefined,
            state.grimoire.jenis,
            totalBattleBonus(state),
            partyAssists(state),
          );
          return {
            ...state,
            phase: 'battle',
            battle: started.battle,
            rngState: started.rngState,
            story: { ...state.story, revealed: 0, chosenIndex: null },
          };
        }
        default:
          return state;
      }
    }

    // -----------------------------------------------------------------------
    // Ujian masuk (4 ujian praktik; duel ke-5 ditangani di fase battle)
    // -----------------------------------------------------------------------
    case 'EXAM_CHOOSE': {
      const exam = state.exam;
      if (state.phase !== 'exam' || !exam || exam.pending || exam.duel) return state;
      const test = EXAM_DATA.tests[exam.step];
      if (!test) return state;
      const resolved = resolveExamTest(test, action.optionId, state.character, state.flags, state.rngState);
      if (!resolved) return state;
      return {
        ...state,
        rngState: resolved.rngState,
        exam: {
          ...exam,
          pending: {
            testId: test.id,
            name: test.name,
            chosenLabel: resolved.chosenLabel,
            score: resolved.result.score,
            maxScore: resolved.result.maxScore,
            text: resolved.result.text,
          },
        },
      };
    }
    case 'EXAM_CONTINUE': {
      const exam = state.exam;
      if (state.phase !== 'exam' || !exam || !exam.pending) return state;
      const pending = exam.pending;
      const results = [
        ...exam.results,
        {
          testId: pending.testId,
          name: pending.name,
          score: pending.score,
          maxScore: pending.maxScore,
          text: pending.text,
        },
      ];
      const step = exam.step + 1;
      const updated: ExamState = { ...exam, results, pending: null, step };
      if (step >= EXAM_DATA.tests.length) {
        // Lanjut ke adegan Duel di Arena (c1s4); duel dimulai setelah pilihan adegan.
        return {
          ...state,
          exam: updated,
          phase: 'story',
          story: { ...state.story, revealed: 1, chosenIndex: null },
        };
      }
      return { ...state, exam: updated };
    }

    // -----------------------------------------------------------------------
    // Pertarungan duel
    // -----------------------------------------------------------------------
    case 'BATTLE_ACTION': {
      if (state.phase !== 'battle' || !state.battle) return state;
      const outcome = performPlayerAction(state.battle, action.action, state.rngState);
      if (outcome.battle === state.battle) return state;
      let character = state.character;
      if (outcome.usedSkillId) {
        const mastery = { ...character.skillMastery };
        mastery[outcome.usedSkillId] = Math.min(100, (mastery[outcome.usedSkillId] ?? 0) + 4);
        character = { ...character, skillMastery: mastery };
      }
      return { ...state, character, battle: outcome.battle, rngState: outcome.rngState };
    }
    case 'BATTLE_FINISH': {
      if (state.phase !== 'battle' || !state.battle || state.battle.status === 'ongoing') return state;
      const battle = state.battle;
      // Tahap 8: pertarungan mematikan punya alur sendiri (menang = misi selesai, kalah = mati/pingsan).
      if (battle.context === 'lethal-encounter') {
        return finishLethalEncounter(state, battle, action.deathRisk ?? 'legacy');
      }
      const duel = makeDuelResult(battle);
      const exam: ExamState = state.exam ?? {
        step: EXAM_DATA.tests.length,
        pending: null,
        results: [],
        duel: null,
        total: null,
      };
      const total = computeExamTotal(exam.results, duel.score);
      const offers = computeSquadOffers(state.character, total, state.flags);
      const mastery = { ...state.character.skillMastery };
      for (const id of allSkillIds(state.character.attribute)) {
        if (mastery[id] === undefined) mastery[id] = 0;
      }
      let next: GameState = {
        ...state,
        phase: 'squad',
        battle: null,
        exam: { ...exam, duel, total, pending: null },
        offers,
        story: { chapter: 1, sceneIndex: CHAPTER1.scenes.length - 1, revealed: 1, chosenIndex: null },
        character: { ...state.character, skillMastery: mastery },
      };
      const duelText = duel.won ? 'memenangkan' : duel.fled ? 'mundur dari' : 'kalah dalam';
      next = addJournal(next, {
        yang: 'Pencapaian',
        judul: 'Duel Ujian',
        teks: `${state.character.name} ${duelText} duel melawan ${battle.enemy.name} dalam ${duel.rounds} ronde. Skor duel ${duel.score}/40; total ujian ${total}/100.`,
      });
      // Vitalitas (Tahap 3c): luka duel terbawa ke kehidupan — sebesar HP yang hilang
      // di arena. Dievaluasi setelah duel tuntas, jadi tidak pernah memotong di tengah ujian.
      const hpHilang = Math.max(0, Math.round(battle.player.maxHp - battle.player.hp));
      if (hpHilang > 0) {
        next = drainVitality(next, hpHilang, `bertarung melawan ${battle.enemy.name}`);
      }
      return next;
    }

    // -----------------------------------------------------------------------
    // Tawaran pasukan & bergabung
    // -----------------------------------------------------------------------
    case 'SQUAD_CHOOSE': {
      if (state.phase !== 'squad' || state.story.chosenIndex !== null) return state;
      const scene = CHAPTER1.scenes[state.story.sceneIndex];
      if (!scene || state.story.revealed < scene.blocks.length) return state;
      const squadId = state.offers[action.index];
      if (!squadId) return state;
      const squad = getSquad(squadId);
      if (!squad) return state;
      const character: Character = {
        ...state.character,
        squad: squadId,
        rank: 'Junior Kelas 5',
        stats: applyStatEffects(state.character.stats, { reputation: 2 }),
      };
      const next: GameState = {
        ...state,
        character,
        flags: { ...state.flags, [`bergabung_${squadId}`]: true },
        story: { ...state.story, chosenIndex: action.index },
      };
      return addJournal(next, {
        yang: 'Pencapaian',
        judul: `Bergabung dengan ${squad.name}`,
        teks: `${character.name} resmi bergabung dengan ${squad.name} di bawah Kapten ${squad.captain}.`,
      });
    }
    case 'SQUAD_CONTINUE': {
      if (state.phase !== 'squad' || state.story.chosenIndex === null || !state.character.squad) return state;
      return { ...state, phase: 'dashboard' };
    }

    // -----------------------------------------------------------------------
    // Dasbor
    // -----------------------------------------------------------------------
    case 'ALLOCATE_STAT': {
      if (state.character.attrPoints <= 0) return state;
      const character = allocateAttrPoint(state.character, action.stat);
      if (character === state.character) return state;
      return { ...state, character };
    }
    case 'DO_ACTIVITY':
      return doActivity(state, action.activityId, action.multiplier);
    case 'END_YEAR':
      return endYear(state);
    case 'RESOLVE_EVENT':
      return resolveMonthlyEvent(state, action.choiceIndex);
    case 'RESOLVE_WORLD_EVENT':
      return resolveWorldBranchEvent(state, action.choiceIndex);
    case 'DO_MISSION':
      return doMission(state, action.missionId);
    case 'REDEEM_CODE':
      return redeemCode(state, action.code);
    case 'FATE_SPIN':
      return fateSpin(state);
    case 'FATE_BLESSED_SPIN':
      return fateBlessedSpin(state);
    case 'TOGGLE_FATE_LOCK':
      return toggleFateLock(state, action.slot);
    case 'BUY_ITEM':
      return buyItem(state, action.itemId);
    case 'HEAL_CLINIC':
      return healAtClinic(state);
    case 'CANON_RESPOND':
      return resolveCanonChoice(state, action.characterId, action.nodeId, action.choiceIndex);
    case 'TRAVEL':
      return travel(state, action.locationId);
    case 'BUY_EQUIPMENT':
      return buyEquipment(state, action.itemId);
    case 'EQUIP_ITEM':
      return equipItem(state, action.itemId);
    case 'UNEQUIP_SLOT':
      return unequipSlot(state, action.slot);
    case 'SELL_EQUIPMENT':
      return sellEquipment(state, action.itemId);
    case 'MEET_WARGA':
      return meetWarga(state, action.role);
    case 'CHOOSE_CAREER':
      return chooseCareer(state, action.careerId);
    case 'CAREER_OVERTIME':
      return doOvertime(state);
    case 'BUY_MARKET_GOOD':
      return buyMarketGood(state, action.goodId);
    case 'BUY_PROPERTY':
      return buyProperty(state, action.propertyId);
    case 'PARTY_SET_COMPANION':
      return setCompanion(state, action.companionId);
    case 'SPIRIT_CONTRACT':
      return contractSpirit(state, action.spiritId);
    case 'SPIRIT_SET_ACTIVE':
      return setActiveSpirit(state, action.spiritId);
    case 'TRAIN_SQUAD_MEMBER':
      return trainWithMember(state, action.memberId);
    case 'SPECIAL_GRIMOIRE_RITUAL':
      return performSpecialRitual(state, action.specialId);
    case 'SELL_PROPERTY':
      return sellProperty(state, action.propertyId);
    case 'BUY_BUSINESS':
      return buyBusiness(state, action.businessId);
    case 'SELL_BUSINESS':
      return sellBusiness(state, action.businessId);
    case 'BUY_TRADE_GOOD':
      return buyTradeGood(state, action.goodId);
    case 'SELL_TRADE_GOOD':
      return sellTradeGood(state, action.goodId, action.amount ?? 1);
    case 'COURT_PARTNER':
      return courtPartner(state, action.partnerId);
    case 'CHOOSE_PARTNER':
      return choosePartner(state, action.partnerId);
    case 'MARRY_PARTNER':
      return marryPartner(state);
    case 'HAVE_CHILD':
      return haveChild(state, action.name);
    case 'TRAIN_CHILD':
      return trainChild(state, action.childIndex);
    default:
      return state;
  }
}

/** Helper untuk pengujian: apakah skill sudah terbuka (tidak dipakai UI). */
export function isSkillIdUnlocked(attribute: Character['attribute'], level: number, skillId: string): boolean {
  const attr = getAttribute(attribute);
  if (attr.ultimate.id === skillId) return attr.ultimate.unlockLevel <= level;
  const skill = attr.skills.find((s) => s.id === skillId);
  return Boolean(skill && skill.unlockLevel <= level);
}

export type { SkillLookup };
