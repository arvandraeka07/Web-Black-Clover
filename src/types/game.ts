// Tipe data inti game. Logika game (src/game) murni dan tidak bergantung pada React.

// ---------------------------------------------------------------------------
// Dunia & atribut
// ---------------------------------------------------------------------------

/**
 * Atribut grimoire yang dapat diperoleh pemain, dikelompokkan menurut kelangkaan.
 * Daftar ini mengikuti referensi koleksi grimoire di gambar (sifat, grimoire, garis keturunan).
 */
export type AttributeId =
  // Umum
  | 'fire'
  | 'wind'
  | 'earth'
  | 'water'
  | 'plant'
  | 'ice'
  | 'sand'
  | 'ash'
  | 'cotton'
  | 'bronze'
  // Tidak Biasa
  | 'lightning'
  | 'steel'
  | 'spatial'
  | 'mirror'
  | 'poison'
  | 'healing'
  | 'illusion'
  | 'thread'
  | 'reconstruction'
  // Langka
  | 'rose'
  | 'paint'
  | 'dream'
  | 'shadow'
  | 'blood'
  | 'sealing'
  | 'scale'
  | 'clairvoyance'
  // Epik
  | 'world-tree'
  | 'dark'
  | 'light'
  | 'curse'
  | 'star'
  // Legendaris
  | 'time'
  | 'gravity'
  | 'body'
  // Mitos — hanya milik Asta, tidak dapat dipilih pemain
  | 'anti-magic'
  // Atribut kanon anime/manga (tambahan; semuanya dapat dipilih pemain)
  | 'air'
  | 'bubble'
  | 'copper'
  | 'food'
  | 'hair'
  | 'iron'
  | 'mud'
  | 'rock'
  | 'sandstone'
  | 'smoke'
  | 'snow'
  | 'stone'
  | 'vine'
  | 'wing'
  | 'key'
  | 'dice'
  | 'nail'
  | 'skin'
  | 'tongue'
  | 'spike'
  | 'barrier'
  | 'chain'
  | 'compass'
  | 'gel'
  | 'glass'
  | 'ice-wedge'
  | 'mist'
  | 'permeation'
  | 'slash'
  | 'sound'
  | 'song'
  | 'vortex'
  | 'tree'
  | 'sword'
  | 'bone'
  | 'mucus'
  | 'mineral'
  | 'eye'
  | 'butoh'
  | 'beast'
  | 'briar'
  | 'cherry-blossom'
  | 'crystal'
  | 'curse-warding'
  | 'eyeball'
  | 'fungus'
  | 'game'
  | 'imitation'
  | 'memory'
  | 'modification'
  | 'poison-plant'
  | 'red-ochre'
  | 'shakudo'
  | 'switching'
  | 'transmutation'
  | 'kotodama'
  | 'black-oil'
  | 'mercury'
  | 'legion'
  | 'soul';

/** Tingkat kelangkaan untuk grimoire, sifat, dan garis keturunan. */
export type Rarity = 'umum' | 'tidak-biasa' | 'langka' | 'epik' | 'legendaris' | 'mitos';

export type OriginId = 'royal' | 'noble' | 'commoner' | 'forsaken';
export type NatureId =
  // Umum
  | 'brave'
  | 'calm'
  | 'ambitious'
  | 'kind'
  | 'bertekad'
  | 'kompetitif'
  | 'keras-kepala'
  | 'menggoda'
  | 'hati-baik'
  | 'penasaran'
  // Tidak Biasa
  | 'ahli-strategi'
  | 'lahir-beruntung'
  | 'haus-pertempuran'
  | 'pikiran-tenang'
  | 'perut-mana'
  // Langka
  | 'hati-singa'
  | 'pemimpin-lahir'
  | 'diberkati-mana'
  | 'indra-mana'
  // Epik
  | 'dicintai-roh'
  | 'tekad-tak-terkalahkan'
  | 'sensitivitas-ki'
  // Legendaris
  | 'jiwa-elf'
  | 'kapal-setan'
  | 'lahir-bintang'
  // Mitos
  | 'tubuh-tanpa-mana'
  | 'mana-tanpa-dasar';
export type Gender = 'male' | 'female' | 'other';

export type SquadId =
  | 'golden-dawn'
  | 'black-bulls'
  | 'silver-eagles'
  | 'crimson-lion-kings'
  | 'blue-rose'
  | 'coral-peacocks'
  | 'green-mantises'
  | 'purple-orcas'
  | 'aqua-deer';

// ---------------------------------------------------------------------------
// Statistik
// ---------------------------------------------------------------------------

export interface Stats {
  hp: number;
  maxHp: number;
  mana: number;
  maxMana: number;
  magicPower: number;
  strength: number;
  defense: number;
  speed: number;
  intelligence: number;
  luck: number;
  reputation: number;
  yul: number;
}

export type StatKey = keyof Stats;

/** Target efek: statistik atau 'exp'. */
export type EffectTarget = StatKey | 'exp';
export type EffectMap = Partial<Record<EffectTarget, number>>;

/** Flag cerita/karakter (boolean atau nilai sederhana). */
export type Flags = Record<string, string | number | boolean>;

/** Definisi jurus hasil pencarian (SkillDef + penanda ultimate). */
export type SkillLookup = SkillDef & { ultimate: boolean };

// ---------------------------------------------------------------------------
// Konten: atribut sihir, elemen, asal, sifat, keturunan, pasukan
// ---------------------------------------------------------------------------

export interface SkillDef {
  id: string;
  name: string;
  /** Kekuatan jurus (pengali Magic Power pada rumus damage). */
  power: number;
  manaCost: number;
  unlockLevel: number;
  description: string;
}

export interface AttributeDef {
  id: AttributeId;
  name: string;
  element: AttributeId;
  style: string;
  /** Teks keunggulan elemen (dibangkitkan dari bagan elemen). */
  strengths: string;
  /** Teks kelemahan elemen (dibangkitkan dari bagan elemen). */
  weaknesses: string;
  /** Warna aksen UI (hex). */
  color: string;
  /** Nama grimoire tampilan (orisinal). */
  grimoireName: string;
  /** Tingkat kelangkaan grimoire. */
  rarity: Rarity;
  /** Bobot peluang roll atribut (persen x 10 pada referensi). */
  weight: number;
  /** Pengali kekuatan seluruh jurus atribut ini (berdasarkan kelangkaan). */
  powerMultiplier: number;
  /** True untuk atribut tambahan yang berasal dari daftar kanon anime/manga. */
  canon?: boolean;
  skills: SkillDef[];
  ultimate: SkillDef;
}

/** Bagan elemen: attacker -> daftar elemen yang dikalahkan (x1.3). Kebalikannya x0.7. */
export type ElementChart = Partial<Record<AttributeId, AttributeId[]>>;

