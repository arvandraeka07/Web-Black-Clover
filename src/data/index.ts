import attributesJson from './attributes.json';
import elementsJson from './elements.json';
import originsJson from './origins.json';
import naturesJson from './natures.json';
import lineagesJson from './lineages.json';
import squadsJson from './squads.json';
import childhoodEventsJson from './childhoodEvents.json';
import babyEventsJson from './babyEvents.json';
import trainingJson from './training.json';
import chapter1Json from './chapter1.json';
import chapter2Json from './chapter2.json';
import chapter3Json from './chapter3.json';
import chapter4Json from './chapter4.json';
import chapter5Json from './chapter5.json';
import chapter6Json from './chapter6.json';
import chapter7Json from './chapter7.json';
import chapter8Json from './chapter8.json';
import chapter9Json from './chapter9.json';
import chapter10Json from './chapter10.json';
import chapter11Json from './chapter11.json';
import examJson from './exam.json';
import enemiesJson from './enemies.json';
import activitiesJson from './activities.json';
import monthlyEventsJson from './monthlyEvents.json';
import missionsJson from './missions.json';
import codesJson from './codes.json';
import fateCardsJson from './fateCards.json';
import shopJson from './shop.json';
import careersJson from './careers.json';
import marketGoodsJson from './marketGoods.json';
import propertiesJson from './properties.json';
import businessesJson from './businesses.json';
import tradeGoodsJson from './tradeGoods.json';
import worldTimelineJson from './worldTimeline.json';
import worldLocationsJson from './worldLocations.json';
import worldEventsJson from './worldEvents.json';
import canonCharactersJson from './canonCharacters.json';
import partnersJson from './partners.json';
import clansJson from './clans.json';
import racesJson from './races.json';
import traitsJson from './traits.json';
import partyCompanionsJson from './partyCompanions.json';
import spiritsJson from './spirits.json';
import chemistryJson from './chemistry.json';
import type {
  ActivityDef,
  AttributeDef,
  AttributeId,
  BusinessDef,
  CanonCharacterDef,
  CareerDef,
  ChapterDef,
  ChemistryDef,
  ClanDef,
  CodeDef,
  ElementChart,
  EnemyDef,
  ExamData,
  FateCategoryDef,
  GameEvent,
  LineageDef,
  MarketGoodDef,
  MissionDef,
  MonthlyEventDef,
  NatureDef,
  OriginDef,
  PartnerDef,
  PartyCompanionDef,
  PropertyDef,
  RaceDef,
  SpiritDef,
  Rarity,
  SpecialGrimoireJenis,
  StatKey,
  ShopItemDef,
  SquadDef,
  SquadId,
  TraitDef,
  TrainingDef,
  TradeGoodDef,
  WorldBranchEventDef,
  WorldEventDef,
  WorldKingdomDef,
  WorldLocationDef,
  WorldMapData,
} from '../types/game';