export interface OriginDef {
  id: OriginId;
  name: string;
  short: string;
  strengths: string;
  weaknesses: string;
  /** Daftar teks ringkas efek untuk UI. */
  effectsDescription: string[];
  multipliers: Partial<Record<StatKey, number>>;
  flatBonuses: Partial<Record<StatKey, number>>;
  /** Bonus EXP latihan (0.1 = +10%). */
  trainingExpBonus: number;
  flags: string[];
}

export interface NatureDef {
  id: NatureId;
  name: string;
  description: string;
  effects: EffectMap;
  effectText: string;
  /** Tingkat kelangkaan sifat. */
  rarity: Rarity;
  /** Bobot roll saat sifat diacak. */
  weight: number;
  /** Pasukan cadangan bila sifat ini tidak memenuhi syarat pasukan lain. */
  fallbackSquad: SquadId;
}

export interface LineageDef {
  id: string;
  name: string;
  description: string;
  /** Bobot roll garis keturunan. */
  weight: number;
  /** Tingkat kelangkaan garis keturunan. */
  rarity: Rarity;
  /** Bila true, garis keturunan tersembunyi (baru terungkap di arc Elf). */
  hidden?: boolean;
  effects: EffectMap;
}

export interface LineageRoll {
  id: string;
  hidden: boolean;
  revealed: boolean;
  /** Teks pengungkapan saat garis keturunan terungkap. */
  revealText?: string;
}

export interface SquadMemberDef {
  /** Id unik anggota (dipakai chemistry & ikatan pasukan). */
  id: string;
  nama: string;
  peran: string;
  kutipan: string;
}

export interface SquadDef {
  id: SquadId;
  name: string;
  captain: string;
  description: string;
  style: string;
  /** Ciri/bonus pasukan (teks). */
  bonus: string;
  /** Urutan prestise untuk pemilihan tawaran (kecil = lebih bergengsi). */
  prestige: number;
  /** Penjelasan aturan tawaran untuk transparansi. */
  offerRule: string;
  /** Tahap 15: rekan satu pasukan yang tampil di panel Squad. */
  anggota?: SquadMemberDef[];
}

// ---------------------------------------------------------------------------
// Konten: event, latihan, chapter
// ---------------------------------------------------------------------------

export type EventKind = 'canon' | 'personal' | 'random' | 'critical';

export interface EventRequirement {
  origin?: OriginId[];
  nature?: NatureId[];
  /** Id garis keturunan (`lineages.json`) yang boleh ikut. */
  keluarga?: string[];
  /** Id lokasi dunia; pemain harus sedang berada di salah satunya. */
  lokasi?: string[];
  /** Indeks pangkat minimum pada RANKS (tahap 8.3). */
  minPangkat?: number;
  /** Indeks pangkat maksimum pada RANKS. */
  maxPangkat?: number;
  minAge?: number;
  maxAge?: number;
  minLevel?: number;
  /** Wajib sudah bergabung dengan pasukan Magic Knights. */
  perluPasukan?: boolean;
  /** Tahap 15: hanya untuk anggota pasukan tertentu (mis. event kehidupan pasukan). */
  squad?: SquadId[];
  flag?: string;
  notFlag?: string;
  minStat?: Partial<Stats>;
}

export interface EventChoice {
  teks: string;
  syarat?: EventRequirement;
  efekStat?: EffectMap;
  efekHubungan?: Record<string, number>;
  flag?: string;
  eventLanjutan?: string;
  /** Catatan yang masuk Jurnal Takdir bila opsi ini dipilih. */
  journal?: string;
  /** Narasi konsekuensi setelah memilih. */
  hasil: string;
}

export interface GameEvent {
  id: string;
  jenis: EventKind;
  chapter: number;
  judul: string;
  syarat?: EventRequirement;
  bobot: number;
  /** Cooldown dalam giliran (event acak tidak berulang dalam 5 giliran). */
  cooldown: number;
  teks: string;
  pilihan: EventChoice[];
}

export interface TrainingDef {
  id: string;
  name: string;
  description: string;
  effects: EffectMap;
}

export interface StoryBlock {
  type: 'narration' | 'dialog' | 'thought';
  speaker?: string;
  text: string;
}

export interface StoryChoice {
  id: string;
  teks: string;
  efekStat?: EffectMap;
  efekHubungan?: Record<string, number>;
  flag?: string;
  journal?: string;
  hasil: string;
}

export type SceneTrigger = 'grimoire' | 'next' | 'exam' | 'battle' | 'squad' | 'dashboard';

export interface StoryScene {
  id: string;
  title: string;
  blocks: StoryBlock[];
  choices: StoryChoice[];
  onComplete: SceneTrigger;
}

export interface ChapterDef {
  id: number;
  title: string;
  subtitle: string;
  scenes: StoryScene[];
}

// ---------------------------------------------------------------------------
// Konten: ujian & musuh
// ---------------------------------------------------------------------------

export interface ExamTestOption {
  id: string;
  label: string;
  stat: StatKey;
  description: string;
}

export interface ExamTestDef {
  id: string;
  name: string;
  maxScore: number;
  description: string;
  options: ExamTestOption[];
}

export interface ExamData {
  intro: string;
  tests: ExamTestDef[];
  duelMaxScore: number;
  duelIntro: string;
}

export interface EnemyBaseStats {
  hp: number;
  mana: number;
  magicPower: number;
  strength: number;
  defense: number;
  speed: number;
  luck: number;
}

export interface EnemyDef {
  id: string;
  name: string;
  title: string;
  attributes: AttributeId[];
  base: EnemyBaseStats;
  perLevel: EnemyBaseStats;
  hint: string;
}

// ---------------------------------------------------------------------------
// Karakter
// ---------------------------------------------------------------------------

export interface Appearance {
  hairColor: string;
  skinColor: string;
  eyeColor: string;
  hairStyle: 'short' | 'long' | 'spiky';
}

export interface CharacterInput {
  name: string;
  gender: Gender;
  appearance: Appearance;
  nature: NatureId;
  origin: OriginId;
  attribute: AttributeId;
}

export type SpecialGrimoireJenis = 'iblis' | 'sejati' | 'anti-sihir';

export type GrimoireJenis = 'biasa' | 'kegelapan' | 'kosong' | 'kuno' | 'roh' | 'suci' | SpecialGrimoireJenis;

export interface Grimoire {
  id: string;
  leafCount: 3 | 4;
  attribute: AttributeId;
  name: string;
  whatIf: boolean;
  grantedAtAge: number;
  /** Tahap 13 (v15): jenis grimoire khusus yang diundi saat grimoire dibuka. */
  jenis?: GrimoireJenis;
  /** Tahap 39 (v33): id SPECIAL_GRIMOIRES bila pemain sudah menjalani ritual grimoire khusus. */
  specialId?: string;
}

export interface Character {
  name: string;
  gender: Gender;
  appearance: Appearance;
  nature: NatureId;
  origin: OriginId;
  attribute: AttributeId;
  age: number;
  level: number;
  exp: number;
  attrPoints: number;
  skillPoints: number;
  stats: Stats;
  lineage: LineageRoll;
  rank: string;
  squad: SquadId | null;
  /** Mastery 0-100 per jurus (naik saat dipakai di pertarungan). */
  skillMastery: Record<string, number>;
}

// ---------------------------------------------------------------------------
// Ujian
// ---------------------------------------------------------------------------

export interface ExamPendingResult {
  testId: string;
  name: string;
  chosenLabel: string;
  score: number;
  maxScore: number;
  text: string;
}

export interface ExamResult {
  testId: string;
  name: string;
  score: number;
  maxScore: number;
  text: string;
}

export interface DuelResult {
  won: boolean;
  fled: boolean;
  score: number;
  maxScore: number;
  damageDealt: number;
  enemyMaxHp: number;
  rounds: number;
}

export interface ExamState {
  /** Indeks tes stat praktik (0-3). Tes ke-5 adalah duel. */
  step: number;
  pending: ExamPendingResult | null;
  results: ExamResult[];
  duel: DuelResult | null;
  /** Total poin 0-100 setelah ujian selesai. */
  total: number | null;
}

// ---------------------------------------------------------------------------
// Pertarungan
// ---------------------------------------------------------------------------

export type Side = 'player' | 'enemy';

/** Tahap 13: status tempur (ikon icons/status/*.png). */
export type BattleStatusId =
  | 'beku'
  | 'lumpuh'
  | 'racun'
  | 'terbakar'
  | 'terikat'
  | 'pendarahan'
  | 'serang-naik'
  | 'tahan-naik';

export interface BattleStatus {
  id: BattleStatusId;
  /** Sisa giliran (milik combatant yang terkena). */
  turns: number;
}

export interface Combatant {
  id: string;
  name: string;
  side: Side;
  attribute: AttributeId;
  level: number;
  hp: number;
  maxHp: number;
  mana: number;
  maxMana: number;
  magicPower: number;
  strength: number;
  defense: number;
  speed: number;
  luck: number;
  skillIds: string[];
  ultimateId: string | null;
  ultimateUsed: boolean;
  defending: boolean;
  /** Status aktif (opsional untuk save lama). */
  statuses?: BattleStatus[];
}

/** Tahap 36 (v30): jenis bantuan rekan/roh dalam pertarungan. */
export type PartyAssistKind = 'strike' | 'heal' | 'buff' | 'guard';

/** Bonus stat pasif dari rekan aktif / roh yang terikat. */
export interface PartyBonus {
  maxHp?: number;
  maxMana?: number;
  magicPower?: number;
  defense?: number;
  speed?: number;
  luck?: number;
}

export interface PartyAssistDef {
  name: string;
  kind: PartyAssistKind;
  power: number;
  deskripsi: string;
}

/** Rekan seperjuangan yang bisa menemani di medan tempur (data/partyCompanions.json). */
export interface PartyCompanionDef {
  id: string;
  name: string;
  title: string;
  kutipan: string;
  ikon: string;
  unsur: string;
  warna: string;
  syarat: { canonId?: string; minTrust?: number; minAffinity?: number; squad?: SquadId; minRank?: number };
  bonus: PartyBonus;
  bantuan: PartyAssistDef;
}

/** Roh alam atau iblis yang bisa diikat lewat kontrak (data/spirits.json). */
export interface SpiritDef {
  id: string;
  name: string;
  title: string;
  jenis: 'roh' | 'iblis';
  deskripsi: string;
  kutipan: string;
  ikon: string;
  warna: string;
  syarat: { flag?: string };
  bonus: PartyBonus;
  bantuan: PartyAssistDef;
}

/** Bantuan yang tersedia sekali per pertarungan. */
export interface BattleAssist {
  id: string;
  source: 'companion' | 'spirit';
  name: string;
  kind: PartyAssistKind;
  power: number;
  used: boolean;
}

/** Tahap 36 (v30): rekan aktif dan roh/iblis yang terikat kontrak. */
export interface PartyState {
  /** Id rekan aktif (data/partyCompanions.json) atau null. */
  companion: string | null;
  /** Id roh/iblis yang sudah terikat kontrak. */
  spirits: string[];
  /** Id roh/iblis yang menemani bertarung (null bila tidak ada). */
  activeSpirit: string | null;
}

export type BattleAction =
  | { type: 'basic' }
  | { type: 'skill'; skillId: string }
  | { type: 'ultimate' }
  | { type: 'defend' }
  | { type: 'flee' }
  | { type: 'assist'; id: string };

export interface BattleLogEntry {
  id: number;
  round: number;
  actor?: Side;
  kind: 'basic' | 'skill' | 'ultimate' | 'defend' | 'flee' | 'info' | 'end';
  text: string;
  damage?: number;
  crit?: boolean;
  effectiveness?: 'strong' | 'weak' | 'neutral';
  target?: Side;
}

export interface BattleState {
  /** `exam-duel` = duel ujian; `lethal-encounter` = misi mematikan (Tahap 8). */
  context: 'exam-duel' | 'lethal-encounter';
  /** Misi yang sedang dijalani bila `context === 'lethal-encounter'`. */
  missionId?: string;
  enemyDefId: string;
  player: Combatant;
  enemy: Combatant;
  round: number;
  /** Sisa urutan giliran pada ronde ini (indeks 0 = bertindak sekarang). */
  queue: Side[];
  status: 'ongoing' | 'won' | 'lost' | 'fled';
  log: BattleLogEntry[];
  logCounter: number;
  startedFirst: Side;
  lastEvent: BattleLogEntry | null;
  /** Tahap 36 (v30): bantuan rekan & roh yang dibawa ke pertarungan (masing-masing sekali). */
  assists?: BattleAssist[];
}

// ---------------------------------------------------------------------------
// Jurnal, riwayat, state game
// ---------------------------------------------------------------------------

export interface JournalEntry {
  id: string;
  yang: string;
  judul: string;
  teks: string;
  usia: number;
}

export interface ChildhoodState {
  age: number; // 6..14
  step: 'event' | 'consequence' | 'training' | 'year-end';
  eventId: string;
  /** Pilihan event yang sudah dipilih (untuk menampilkan konsekuensi). */
  chosenIndex: number | null;
  trainingPicks: string[];
  /** Ringkasan perubahan tahun ini untuk layar year-end. */
  yearSummary: string[];
}

export interface StoryState {
  /** Tahap 26–31 (v20–v25): chapter aktif — 1 alur awal, 2 Misi Pertama, 3 Dungeon, 4 Serangan Ibu Kota, 5 Kuil Bawah Laut, 6 Hutan Penyihir, 7 Royal Knights. */
  chapter: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11;
  sceneIndex: number;
  revealed: number;
  chosenIndex: number | null;
}