export const ATTRIBUTES = attributesJson as unknown as AttributeDef[];
export const ELEMENT_CHART = elementsJson as unknown as ElementChart;
export const ORIGINS = originsJson as unknown as OriginDef[];
export const NATURES = naturesJson as unknown as NatureDef[];
export const LINEAGES = (lineagesJson as unknown as { lineages: LineageDef[] }).lineages;
export const SQUADS = squadsJson as unknown as SquadDef[];
export const CHILDHOOD_EVENTS = childhoodEventsJson as unknown as GameEvent[];
/** Peristiwa masa bayi/balita (usia 0–5), satu per usia; [USULAN]. */
export const BABY_EVENTS = babyEventsJson as unknown as GameEvent[];
export const TRAINING_OPTIONS = trainingJson as unknown as TrainingDef[];
export const CHAPTER1 = chapter1Json as unknown as ChapterDef;
/** Tahap 26 (v20): Chapter 2 — Misi Pertama. */
export const CHAPTER2 = chapter2Json as unknown as ChapterDef;
/** Tahap 27: Chapter 3 — Dungeon. */
export const CHAPTER3 = chapter3Json as unknown as ChapterDef;
/** Tahap 28: Chapter 4 — Serangan Ibu Kota. */
export const CHAPTER4 = chapter4Json as unknown as ChapterDef;
/** Tahap 29: Chapter 5 — Kuil Bawah Laut. */
export const CHAPTER5 = chapter5Json as unknown as ChapterDef;
/** Tahap 30: Chapter 6 — Hutan Penyihir. */
export const CHAPTER6 = chapter6Json as unknown as ChapterDef;
/** Tahap 31: Chapter 7 — Royal Knights. */
export const CHAPTER7 = chapter7Json as unknown as ChapterDef;
/** Tahap 32: Chapter 8 — Reinkarnasi Elf. */
export const CHAPTER8 = chapter8Json as unknown as ChapterDef;
/** Tahap 33: Chapter 9 — Heart Kingdom. */
export const CHAPTER9 = chapter9Json as unknown as ChapterDef;
/** Tahap 34: Chapter 10 — Spade Kingdom. */
export const CHAPTER10 = chapter10Json as unknown as ChapterDef;
/** Tahap 35: Chapter 11 — Takdir Terakhir. */
export const CHAPTER11 = chapter11Json as unknown as ChapterDef;
export const EXAM_DATA = examJson as unknown as ExamData;
export const ENEMIES = enemiesJson as unknown as EnemyDef[];
export const ACTIVITIES = activitiesJson as unknown as ActivityDef[];
export const MONTHLY_EVENTS = monthlyEventsJson as unknown as MonthlyEventDef[];
export const MISSIONS = missionsJson as unknown as MissionDef[];
export const CODES = codesJson as unknown as CodeDef[];
export const FATE_CARDS = fateCardsJson as unknown as FateCategoryDef[];
export const SHOP_ITEMS = shopJson as unknown as ShopItemDef[];
export const CAREERS = careersJson as unknown as CareerDef[];
export const MARKET_GOODS = marketGoodsJson as unknown as MarketGoodDef[];
/** Tahap 25 (v19): properti yang bisa dibeli dengan Yul. */
export const PROPERTIES = propertiesJson as unknown as PropertyDef[];
/** Tahap 40 (v34): usaha yang bisa dimiliki dan memberi pendapatan bersih tiap Akhiri Tahun. */
export const BUSINESSES = businessesJson as unknown as BusinessDef[];
/** Tahap 40 (v34): komoditas pasar lanjutan untuk dibeli di kota sumber dan dijual di kota tujuan. */
export const TRADE_GOODS = tradeGoodsJson as unknown as TradeGoodDef[];

export function getBusiness(id: string): BusinessDef | undefined {
  return BUSINESSES.find((b) => b.id === id);
}

export function getTradeGood(id: string): TradeGoodDef | undefined {
  return TRADE_GOODS.find((g) => g.id === id);
}
export const WORLD_TIMELINE = worldTimelineJson as unknown as WorldEventDef[];
export const WORLD_BRANCH_EVENTS = worldEventsJson as unknown as WorldBranchEventDef[];
export const CANON_CHARACTERS = canonCharactersJson as unknown as CanonCharacterDef[];
/** Kandidat pasangan (Tahap 16 / v17): 8 karakter dengan warisan anak masing-masing. */
export const PARTNERS = partnersJson as unknown as PartnerDef[];
/** Tahap 17 (v18): klan keluarga yang dipilih saat rebirth. */
export const CLANS = clansJson as unknown as ClanDef[];
/** Tahap 17 (v18): ras generasi yang dipilih saat rebirth. */
export const RACES = racesJson as unknown as RaceDef[];
/** Tahap 17 (v18): trait permanen yang diundi saat rebirth. */
export const TRAITS = traitsJson as unknown as TraitDef[];
export const TRAIT_WEIGHT_TOTAL = TRAITS.reduce((sum, t) => sum + t.weight, 0);
/** Tahap 36 (v30): rekan seperjuangan yang dapat menemani bertarung. */
export const PARTY_COMPANIONS = partyCompanionsJson as unknown as PartyCompanionDef[];
/** Tahap 36 (v30): roh alam & iblis yang dapat diikat kontrak. */
export const SPIRITS = spiritsJson as unknown as SpiritDef[];
/** Tahap 37 (v31): pasangan chemistry antar karakter/anggota pasukan. */
export const CHEMISTRY = chemistryJson as unknown as ChemistryDef[];

export function getPartyCompanion(id: string): PartyCompanionDef | undefined {
  return PARTY_COMPANIONS.find((c) => c.id === id);
}