export type ActivityCategory = 'latihan' | 'pekerjaan' | 'istirahat' | 'belajar';

export interface ActivityDef {
  id: string;
  category: ActivityCategory;
  name: string;
  description: string;
  icon: string;
  effects: EffectMap;
  /** HP yang terkuras oleh aktivitas ini (0/kosong = tidak menguras). */
  hpCost?: number;
  /** Lokasi tempat aktivitas ini bisa dilakukan; kosong = di mana saja (tahap 8.3). */
  lokasi?: string[];
  /** Syarat tambahan: keluarga, pangkat, pasukan, stat (tahap 8.3). */
  syarat?: EventRequirement;
}

export interface ActivityLogEntry {
  activityId: string;
  year: number;
  month: number;
}

/** Pilihan pada event bulanan (Fase 2). */
export interface MonthlyEventChoice {
  teks: string;
  efek?: EffectMap;
  /** Perubahan kebahagiaan (0..100), mis. +5 atau -4. */
  kebahagiaan?: number;
  clovers?: number;
  spins?: number;
  blessedSpins?: number;
  hasil: string;
  jurnal?: string;
}

/** Event kehidupan bulanan yang muncul di awal bulan dan menunggu pilihan pemain. */
export interface MonthlyEventDef {
  id: string;
  judul: string;
  teks: string;
  bobot: number;
  minAge?: number;
  /** Tahap 15: event perjalanan hanya dipicu saat berpindah lokasi, bukan pool tahunan. */
  perjalanan?: boolean;
  /** Syarat tambahan: keluarga, lokasi, pangkat, pasukan (tahap 8.3). */
  syarat?: EventRequirement;
  pilihan: MonthlyEventChoice[];
}

/** Misi pasukan Magic Knights: menaikkan pangkat dari Junior Kelas 5 sampai Wizard King. */
export interface MissionDef {
  id: string;
  name: string;
  description: string;
  icon: string;
  apCost: number;
  /** Indeks pangkat minimum pada RANKS untuk dapat mengambil misi ini. */
  minRank: number;
  effects: EffectMap;
  /** Clover yang didapat setiap kali misi ini selesai. */
  clovers?: number;
  /** Bonus Clover sekali saja saat misi ini pertama kali diselesaikan per kehidupan. */
  firstClearBonus?: number;
  /** Flag pemain yang wajib aktif sebelum misi ini tersedia (mis. undangan relasi). */
  syaratFlag?: string;
  /** Pesan syarat saat flag belum aktif. */
  syaratPesan?: string;
  /** Lokasi tempat misi ini bisa diambil; kosong = di mana saja (tahap 8.3). */
  lokasi?: string[];
  /** Syarat tambahan: keluarga, pangkat, pasukan, stat (tahap 8.3). */
  syarat?: EventRequirement;
  /** Tahap 8 (v13): misi ini memulai pertarungan berisiko mematikan dengan peringatan jelas. */
  lethal?: boolean;
  /** Musuh (id pada enemies.json) yang dihadapi pada pertarungan mematikan. */
  enemyId?: string;
  /** Tahap 15: misi khusus satu pasukan (hanya tampil & bisa diambil anggota pasukan itu). */
  squad?: SquadId;
}

/** Tahap 15: jalur karier tahunan yang memberi gaji & lembur. */
export interface CareerDef {
  id: string;
  name: string;
  icon: string;
  deskripsi: string;
  syarat?: {
    minAge?: number;
    minLevel?: number;
    minRank?: number;
    perluPasukan?: boolean;
    minStat?: Partial<Stats>;
  };
  gajiDasar: number;
  gajiPerLevel: number;
  /** Hadiah lembur sekali per tahun (biaya 1 AP). */
  lembur: { yul: number; exp: number; reputation?: number; stat?: Partial<Stats> };
  bonusTeks: string;
}

/** Tahap 15: barang pasar lokal yang dibeli dengan Yul di lokasi sekarang. */
export interface MarketGoodDef {
  id: string;
  name: string;
  deskripsi: string;
  icon: string;
  harga: number;
  /** Id lokasi yang menjual barang ini; kosong = tersedia di semua pasar. */
  lokasi?: string[];
  /** Batas pembelian per tahun (default 1). */
  batasPerTahun: number;
  efek?: EffectMap;
  kebahagiaan?: number;
  /** Jumlah luka yang disembuhkan (0/kosong = tidak menyembuhkan luka). */
  sembuhLuka?: number;
}

/** Tahap 25 (v19): properti yang dapat dibeli dengan Yul dan memberi pendapatan tiap tahun. */
export interface PropertyDef {
  id: string;
  name: string;
  /** Label kelas properti untuk UI, mis. "Sederhana" atau "Megah". */
  tier: string;
  deskripsi: string;
  icon: string;
  harga: number;
  /** Pendapatan Yul yang dibayarkan setiap Akhiri Tahun. */
  pendapatanTahunan: number;
  /** Tambahan kebahagiaan setiap Akhiri Tahun. */
  kebahagiaanTahunan: number;
  /** Reputasi sekali saat properti dibeli. */
  reputasi: number;
}

/** Tahap 40 (v34): syarat membuka usaha. */
export interface BusinessRequirement {
  minLevel: number;
  minReputation: number;
}

/** Tahap 40 (v34): usaha yang dapat dimiliki dan memberi pendapatan bersih tiap Akhiri Tahun. */
export interface BusinessDef {
  id: string;
  name: string;
  /** Label kelas usaha untuk UI, mis. "Rintisan" atau "Mapan". */
  tier: string;
  deskripsi: string;
  icon: string;
  harga: number;
  /** Pendapatan kotor per tahun sebelum biaya operasional. */
  pendapatanTahunan: number;
  /** Biaya operasional per tahun. */
  biayaTahunan: number;
  kebahagiaanTahunan: number;
  reputasi: number;
  syarat: BusinessRequirement;
}

/** Tahap 40 (v34): komoditas pasar lanjutan — dibeli di kota sumber, dijual untung di kota tujuan. */
export interface TradeGoodDef {
  id: string;
  name: string;
  deskripsi: string;
  icon: string;
  hargaBeli: number;
  hargaJual: number;
  /** Lokasi tempat komoditas ini bisa dibeli. */
  lokasiBeli: string[];
  /** Lokasi tempat komoditas ini bisa dijual dengan harga tinggi. */
  lokasiJual: string[];
  /** Batas pembelian per tahun per komoditas. */
  batasBeliPerTahun: number;
}

/** Hadiah kode (mirip fitur Codes di BitGrimoire). */
export interface CodeReward {
  spins?: number;
  blessedSpins?: number;
  clovers?: number;
  yul?: number;
}

export interface CodeDef {
  code: string;
  hadiah: CodeReward;
  keterangan: string;
}