export function getSpirit(id: string): SpiritDef | undefined {
  return SPIRITS.find((s) => s.id === id);
}

const worldMapData = worldLocationsJson as unknown as WorldMapData;
/** Peta dunia: 4 kerajaan + seluruh lokasi beserta gerbang dan biaya perjalanan (v11). */
export const WORLD_KINGDOMS: WorldKingdomDef[] = worldMapData.kingdoms;
export const WORLD_LOCATIONS: WorldLocationDef[] = worldMapData.locations;

export function getKingdom(id: string): WorldKingdomDef | undefined {
  return WORLD_KINGDOMS.find((k) => k.id === id);
}

export function getLocation(id: string): WorldLocationDef | undefined {
  return WORLD_LOCATIONS.find((l) => l.id === id);
}

export function getWorldBranchEvent(id: string): WorldBranchEventDef | undefined {
  return WORLD_BRANCH_EVENTS.find((e) => e.id === id);
}

/** Seluruh atribut grimoire yang dapat dipilih pemain (95 atribut: 35 referensi + 60 kanon; Anti-Sihir tidak termasuk). */
export const SELECTABLE_ATTRIBUTES: AttributeId[] = ATTRIBUTES.map((a) => a.id);

export interface SpecialGrimoireRequirement {
  /** Level karakter minimum. */
  minLevel: number;
  /** Indeks pangkat minimum (lihat RANKS). */
  minRank: number;
  /** Statistik minimum yang harus dimiliki. */
  minStats?: Partial<Record<StatKey, number>>;
  /** Biaya Yul ritual. */
  costYul: number;
  /** AP yang dihabiskan. */
  apCost: number;
}

/**
 * Grimoire khusus (Tahap 39, v33): tidak dapat dipilih saat pembuatan karakter, tetapi
 * dapat diperoleh lewat Ritual Grimoire Khusus setelah grimoire terbuka dan syaratnya terpenuhi.
 */
export interface SpecialGrimoire {
  id: string;
  name: string;
  grimoireName: string;
  rarity: Rarity;
  owner: string;
  note: string;
  /** Jenis yang diberikan setelah ritual berhasil. */
  jenis: SpecialGrimoireJenis;
  /** Atribut pemilik yang cocok (kosong = semua atribut). */
  attribute?: AttributeId;
  syarat: SpecialGrimoireRequirement;
}