/** Satu kartu takdir (Ras, Keluarga, Tempat Lahir, Sifat) dengan bobot dan kelangkaan. */
export interface FateCardDef {
  name: string;
  rarity: Rarity;
  weight: number;
  /** Efek statistik kartu (dipakai untuk Ras): diterapkan saat kartu didapat. */
  effects?: EffectMap;
  /** Keterangan singkat kartu di panel Takdir. */
  description?: string;
}

/** Kategori kartu takdir beserta daftar kartunya (urutan = slot 0..3). */
export interface FateCategoryDef {
  id: string;
  name: string;
  cards: FateCardDef[];
}

/** Efek barang di Toko Clover. */
export type ShopEffect = 'ap' | 'spins' | 'blessedSpins' | 'stat' | 'exp' | 'heal';

/** Barang yang dapat dibeli dengan Clover di Toko Clover. */
export interface ShopItemDef {
  id: string;
  name: string;
  description: string;
  icon: string;
  cost: number;
  effect: ShopEffect;
  amount: number;
  stat?: StatKey;
  /** true = hanya bisa dibeli sekali (tercatat di `gear`). */
  once: boolean;
}

/** Kalender, AP bulanan, dan denyut kehidupan di fase dashboard (v4: Takdir & Toko Clover). */
export interface ActionState {
  year: number;
  month: number; // 1..12
  ap: number;
  apMax: number;
  recent: ActivityLogEntry[];
  /** Kebahagiaan 0..100; memengaruhi hasil beberapa event. */
  happiness: number;
  /** Event bulanan yang menunggu pilihan pemain (null bila tidak ada). */
  pendingEventId: string | null;
  /** Peristiwa dunia bercabang yang menunggu pilihan pemain (v12, null bila tidak ada). */
  pendingWorldEventId: string | null;
  /** Mata uang Clover (didapat dari event dan kode). */
  clovers: number;
  /** Putaran Takdir biasa (token putaran gratis). */
  spins: number;
  /** Putaran Diberkati (hasil minimal Legendaris). */
  blessedSpins: number;
  /** Total misi pasukan yang telah diselesaikan. */
  missionsDone: number;
  /** Kode yang sudah ditukar (tidak bisa ditukar dua kali). */
  codesRedeemed: string[];
  /** Tiket Takdir untuk mengundi kartu takdir. */
  tickets: number;
  /** Jumlah putaran tanpa Epik+ (jaminan aktif saat mencapai 10). */
  pity: number;
  /** Indeks kartu hasil undian per slot kategori takdir (kosong = belum diundi). */
  fateCards: number[];
  /** Kunci per slot kategori takdir (slot terkunci tidak ikut diundi ulang). */
  fateLocks: boolean[];
  /** Barang sekali-beli yang sudah dimiliki (mis. pedang, zirah). */
  gear: string[];
  /** Misi yang sudah pernah diselesaikan pada kehidupan ini (untuk bonus pertama). */
  clearedMissions: string[];
  /** Jumlah pembelian AP Ekstra bulan ini (menaikkan harga bertingkat). */
  apPurchases: number;
  /** Luka yang ditanggung (0..3): menurunkan plafon HP sampai diobati. */
  wounds: number;
  /** Tahap 13 (v15): perlengkapan yang dimiliki (id equipment) & yang sedang dipakai per slot. */
  ownedEquipment: string[];
  equipment: EquipmentState;
  /** Tahap 15 (v16): karier yang sedang dijalani (id careers.json) atau null. */
  careerId: string | null;
  /** Tahun saat lembur karier sudah dipakai (sekali per tahun); null = belum. */
  careerOvertimeYear: number | null;
  /** Tahap 15 (v16): jumlah pembelian tiap barang pasar pada tahun berjalan (direset tiap Akhiri Tahun). */
  marketBought: Record<string, number>;
  /** Tahap 25 (v19): properti yang dimiliki (id properties.json); memberi pendapatan sewa tiap Akhiri Tahun. */
  properties: string[];
  /** Tahap 40 (v34): usaha yang dimiliki (id businesses.json); memberi pendapatan bersih tiap Akhiri Tahun. */
  businesses: string[];
  /** Tahap 40 (v34): stok komoditas dagang yang belum terjual (id tradeGoods.json → jumlah). */
  tradeStock: Record<string, number>;
  /** Tahap 40 (v34): jumlah pembelian komoditas tiap tahun berjalan (direset tiap Akhiri Tahun). */
  tradeBought: Record<string, number>;
}

export type EquipmentSlot = 'weapon' | 'zirah' | 'sepatu' | 'jimat';

/** Perlengkapan yang sedang dipakai (id item atau null). */
export interface EquipmentState {
  weapon: string | null;
  zirah: string | null;
  sepatu: string | null;
  jimat: string | null;
}

/** Definisi satu perlengkapan (senjata/zirah/sepatu/jimat) dengan kelangkaan. */
export interface EquipmentDef {
  id: string;
  name: string;
  slot: EquipmentSlot;
  /** Jenis aset: sword/dagger/hammer/spear/staff/wand atau zirah/sepatu/jimat. */
  kind: string;
  rarity: Rarity;
  rarityLabel: string;
  cost: number;
  effects: EffectMap;
  assetKey: string;
  deskripsi: string;
}

/** Jenis catatan dalam Kronik Kerajaan. */
export type ChronicleKind = 'kanon' | 'terjadi' | 'alternatif';

/** Satu catatan peristiwa dunia di Kronik Kerajaan. */
export interface ChronicleEntry {
  id: string;
  tahun: number;
  bulan: number;
  judul: string;
  teks: string;
  jenis: ChronicleKind;
  sebab?: string;
}

/** Keadaan dunia yang berjalan paralel dengan kehidupan pemain (v9). */
export interface WorldState {
  /** Lokasi pemain saat ini (id pada `worldLocations.json`). */
  locationId: string;
  /** Lokasi yang pernah dikunjungi pada kehidupan ini (v11). */
  visitedLocations: string[];
  chronicle: ChronicleEntry[];
  flags: Record<string, number | boolean>;
  factionStandings: Record<string, number>;
  firedWorldEvents: string[];
  /** v32 (Tahap 38): pilihan yang diambil pada tiap peristiwa bercabang (id → indeks pilihan). */
  branchChoices: Record<string, number>;
}

export type WorldEventSource = '[BC]' | '[USULAN]' | '[REF]';

// ---------------------------------------------------------------------------
// Peta dunia & perjalanan (v11)
// ---------------------------------------------------------------------------

export type WorldKingdomId = 'clover' | 'diamond' | 'heart' | 'spade';

export interface WorldKingdomDef {
  id: WorldKingdomId;
  name: string;
  semboyan: string;
  /** Kelas warna Tailwind untuk kartu kerajaan. */
  warna: string;
  ringkasan: string;
}

/** Syarat membuka sebuah lokasi. Semua syarat yang ada harus terpenuhi. */
export interface WorldGate {
  usiaMin?: number;
  /** Indeks pangkat minimum pada RANKS. */
  pangkatMin?: number;
  reputasiMin?: number;
  misiMin?: number;
  /** Flag yang wajib aktif (mis. akses dari relasi karakter kanon). */
  izinFlag?: string;
  /** Wajib sudah bergabung dengan pasukan Magic Knights. */
  perluPasukan?: boolean;
}

export type LocationDanger = 'aman' | 'rendah' | 'sedang' | 'tinggi';

/** Koordinat pin pada peta dunia, dalam persen (0–100) ruang peta. */
export interface MapPoint {
  x: number;
  y: number;
}

/**
 * Bonus tetap yang berlaku selama pemain berada di lokasi ini (v11).
 * Nilai 1.15 berarti hadiah sejenis di lokasi ini menjadi 115%.
 */
export interface LocationBonus {
  /** Pengali perolehan EXP dari aktivitas. */
  exp?: number;
  /** Pengali perolehan Yul dari aktivitas. */
  yul?: number;
  /** Pengali perolehan Mana dari aktivitas. */
  mana?: number;
}

export interface WorldLocationDef {
  id: string;
  name: string;
  kingdom: WorldKingdomId;
  /** Wilayah di dalam kerajaan (mis. Forsaken Realm). */
  realm?: string;
  deskripsi: string;
  ikon: string;
  bahaya: LocationDanger;
  /** Posisi pin pada peta dunia. */
  peta: MapPoint;
  bonus?: LocationBonus;
  /**
   * Biaya perjalanan menuju lokasi ini. Yul selalu dibayar; `ap` hanya dipakai
   * untuk perjalanan antar-kerajaan (di dalam kerajaan yang sama perjalanan
   * tidak memakai AP).
   */
  biaya: { ap?: number; yul: number };
  gerbang?: WorldGate;
  /** Aktivitas yang hanya bisa dilakukan di sini (id pada activities.json). */
  aktivitasLokal?: string[];
  /** Misi yang hanya bisa diambil di sini (id pada missions.json). */
  misiLokal?: string[];
  sumber: WorldEventSource;
}

export interface WorldMapData {
  kingdoms: WorldKingdomDef[];
  locations: WorldLocationDef[];
}

export interface WorldEventCondition {
  minAge?: number;
  flags?: Record<string, number | boolean>;
}

export interface WorldEventEffect {
  flags?: Record<string, number | boolean>;
  factionStandings?: Record<string, number>;
}

/** Peristiwa dunia berjangkar kalender (timeline paralel era Asta/Yuno). */
export interface WorldEventDef {
  id: string;
  year: number;
  month: number; // 1..12
  judul: string;
  ringkasan: string;
  /** true = peristiwa kanon Black Clover; false = usulan dunia game ini. */
  canon: boolean;
  sumber: WorldEventSource;
  syarat?: WorldEventCondition;
  efek?: WorldEventEffect;
}

// ---------------------------------------------------------------------------
// Peristiwa dunia bercabang / alternate timeline (v12)
// ---------------------------------------------------------------------------

/** Syarat sebuah peristiwa dunia bercabang. Semua syarat yang ada harus terpenuhi. */
export interface WorldBranchEventCondition {
  /** Flag dunia yang wajib bernilai tertentu. */
  flags?: Record<string, number | boolean>;
  /** Pengaruh faksi minimal (mis. { clover: 2 }); faksi yang belum tercatat dihitung 0. */
  factionStandings?: Record<string, number>;
  /** Relasi karakter kanon minimal. */
  canonRelations?: WorldRelationCondition[];
  /** Pemain harus berada di lokasi ini (id pada worldLocations.json). */
  locationId?: string;
}

export interface WorldRelationCondition {
  /** Id karakter kanon (mis. "asta"). */
  id: string;
  minAffinity?: number;
  minTrust?: number;
  /** true = karakter harus masih hidup; false = harus sudah gugur. */
  alive?: boolean;
}

/** Efek eksplisit satu pilihan peristiwa dunia bercabang. */
export interface WorldEventChoiceEffects {
  /** Flag dunia yang diubah (world.flags). */
  flags?: Record<string, number | boolean>;
  /** Perubahan pengaruh faksi (delta, dijepit -100..100). */
  factionStandings?: Record<string, number>;
  /** Perubahan relasi karakter kanon (affinity/trust berupa delta). */
  canonRelations?: WorldRelationEffect[];
  /** Akses yang dibuka; disimpan sebagai flag pemain `akses_<id>`. */
  akses?: string[];
  /** Perubahan harga Toko Clover dalam persen (mis. -15 = diskon 15%). */
  harga?: number;
  /** Flag pemain tambahan (state.flags). */
  playerFlags?: string[];
  /** Catatan Kronik alternatif bila ingin judul/teks khusus. */
  kronik?: { judul: string; teks: string };
}

export interface WorldRelationEffect {
  id: string;
  /** Perubahan affinity (delta). */
  affinity?: number;
  /** Perubahan trust (delta). */
  trust?: number;
  /** Status hidup karakter setelah peristiwa. */
  alive?: boolean;
}

export interface WorldBranchChoice {
  teks: string;
  /** Ringkasan akibat yang terlihat sebelum memilih. */
  ringkasan?: string;
  efek: WorldEventChoiceEffects;
}

/** Peristiwa dunia bercabang: pilihan pemain mengubah dunia & Kronik secara permanen. */
export interface WorldBranchEventDef {
  id: string;
  judul: string;
  ringkasan: string;
  /** Jatuh tempo pada tahun kalender ini (bersama `month`). */
  year?: number;
  /** Jatuh tempo pada bulan kalender ini (bersama `year`). */
  month?: number;
  /** Pemicu alternatif: peristiwa jatuh tempo begitu flag dunia ini aktif. */
  pemicuFlag?: string;
  /** Syarat utama; bila tidak terpenuhi saat jatuh tempo, `fallback` yang berjalan. */
  syarat?: WorldBranchEventCondition;
  pilihan: WorldBranchChoice[];
  /** Hasil berbeda per pilihan; indeks mengikuti `pilihan`. */
  hasilPerPilihan?: Array<{ judul: string; teks: string }>;
  /** Hasil bila syarat utama tidak terpenuhi saat jatuh tempo (tanpa pilihan pemain). */
  fallback: { judul: string; teks: string };
  sumber: WorldEventSource;
  provisional?: true;
}

// ---------------------------------------------------------------------------
// Karakter kanon & relasi (v10)
// ---------------------------------------------------------------------------

export type CanonCharacterSource = '[BC]' | '[REF]' | '[USULAN]';