export const SPECIAL_GRIMOIRES: SpecialGrimoire[] = [
  {
    id: 'anti-magic',
    name: 'Anti-Sihir',
    grimoireName: 'Grimoire Semanggi Lima Daun',
    rarity: 'mitos',
    owner: 'Asta',
    note: 'Grimoire lima daun berisi iblis. Tidak dapat dipilih sebagai atribut awal; dapat diperoleh lewat Ritual Grimoire Khusus oleh pemain dengan pertahanan dan keberuntungan tinggi.',
    jenis: 'anti-sihir',
    syarat: { minLevel: 30, minRank: 5, minStats: { defense: 40, luck: 30 }, costYul: 2000, apCost: 3 },
  },
  {
    id: 'demon-fire',
    name: 'Api Iblis',
    grimoireName: 'Grimoire Iblis Merah',
    rarity: 'mitos',
    owner: 'Kanon — tahap lanjut',
    note: 'Bentuk iblis dari sihir api. Tidak dapat dipilih saat pembuatan karakter; diperoleh lewat Ritual Grimoire Khusus oleh pemilik atribut api.',
    jenis: 'iblis',
    attribute: 'fire',
    syarat: { minLevel: 15, minRank: 2, minStats: { magicPower: 35 }, costYul: 800, apCost: 2 },
  },
  {
    id: 'demon-ice',
    name: 'Es Iblis',
    grimoireName: 'Grimoire Iblis Es',
    rarity: 'mitos',
    owner: 'Kanon — tahap lanjut',
    note: 'Bentuk iblis dari sihir es. Tidak dapat dipilih saat pembuatan karakter; diperoleh lewat Ritual Grimoire Khusus oleh pemilik atribut es.',
    jenis: 'iblis',
    attribute: 'ice',
    syarat: { minLevel: 15, minRank: 2, minStats: { magicPower: 35 }, costYul: 800, apCost: 2 },
  },
  {
    id: 'demon-light',
    name: 'Cahaya Iblis',
    grimoireName: 'Grimoire Iblis Cahaya',
    rarity: 'mitos',
    owner: 'Kanon — tahap lanjut',
    note: 'Bentuk iblis dari sihir cahaya. Tidak dapat dipilih saat pembuatan karakter; diperoleh lewat Ritual Grimoire Khusus oleh pemilik atribut cahaya.',
    jenis: 'iblis',
    attribute: 'light',
    syarat: { minLevel: 15, minRank: 2, minStats: { magicPower: 35 }, costYul: 800, apCost: 2 },
  },
  {
    id: 'demon-water',
    name: 'Air Iblis',
    grimoireName: 'Grimoire Iblis Air',
    rarity: 'mitos',
    owner: 'Kanon — tahap lanjut',
    note: 'Bentuk iblis dari sihir air. Tidak dapat dipilih saat pembuatan karakter; diperoleh lewat Ritual Grimoire Khusus oleh pemilik atribut air.',
    jenis: 'iblis',
    attribute: 'water',
    syarat: { minLevel: 15, minRank: 2, minStats: { magicPower: 35 }, costYul: 800, apCost: 2 },
  },
  {
    id: 'demon-beast',
    name: 'Binatang Iblis',
    grimoireName: 'Grimoire Iblis Binatang',
    rarity: 'mitos',
    owner: 'Kanon — tahap lanjut',
    note: 'Bentuk iblis dari sihir binatang. Tidak dapat dipilih saat pembuatan karakter; diperoleh lewat Ritual Grimoire Khusus oleh pemilik atribut binatang.',
    jenis: 'iblis',
    attribute: 'beast',
    syarat: { minLevel: 15, minRank: 2, minStats: { magicPower: 35 }, costYul: 800, apCost: 2 },
  },
  {
    id: 'true-fire',
    name: 'Api Sejati',
    grimoireName: 'Grimoire Api Sejati',
    rarity: 'legendaris',
    owner: 'Kanon — tahap lanjut',
    note: 'Bentuk "True Magic" dari sihir api. Tidak dapat dipilih saat pembuatan karakter; diperoleh lewat Ritual Grimoire Khusus oleh pemilik atribut api.',
    jenis: 'sejati',
    attribute: 'fire',
    syarat: { minLevel: 25, minRank: 4, minStats: { magicPower: 55, intelligence: 30 }, costYul: 1500, apCost: 2 },
  },
  {
    id: 'true-water',
    name: 'Air Sejati',
    grimoireName: 'Grimoire Air Sejati',
    rarity: 'legendaris',
    owner: 'Kanon — tahap lanjut',
    note: 'Bentuk "True Magic" dari sihir air. Tidak dapat dipilih saat pembuatan karakter; diperoleh lewat Ritual Grimoire Khusus oleh pemilik atribut air.',
    jenis: 'sejati',
    attribute: 'water',
    syarat: { minLevel: 25, minRank: 4, minStats: { magicPower: 55, intelligence: 30 }, costYul: 1500, apCost: 2 },
  },
  {
    id: 'true-wind',
    name: 'Angin Sejati',
    grimoireName: 'Grimoire Angin Sejati',
    rarity: 'legendaris',
    owner: 'Kanon — tahap lanjut',
    note: 'Bentuk "True Magic" dari sihir angin. Tidak dapat dipilih saat pembuatan karakter; diperoleh lewat Ritual Grimoire Khusus oleh pemilik atribut angin.',
    jenis: 'sejati',
    attribute: 'wind',
    syarat: { minLevel: 25, minRank: 4, minStats: { magicPower: 55, intelligence: 30 }, costYul: 1500, apCost: 2 },
  },
  {
    id: 'true-earth',
    name: 'Tanah Sejati',
    grimoireName: 'Grimoire Tanah Sejati',
    rarity: 'legendaris',
    owner: 'Kanon — tahap lanjut',
    note: 'Bentuk "True Magic" dari sihir tanah. Tidak dapat dipilih saat pembuatan karakter; diperoleh lewat Ritual Grimoire Khusus oleh pemilik atribut tanah.',
    jenis: 'sejati',
    attribute: 'earth',
    syarat: { minLevel: 25, minRank: 4, minStats: { magicPower: 55, intelligence: 30 }, costYul: 1500, apCost: 2 },
  },
  {
    id: 'true-plant',
    name: 'Tanaman Sejati',
    grimoireName: 'Grimoire Tanaman Sejati',
    rarity: 'legendaris',
    owner: 'Kanon — tahap lanjut',
    note: 'Bentuk "True Magic" dari sihir tanaman. Tidak dapat dipilih saat pembuatan karakter; diperoleh lewat Ritual Grimoire Khusus oleh pemilik atribut tanaman.',
    jenis: 'sejati',
    attribute: 'plant',
    syarat: { minLevel: 25, minRank: 4, minStats: { magicPower: 55, intelligence: 30 }, costYul: 1500, apCost: 2 },
  },
  {
    id: 'true-lightning',
    name: 'Petir Sejati',
    grimoireName: 'Grimoire Petir Sejati',
    rarity: 'legendaris',
    owner: 'Kanon — tahap lanjut',
    note: 'Bentuk "True Magic" dari sihir petir. Tidak dapat dipilih saat pembuatan karakter; diperoleh lewat Ritual Grimoire Khusus oleh pemilik atribut petir.',
    jenis: 'sejati',
    attribute: 'lightning',
    syarat: { minLevel: 25, minRank: 4, minStats: { magicPower: 55, intelligence: 30 }, costYul: 1500, apCost: 2 },
  },
  {
    id: 'true-cotton',
    name: 'Kapas Sejati',
    grimoireName: 'Grimoire Kapas Sejati',
    rarity: 'legendaris',
    owner: 'Kanon — tahap lanjut',
    note: 'Bentuk "True Magic" dari sihir kapas. Tidak dapat dipilih saat pembuatan karakter; diperoleh lewat Ritual Grimoire Khusus oleh pemilik atribut kapas.',
    jenis: 'sejati',
    attribute: 'cotton',
    syarat: { minLevel: 25, minRank: 4, minStats: { magicPower: 55, intelligence: 30 }, costYul: 1500, apCost: 2 },
  },
  {
    id: 'true-briar',
    name: 'Duri Sejati',
    grimoireName: 'Grimoire Duri Sejati',
    rarity: 'legendaris',
    owner: 'Kanon — tahap lanjut',
    note: 'Bentuk "True Magic" dari sihir duri. Tidak dapat dipilih saat pembuatan karakter; diperoleh lewat Ritual Grimoire Khusus oleh pemilik atribut duri.',
    jenis: 'sejati',
    attribute: 'briar',
    syarat: { minLevel: 25, minRank: 4, minStats: { magicPower: 55, intelligence: 30 }, costYul: 1500, apCost: 2 },
  },
];