export interface CanonAvailability {
  /** Bulan (1..12) saat karakter bisa ditemui; kosong = kapan saja. */
  bulan?: number[];
  /** Id lokasi dunia; kosong = di mana saja. */
  lokasi?: string[];
}

export interface CanonRelationshipRules {
  suka: string[];
  tidakSuka: string[];
}

export interface CanonDialogRequirement {
  minAffinity?: number;
  minTrust?: number;
  /** Flag pemain yang wajib aktif. */
  flag?: string;
  /** Teks syarat yang ditampilkan saat pilihan terkunci. */
  label?: string;
}

/** Efek eksplisit sebuah pilihan dialog kanon. */
export interface CanonChoiceEffects {
  affinity?: number;
  trust?: number;
  reputation?: number;
  /** Flag pemain yang diaktifkan (state.flags). */
  flags?: string[];
  /** Akses yang dibuka; disimpan sebagai flag `akses_<id>`. */
  akses?: string[];
  /** Id barang Toko Clover yang diberikan (diterapkan tanpa biaya Clover). */
  item?: string;
  /** Flag dunia yang diubah; bila ada, interaksi dicatat di Kronik sebagai alternatif. */
  worldFlags?: Record<string, number | boolean>;
  kronik?: { judul: string; teks: string };
}

export interface CanonDialogChoice {
  teks: string;
  balasan: string;
  efek: CanonChoiceEffects;
  /** Id node lanjutan setelah balasan ini; tanpa `next` percakapan selesai. */
  next?: string;
  syarat?: CanonDialogRequirement;
}

export interface CanonDialogNode {
  id: string;
  teks: string;
  pilihan: CanonDialogChoice[];
}

export interface CanonAttitudeLines {
  suka: string;
  netral: string;
  tidakSuka: string;
}

export interface CanonEventTrigger {
  id: string;
  deskripsi: string;
  minAffinity?: number;
  minTrust?: number;
}

export interface CanonCharacterDef {
  id: string;
  name: string;
  squad: string;
  /** Tahap 13: peran NPC untuk potret & sprite idle warga (npc/{role}/). */
  role?: string;
  profil: string;
  personalityTags: string[];
  goals: string[];
  availability: CanonAvailability;
  relationshipRules: CanonRelationshipRules;
  dialog: CanonDialogNode[];
  eventTriggers: CanonEventTrigger[];
  /** Kalimat pembuka sesuai sikap karakter terhadap pemain. */
  sikap?: CanonAttitudeLines;
  sumber: CanonCharacterSource;
  provisional?: true;
}

/** Relasi pemain dengan satu karakter kanon. */
export interface CanonRelation {
  affinity: number;
  trust: number;
  met: boolean;
  alive: boolean;
  /** Indeks bulan absolut interaksi terakhir: (tahun - 1) * 12 + bulan. */
  lastMonth?: number;
  /** Id node dialog yang sudah dijawab pada kunjungan bulan ini. */
  answered?: string[];
  /** Node dialog yang sudah dicapai pada kunjungan bulan ini. */
  reached?: string[];
}

/** Pasangan chemistry antar karakter (data/chemistry.json) — Tahap 37 (v31). */
export interface ChemistryDef {
  id: string;
  /** Id karakter pertama (id kanon atau id anggota pasukan). */
  a: string;
  b: string;
  nama: string;
  deskripsi: string;
  bonus: PartyBonus;
}

/** Ikatan pemain dengan satu anggota pasukan (Tahap 37, v31). */
export interface SquadBond {
  /** Jumlah sesi latihan bersama anggota ini. */
  sesi: number;
  /** Indeks tahun terakhir berlatih bersama, agar tidak diulang di tahun yang sama. */
  lastYear?: number;
}

export type CanonAttitude = 'suka' | 'netral' | 'tidak-suka';

export type Phase =
  | 'create'
  | 'childhood'
  | 'grimoire'
  | 'story'
  | 'exam'
  | 'battle'
  | 'squad'
  | 'dashboard'
  | 'epilogue'
  /** v18: pemilihan klan, ras, dan undian trait sebelum generasi baru dibuat. */
  | 'rebirth';

/** Warisan lintas kehidupan: ringkasan generasi yang sudah selesai. */
export interface LegacyState {
  /** Jumlah kehidupan yang sudah ditutup. */
  lives: number;
  /** Pangkat terbaik yang pernah dicapai. */
  bestRank: string;
  /** Akumulasi reputasi dari semua kehidupan. */
  totalReputation: number;
  /** Nama generasi sebelumnya (maks. 8 terakhir). */
  names: string[];
  /** v13: gelar keluarga yang terkumpul lintas generasi. */
  titles?: string[];
  /** v13: nama pusaka keluarga (barang berharga mendiang, tanpa stat). */
  heirlooms?: string[];
  /** v13: porsi Yul mendiang yang diwariskan (dibawa penerus). */
  inheritedYul?: number;
  /** v13: sebab berakhirnya kehidupan terakhir. */
  causeOfDeath?: string;
  /** v13: usia saat kehidupan terakhir berakhir. */
  ageAtDeath?: number;
  /** v13: catatan sejarah penting yang dikenang keluarga. */
  chronicleHighlights?: string[];
  /** Tahap 16 (v17): nama pasangan mendiang (bila pernah menikah). */
  partnerName?: string;
  /** Tahap 16 (v17): anak-anak yang diteruskan ke generasi berikutnya. */
  children?: LegacyChild[];
  /** Tahap 17 (v18): jumlah rebirth yang sudah dijalani (maks. REBIRTH_MAX). */
  rebirths?: number;
  /** Tahap 17 (v18): klan keluarga yang dipilih saat rebirth terakhir. */
  clanId?: string | null;
  /** Tahap 17 (v18): ras keluarga yang dipilih saat rebirth terakhir. */
  raceId?: string | null;
  /** Tahap 17 (v18): trait yang menumpuk dari setiap rebirth (id traits.json). */
  traits?: string[];
}

/**
 * Tahap 17 (v18): klan keluarga. Dipilih pemain saat rebirth dan menumpuk
 * bersama bonus warisan lama sebagai bonus permanen generasi berikutnya.
 */
export interface ClanDef {
  id: string;
  name: string;
  /** Julukan singkat klan untuk chip. */
  gelar: string;
  description: string;
  warna: string;
  /** Nama ikon Lucide. */
  ikon: string;
  effects: EffectMap;
}

/** Tahap 17 (v18): ras generasi. Memberi bonus besar sekaligus penalti. */
export interface RaceDef {
  id: string;
  name: string;
  description: string;
  warna: string;
  ikon: string;
  effects: EffectMap;
  /** Penalti ras (diterapkan setelah bonus). */
  penalti?: EffectMap;
}

/** Tahap 17 (v18): trait yang diundi saat rebirth. */
export interface TraitDef {
  id: string;
  name: string;
  description: string;
  rarity: Rarity;
  /** Bobot undian trait. */
  weight: number;
  effects: EffectMap;
}

/** Tahap 17 (v18): hasil rebirth yang disimpan pada warisan. */
export interface RebirthRecord {
  /** Klan yang dipilih. */
  clanId: string;
  /** Ras yang dipilih. */
  raceId: string;
  /** Trait yang terundi pada rebirth ini. */
  traitId: string;
  /** Kehidupan ke berapa rebirth ini terjadi. */
  lives: number;
}

/** Tahap 16 (v17): catatan anak yang diwariskan ke generasi berikutnya. */
export interface LegacyChild {
  id: string;
  name: string;
  bornYear: number;
  /** Warisan yang dibawa anak ini ke generasi berikutnya. */
  bonus: { maxHp: number; maxMana: number; magicPower: number; luck: number };
  /** Ringkasan sifat/warisan anak untuk teks. */
  warisan: string;
}

/** Tahap 16 (v17): kemajuan pendekatan dengan satu kandidat pasangan. */
export interface CourtshipEntry {
  /** Kedekatan 0..100. */
  affinity: number;
  /** Kepercayaan 0..100. */
  trust: number;
  /** Sudah pernah didekati. */
  met: boolean;
  /** Tahun terakhir kali mendekati (sekali per tahun per kandidat). */
  lastYear: number | null;
}

/** Tahap 16 (v17): anak yang lahir dalam kehidupan ini. */
export interface ChildRecord extends LegacyChild {
  /** Tahun lahir pada kalender tahunan. */
  bornYear: number;
  /** Jumlah latihan yang sudah diterima (menambah warisan). */
  latihan: number;
  /** Tahun latihan terakhir (sekali per tahun per anak). */
  latihanTahun: number | null;
  /** Sifat turunan dari pasangan (teks). */
  sifat: string;
}

/** Tahap 16 (v17): keadaan romansa, pernikahan, dan anak pada satu kehidupan. */
export interface RomanceState {
  /** Id pasangan yang sedang dekat/resmi, atau null. */
  partnerId: string | null;
  /** Tahun saat hubungan resmi menjadi sepasang kekasih. */
  partnerSince: number | null;
  /** Tahun saat menikah, atau null bila belum. */
  marriedYear: number | null;
  /** Kemajuan pendekatan per kandidat pasangan. */
  courtship: Record<string, CourtshipEntry>;
  /** Anak yang sudah lahir pada kehidupan ini. */
  children: ChildRecord[];
}

/** Tahap 16 (v17): definisi kandidat pasangan. */
export interface PartnerDef {
  id: string;
  name: string;
  peran: string;
  deskripsi: string;
  kutipan: string;
  /** Nama ikon Lucide untuk kartu. */
  icon: string;
  /** Lokasi tempat kandidat bisa didekati. */
  lokasi: string[];
  /** Tag pemain yang disukai. */
  suka: string[];
  /** Tag pemain yang tidak disukai. */
  tidakSuka: string[];
  /** Syarat resmi menjadi kekasih. */
  syarat: { minAge: number; minAffinity: number; minTrust: number };
  /** Warisan anak: bonus stat untuk generasi berikutnya. */
  warisanAnak: { maxHp: number; maxMana: number; magicPower: number; luck: number };
  /** Ringkasan warisan anak untuk teks. */
  warisanNama: string;
  /** Warna chip kartu. */
  warna: string;
}

/** Tahap 8 (v13): jenis akhir kehidupan. */
export type DeathCause = 'usia tua' | 'pensiun' | 'gugur';

/** Tahap 8 (v13): pengaturan risiko kematian. `legacy` = encounter mematikan bisa menamatkan kehidupan. */
export type DeathRisk = 'legacy' | 'safe';

/** Tahap 8 (v13): ringkasan hidup mendiang yang disimpan di save agar epilog tidak hilang. */
export interface EpilogueSummary {
  cause: DeathCause;
  /** Kalimat penyebab kematian/pensiun untuk ditampilkan. */
  causeLabel: string;
  age: number;
  name: string;
  rank: string;
  level: number;
  squadName: string | null;
  /** Gelar yang disandang semasa hidup. */
  titles: string[];
  /** Pencapaian terakhir (dari jurnal Pencapaian/Promosi). */
  achievements: string[];
  /** Relasi penting dengan karakter kanon (yang sudah ditemui). */
  relations: Array<{ id: string; name: string; affinity: number; trust: number }>;
  /** Aset yang ditinggalkan. */
  assets: { yul: number; clovers: number; gear: number; inheritedYul: number; heirlooms: string[] };
  /** Catatan sejarah/Kronik penting. */
  chronicleHighlights: string[];
}

export interface GameState {
  version: number;
  phase: Phase;
  seed: number;
  rngState: number;
  createdAt: string;
  turn: number;
  character: Character;
  childhood: ChildhoodState;
  story: StoryState;
  grimoire: Grimoire;
  exam: ExamState | null;
  battle: BattleState | null;
  offers: SquadId[];
  relationships: Record<string, number>;
  flags: Flags;
  journal: JournalEntry[];
  journalCounter: number;
  /** Giliran terakhir tiap event muncul (untuk cooldown). */
  eventHistory: Record<string, number>;
  /** Kalender bulanan, AP, dan riwayat aktivitas terakhir (v2). */
  actions: ActionState;
  /** Warisan kehidupan sebelumnya yang dibawa ke kehidupan ini (v5). */
  legacy: LegacyState;
  /** Timeline dunia paralel dan Kronik Kerajaan (v9). */
  world: WorldState;
  /** Relasi pemain dengan karakter kanon Black Clover (v10). */
  canonRelations: Record<string, CanonRelation>;
  /** Ringkasan hidup mendiang saat fase epilog (v13); null selama masih hidup. */
  epilogue: EpilogueSummary | null;
  /** Romansa, pernikahan, dan anak (Tahap 16 / v17). */
  romance: RomanceState;
  /** Rekan seperjuangan & roh iblis (Tahap 36 / v30). */
  party: PartyState;
  /** Ikatan dengan anggota pasukan (Tahap 37 / v31). */
  squadBonds: Record<string, SquadBond>;
}

export interface SaveEnvelope {
  version: number;
  savedAt: string;
  state: GameState;
}

export interface Settings {
  sound: boolean;
  /** Tahap 24: musik latar ambient sintetis (butuh `sound` aktif). */
  music: boolean;
  reduceAnimations: boolean;
  showHints: boolean;
  /** Tahap 8 (v13): `legacy` (bawaan) = kematian di encounter mematikan; `safe` = kalah hanya pingsan. */
  deathRisk: DeathRisk;
}

export interface SlotInfo {
  index: number;
  exists: boolean;
  name?: string;
  age?: number;
  phase?: Phase;
  level?: number;
  savedAt?: string;
  squad?: string | null;
}