/** Cari grimoire khusus berdasarkan id. */
export function getSpecialGrimoire(id: string): SpecialGrimoire | undefined {
  return SPECIAL_GRIMOIRES.find((g) => g.id === id);
}

/** Total bobot peluang (untuk menampilkan persentase di ensiklopedia). */
export const ATTRIBUTE_WEIGHT_TOTAL = ATTRIBUTES.reduce((sum, a) => sum + a.weight, 0);
export const NATURE_WEIGHT_TOTAL = NATURES.reduce((sum, n) => sum + n.weight, 0);
export const LINEAGE_WEIGHT_TOTAL = LINEAGES.reduce((sum, l) => sum + l.weight, 0);

/** Nama tiap tingkat kelangkaan. */
export const RARITY_LABELS: Record<Rarity, string> = {
  umum: 'Umum',
  'tidak-biasa': 'Tidak Biasa',
  langka: 'Langka',
  epik: 'Epik',
  legendaris: 'Legendaris',
  mitos: 'Mitos',
};

export const RARITY_ORDER: Rarity[] = ['umum', 'tidak-biasa', 'langka', 'epik', 'legendaris', 'mitos'];

export function getAttributeSafe(id: string): AttributeDef | undefined {
  return ATTRIBUTES.find((a) => a.id === id);
}

export function getAttribute(id: AttributeId): AttributeDef {
  const found = ATTRIBUTES.find((a) => a.id === id);
  if (!found) throw new Error(`Atribut tidak dikenal: ${id}`);
  return found;
}

export function getOrigin(id: string): OriginDef | undefined {
  return ORIGINS.find((o) => o.id === id);
}

export function getNature(id: string): NatureDef | undefined {
  return NATURES.find((n) => n.id === id);
}

export function getSquad(id: SquadId | string): SquadDef | undefined {
  return SQUADS.find((s) => s.id === id);
}

export function getLineage(id: string): LineageDef | undefined {
  return LINEAGES.find((l) => l.id === id);
}

export function getEnemy(id: string): EnemyDef | undefined {
  return ENEMIES.find((e) => e.id === id);
}

/** Chapter cerita berdasarkan id (1–11). */
export function getChapter(id: number): ChapterDef | undefined {
  if (id === CHAPTER1.id) return CHAPTER1;
  if (id === CHAPTER2.id) return CHAPTER2;
  if (id === CHAPTER3.id) return CHAPTER3;
  if (id === CHAPTER4.id) return CHAPTER4;
  if (id === CHAPTER5.id) return CHAPTER5;
  if (id === CHAPTER6.id) return CHAPTER6;
  if (id === CHAPTER7.id) return CHAPTER7;
  if (id === CHAPTER8.id) return CHAPTER8;
  if (id === CHAPTER9.id) return CHAPTER9;
  if (id === CHAPTER10.id) return CHAPTER10;
  if (id === CHAPTER11.id) return CHAPTER11;
  return undefined;
}

export function getTraining(id: string): TrainingDef | undefined {
  return TRAINING_OPTIONS.find((t) => t.id === id);
}

export function getActivity(id: string): ActivityDef | undefined {
  return ACTIVITIES.find((a) => a.id === id);
}

/** Event masa bayi/balita untuk usia tertentu (0–5), atau undefined. */
export function getBabyEvent(age: number): GameEvent | undefined {
  return BABY_EVENTS.find((e) => e.syarat?.minAge === age && e.syarat?.maxAge === age);
}

/** Event masa kecil (usia 6–14) atau peristiwa bayi (usia 0–5) menurut id. */
export function getChildhoodEvent(id: string): GameEvent | undefined {
  return CHILDHOOD_EVENTS.find((e) => e.id === id) ?? BABY_EVENTS.find((e) => e.id === id);
}

export function getMonthlyEvent(id: string): MonthlyEventDef | undefined {
  return MONTHLY_EVENTS.find((e) => e.id === id);
}

export function getMission(id: string): MissionDef | undefined {
  return MISSIONS.find((m) => m.id === id);
}

/** Cari kode (tidak peka huruf besar/kecil dan spasi tepi). */
export function getCode(input: string): CodeDef | undefined {
  const normalized = input.trim().toUpperCase();
  return CODES.find((c) => c.code === normalized);
}

export function getShopItem(id: string): ShopItemDef | undefined {
  return SHOP_ITEMS.find((i) => i.id === id);
}

export function getCareer(id: string): CareerDef | undefined {
  return CAREERS.find((c) => c.id === id);
}

export function getMarketGood(id: string): MarketGoodDef | undefined {
  return MARKET_GOODS.find((g) => g.id === id);
}

export function getProperty(id: string): PropertyDef | undefined {
  return PROPERTIES.find((p) => p.id === id);
}

export function getPartner(id: string): PartnerDef | undefined {
  return PARTNERS.find((p) => p.id === id);
}

export function getClan(id: string): ClanDef | undefined {
  return CLANS.find((c) => c.id === id);
}

export function getRace(id: string): RaceDef | undefined {
  return RACES.find((r) => r.id === id);
}

export function getTrait(id: string): TraitDef | undefined {
  return TRAITS.find((t) => t.id === id);
}

export function getCanonCharacter(id: string): CanonCharacterDef | undefined {
  return CANON_CHARACTERS.find((c) => c.id === id);
}

/** Cari definisi jurus (termasuk ultimate) berdasarkan id pada atribut tertentu. */
export function findSkillDef(attribute: AttributeId, skillId: string) {
  const attr = ATTRIBUTES.find((a) => a.id === attribute);
  if (!attr) return undefined;
  if (attr.ultimate.id === skillId) return { ...attr.ultimate, ultimate: true as const };
  const skill = attr.skills.find((s) => s.id === skillId);
  return skill ? { ...skill, ultimate: false as const } : undefined;
}
