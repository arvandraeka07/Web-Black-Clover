// Pembaca manifest aset pixel-art orisinal (public/pixel-assets/manifest.json).
// Semua fungsi di sini murni dan hanya memetakan id game -> path gambar + metadata frame.
// Gambar gagal dimuat tidak pernah membuat game crash: komponen memakai fallback lama.

import manifestJson from './pixelAssetsManifest.json';
import type { Appearance, Gender } from '../types/game';

export interface PixelAssetMeta {
  w: number;
  h: number;
  frameWidth?: number;
  frameHeight?: number;
  frames?: number;
  fps?: number;
  /** Ukuran potong 9-slice untuk panel/tombol/bingkai bar. */
  slice?: number;
  glyph?: string;
}

export const PIXEL_MANIFEST = manifestJson as Record<string, PixelAssetMeta>;

/** Folder publik aset (disajikan dari `public/pixel-assets/`). */
export function pixelAssetUrl(key: string): string {
  return `/pixel-assets/${key}`;
}

export function pixelAssetMeta(key: string): PixelAssetMeta | undefined {
  return PIXEL_MANIFEST[key];
}

export function hasPixelAsset(key: string): boolean {
  return key in PIXEL_MANIFEST;
}

export type CharacterSpriteKey = 'raka' | 'sekar' | 'bima' | 'ratih' | 'jati' | 'lintang' | 'kael';
export type SpriteAnim = 'idle' | 'run' | 'attack' | 'cast' | 'hurt' | 'ko';
export const SPRITE_ANIMS: SpriteAnim[] = ['idle', 'run', 'attack', 'cast', 'hurt', 'ko'];

export type MonsterSpriteKey = 'slime' | 'wolf' | 'golem' | 'wraith' | 'bandit';
export type MonsterAnim = 'idle' | 'attack' | 'hurt';
export const MONSTER_SPRITES: MonsterSpriteKey[] = ['slime', 'wolf', 'golem', 'wraith', 'bandit'];

export type BossSpriteKey = 'golem-lumut' | 'hantu-merah' | 'raja-lendir' | 'serigala-bara';
export const BOSS_SPRITES: BossSpriteKey[] = ['golem-lumut', 'hantu-merah', 'raja-lendir', 'serigala-bara'];

/** Kapten original beranimasi (captains/kapten-01..09) — satu per pasukan lewat tabel di bawah. */
export type KaptenSpriteKey =
  | 'kapten-01' | 'kapten-02' | 'kapten-03' | 'kapten-04' | 'kapten-05'
  | 'kapten-06' | 'kapten-07' | 'kapten-08' | 'kapten-09';
export const KAPTEN_SPRITES: KaptenSpriteKey[] = [
  'kapten-01', 'kapten-02', 'kapten-03', 'kapten-04', 'kapten-05', 'kapten-06', 'kapten-07', 'kapten-08', 'kapten-09',
];

/** Tabel pemetaan pasukan (squads.json) -> kapten original beranimasi. */
export const SQUAD_CAPTAIN_SPRITE: Record<string, KaptenSpriteKey> = {
  'golden-dawn': 'kapten-01',
  'black-bulls': 'kapten-02',
  'silver-eagles': 'kapten-03',
  'crimson-lion-kings': 'kapten-04',
  'blue-rose': 'kapten-05',
  'coral-peacocks': 'kapten-06',
  'green-mantises': 'kapten-07',
  'purple-orcas': 'kapten-08',
  'aqua-deer': 'kapten-09',
};

/** Sprite kapten original (64×64 per frame): idle/attack/cast/hurt. */
export function captainSprite(squadId: string, anim: 'idle' | 'attack' | 'cast' | 'hurt' = 'idle'): SpriteAsset | null {
  const key = SQUAD_CAPTAIN_SPRITE[squadId];
  if (!key) return null;
  return resolveSprite([`captains/${key}/${anim}.png`, `captains/${key}/idle.png`]);
}

/** Potret kapten original 44×44 (cadangan bila nama kapten tidak punya potret lembar kapten). */
export function captainPotretKey(squadId: string): string | null {
  const key = SQUAD_CAPTAIN_SPRITE[squadId];
  if (!key) return null;
  const asset = `captains/${key}/potret.png`;
  return hasPixelAsset(asset) ? asset : null;
}

/** Karakter pemain memakai salah satu sprite orisinal berdasarkan gender + gaya rambut. */
export function playerSpriteKey(input: { gender?: Gender; appearance?: Pick<Appearance, 'hairStyle'> }): CharacterSpriteKey {
  const style = input.appearance?.hairStyle ?? 'short';
  if (input.gender === 'female') {
    if (style === 'long') return 'ratih';
    if (style === 'spiky') return 'jati';
    return 'sekar';
  }
  if (input.gender === 'other') return 'lintang';
  if (style === 'spiky') return 'bima';
  if (style === 'long') return 'lintang';
  return 'raka';
}

export interface SpriteAsset {
  /** Kunci manifest, mis. `characters/raka/idle.png`. */
  key: string;
  meta: PixelAssetMeta;
}

function resolveSprite(candidates: string[]): SpriteAsset | null {
  for (const key of candidates) {
    const meta = PIXEL_MANIFEST[key];
    if (meta) return { key, meta };
  }
  return null;
}

/** Sprite animasi karakter (64×64 per frame); animasi yang tidak ada jatuh ke idle. */
export function characterSpriteSprite(charKey: CharacterSpriteKey, anim: SpriteAnim): SpriteAsset | null {
  return resolveSprite([
    `characters/${charKey}/${anim}.png`,
    `characters/${charKey}/idle.png`,
    'characters/raka/idle.png',
  ]);
}

/** Sprite monster (64×64 per frame): idle / attack / hurt; fallback ke idle lalu null. */
export function monsterSpriteSprite(key: MonsterSpriteKey, anim: MonsterAnim = 'idle'): SpriteAsset | null {
  return resolveSprite([`monsters/${key}/${anim}.png`, `monsters/${key}/idle.png`]);
}

/** Sprite bos (128×128 per frame): idle / attack / hurt; fallback ke monster biasa. */
export function bossSpriteSprite(key: BossSpriteKey, anim: MonsterAnim = 'idle'): SpriteAsset | null {
  return resolveSprite([`bos/${key}/${anim}.png`, `bos/${key}/idle.png`]);
}

/** Potret karakter 40×40. */
export function characterPortrait(charKey: CharacterSpriteKey): string | null {
  const key = `characters/${charKey}/portrait.png`;
  return hasPixelAsset(key) ? key : null;
}

/**
 * Sprite lawan pertarungan: Kael memakai sprite karakternya; iblis reruntuhan memakai bos
 * `hantu-merah`; musuh lain dipetakan deterministik ke salah satu monster.
 */
export function enemySpriteKey(
  enemyDefId: string,
  enemyName = '',
): { kind: 'character'; key: CharacterSpriteKey } | { kind: 'monster'; key: MonsterSpriteKey } | { kind: 'boss'; key: BossSpriteKey } {
  const id = enemyDefId.toLowerCase();
  const name = enemyName.toLowerCase();
  if (id === 'kael' || name.includes('kael')) return { kind: 'character', key: 'kael' };
  if (id.includes('iblis') || name.includes('iblis') || name.includes('hantu') || name.includes('wraith')) {
    return { kind: 'boss', key: 'hantu-merah' };
  }
  if (id.includes('raja-lendir') || name.includes('raja lendir')) return { kind: 'boss', key: 'raja-lendir' };
  if (id.includes('golem-lumut') || name.includes('golem lumut')) return { kind: 'boss', key: 'golem-lumut' };
  if (id.includes('serigala-bara') || name.includes('serigala bara')) return { kind: 'boss', key: 'serigala-bara' };
  if (id.includes('lendir') || id.includes('slime') || name.includes('lendir') || name.includes('slime')) return { kind: 'monster', key: 'slime' };
  if (id.includes('arwah') || id.includes('wraith') || id.includes('kabut') || name.includes('arwah') || name.includes('wraith')) return { kind: 'monster', key: 'wraith' };
  if (id.includes('golem') || name.includes('golem') || name.includes('batu')) return { kind: 'monster', key: 'golem' };
  if (id.includes('serigala') || name.includes('serigala') || name.includes('wolf')) return { kind: 'monster', key: 'wolf' };
  if (id.includes('bandit') || name.includes('bandit') || name.includes('penyamun')) return { kind: 'monster', key: 'bandit' };
  const hash = [...id].reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  return { kind: 'monster', key: MONSTER_SPRITES[hash % MONSTER_SPRITES.length] ?? 'slime' };
}

export type EffectElement =
  | 'blood'
  | 'dark'
  | 'earth'
  | 'fire'
  | 'healing'
  | 'ice'
  | 'light'
  | 'lightning'
  | 'plant'
  | 'poison'
  | 'sand'
  | 'spatial'
  | 'steel'
  | 'time'
  | 'water'
  | 'wind';
export type EffectType = 'projectile' | 'slash' | 'impact' | 'shield' | 'heal';
export const EFFECT_ELEMENTS: EffectElement[] = [
  'blood', 'dark', 'earth', 'fire', 'healing', 'ice', 'light', 'lightning',
  'plant', 'poison', 'sand', 'spatial', 'steel', 'time', 'water', 'wind',
];

/** Peta atribut -> unsur efek pixel-art. Atribut tanpa folder efek sendiri memakai unsur terdekat. */
const ATTRIBUTE_ELEMENT: Record<string, EffectElement> = {
  fire: 'fire',
  flame: 'fire',
  ash: 'fire',
  lava: 'fire',
  water: 'water',
  bubble: 'water',
  'ice-wedge': 'ice',
  ice: 'ice',
  snow: 'ice',
  crystal: 'ice',
  wind: 'wind',
  air: 'wind',
  vortex: 'wind',
  wing: 'wind',
  sound: 'wind',
  song: 'wind',
  earth: 'earth',
  vine: 'earth',
  'world-tree': 'plant',
  tree: 'plant',
  'cherry-blossom': 'plant',
  rose: 'plant',
  stone: 'earth',
  rock: 'earth',
  sandstone: 'earth',
  mud: 'earth',
  mineral: 'earth',
  iron: 'steel',
  bronze: 'steel',
  copper: 'steel',
  mercury: 'steel',
  lightning: 'lightning',
  storm: 'lightning',
  light: 'light',
  star: 'light',
  mirror: 'light',
  clairvoyance: 'light',
  dream: 'light',
  scale: 'light',
  dark: 'dark',
  shadow: 'dark',
  curse: 'dark',
  blood: 'blood',
  poison: 'poison',
  poison_plant: 'plant',
  'poison-plant': 'poison',
  bone: 'dark',
  soul: 'dark',
  abyss: 'dark',
  night: 'dark',
  gravity: 'spatial',
  sealing: 'dark',
  'black-oil': 'dark',
  'curse-warding': 'healing',
  healing: 'healing',
  sand: 'sand',
  time: 'time',
  spatial: 'spatial',
  steel: 'steel',
  plant: 'plant',
};

/** Unsur efek untuk sebuah atribut; folder efek sendiri dipakai lebih dulu, lalu tabel, lalu hash. */
export function effectElementFor(attribute: string): EffectElement {
  if ((EFFECT_ELEMENTS as string[]).includes(attribute) && hasPixelAsset(`effects/${attribute}/impact.png`)) {
    return attribute as EffectElement;
  }
  const direct = ATTRIBUTE_ELEMENT[attribute];
  if (direct) return direct;
  const hash = [...attribute].reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  return EFFECT_ELEMENTS[hash % EFFECT_ELEMENTS.length] ?? 'fire';
}

/** Sprite efek (6 frame 64×64, 14 fps). */
export function effectSprite(element: EffectElement, type: EffectType): SpriteAsset | null {
  return resolveSprite([`effects/${element}/${type}.png`, `effects/${element}/impact.png`, 'effects/fire/impact.png']);
}

/** Ikon atribut 24×24 (mis. `fire`). */
export function attributeIconKey(attribute: string): string | null {
  const key = `icons/attributes/${attribute}.png`;
  return hasPixelAsset(key) ? key : null;
}

/** Ikon barang 24×24 (id sama dengan shop.json). */
export function itemIconKey(itemId: string): string | null {
  const key = `icons/items/${itemId}.png`;
  return hasPixelAsset(key) ? key : null;
}

/** Ikon UI 24×24: 10 ikon tempur (hp..lock) + 23 ikon semantik (info, coin, star, dst.). */
export function uiIconKey(name: string): string | null {
  const key = `icons/ui/${name}.png`;
  return hasPixelAsset(key) ? key : null;
}

/** Grimoire atribut 48×48 (mis. `fire`). */
export function grimoireAttributeKey(attribute: string): string | null {
  const key = `grimoires/attributes/${attribute}.png`;
  return hasPixelAsset(key) ? key : null;
}

/** Grimoire berdasarkan kelangkaan (umum, tidak-biasa, langka, epik, legendaris, mitos; `-open` = terbuka). */
export function grimoireRarityKey(rarity: string, open = false): string | null {
  const slug = rarity.trim().toLowerCase().replace(/\s+/g, '-');
  const key = `grimoires/rarity/${slug}${open ? '-open' : ''}.png`;
  return hasPixelAsset(key) ? key : null;
}

export type GrimoireKingdom = 'clover' | 'diamond' | 'heart' | 'spade';

/** Grimoire kerajaan (sampul kelangkaan / terbuka / animasi buka 4 frame / melayang 4 frame). */
export function grimoireKingdomKey(
  kingdom: GrimoireKingdom,
  raritySlug: string,
  variant: 'cover' | 'open' | 'buka' | 'melayang' = 'cover',
): string | null {
  let file: string;
  if (variant === 'cover') file = `${raritySlug}.png`;
  else if (variant === 'open') file = 'terbuka.png';
  else file = `${kingdom}-${variant}.png`;
  const key = `grimoires/kingdoms/${kingdom}/${file}`;
  return hasPixelAsset(key) ? key : null;
}

/** Sprite animasi grimoire kerajaan: `buka` (4 frame, sekali) atau `melayang` (4 frame, berulang). */
export function grimoireKingdomSprite(
  kingdom: GrimoireKingdom,
  variant: 'buka' | 'melayang',
): SpriteAsset | null {
  return resolveSprite([`grimoires/kingdoms/${kingdom}/${kingdom}-${variant}.png`]);
}

export type NpcRole = 'anak' | 'bangsawan' | 'guru' | 'pedagang' | 'pengelana' | 'penjaga' | 'tabib' | 'tetua';
export const NPC_ROLES: NpcRole[] = ['anak', 'bangsawan', 'guru', 'pedagang', 'pengelana', 'penjaga', 'tabib', 'tetua'];

/** Potret NPC warga 40×40. */
export function npcPortraitKey(role: NpcRole): string | null {
  const key = `npc/${role}/potret.png`;
  return hasPixelAsset(key) ? key : null;
}

/** Sprite idle NPC (4 frame 64×64). */
export function npcIdleSprite(role: NpcRole): SpriteAsset | null {
  return resolveSprite([`npc/${role}/idle.png`]);
}

/** Peran NPC untuk karakter kanon yang tidak punya sprite pertarungan sendiri. */
export function canonNpcRole(characterId: string): NpcRole {
  switch (characterId) {
    case 'noelle-silva':
      return 'bangsawan';
    case 'magna-swing':
      return 'penjaga';
    case 'sister-lily':
      return 'tabib';
    case 'father-orsi':
      return 'tetua';
    case 'nash':
      return 'anak';
    default:
      return 'pengelana';
  }
}

/** Captain portrait (dipotong dari Karakter Kapten Sihir.jpeg) — slug file tanpa ekstensi. */
export type CaptainSlug =
  | 'asta'
  | 'yuno'
  | 'yami'
  | 'nozel'
  | 'charlotte'
  | 'fuegoleon'
  | 'william'
  | 'dorothy'
  | 'jack'
  | 'rill'
  | 'kaiser';

export const CAPTAIN_SLUGS: CaptainSlug[] = [
  'asta', 'yuno', 'yami', 'nozel', 'charlotte', 'fuegoleon', 'william', 'dorothy', 'jack', 'rill', 'kaiser',
];

/** Petakan nama kapten pasukan (squads.json) / id karakter kanon ke slug potret kapten, atau null bila belum ada. */
export function captainSlugFor(nameOrId: string): CaptainSlug | null {
  const s = nameOrId.trim().toLowerCase();
  if (!s) return null;
  const first = s.split(/\s+/)[0] ?? s;
  if ((CAPTAIN_SLUGS as string[]).includes(first)) return first as CaptainSlug;
  if (s.includes('gueldre')) return null;
  return null;
}

/** Path potret kapten (PNG hasil potong, latar transparan). */
export function captainPortraitKey(slug: CaptainSlug): string {
  return `captains/${slug}.png`;
}

export type BattleBackgroundKey = 'arena-ujian' | 'clover' | 'diamond' | 'heart' | 'spade' | 'hutan-malam';

/** Latar pertarungan 320×180 sesuai konteks/lokasi (fallback ke arena ujian). */
export function battleBackgroundKey(context: string, kingdom?: string, locationId?: string): BattleBackgroundKey {
  if (locationId === 'hutan-penyihir') return 'hutan-malam';
  if (context === 'exam-duel') return 'arena-ujian';
  if (kingdom === 'diamond' || kingdom === 'heart' || kingdom === 'spade' || kingdom === 'clover') return kingdom;
  return 'clover';
}

export function backgroundAssetKey(name: BattleBackgroundKey): string | null {
  const key = `backgrounds/${name}.png`;
  return hasPixelAsset(key) ? key : null;
}

/** Latar kerajaan (backgrounds/{clover|diamond|heart|spade}.png) untuk banner wilayah & ensiklopedia. */
export function kingdomBannerKey(kingdom: GrimoireKingdom): string | null {
  return backgroundAssetKey(kingdom);
}

/** Latar khusus tiap lokasi (backgrounds/lokasi/{id}.png, 320×180) — id sama dengan worldLocations.json. */
export function locationBackgroundKey(locationId: string): string | null {
  const key = `backgrounds/lokasi/${locationId}.png`;
  return hasPixelAsset(key) ? key : null;
}

/**
 * Latar pertarungan: duel ujian → arena-ujian; misi mematikan di hutan penyihir → suasana
 * malam (`hutan-malam`); encounter lain di lokasi → latar lokasi itu; fallback latar kerajaan.
 */
export function battleBackgroundAsset(context: string, kingdom?: string, locationId?: string): string | null {
  if (context === 'exam-duel') return backgroundAssetKey('arena-ujian');
  if (context === 'lethal-encounter' && locationId === 'hutan-penyihir') return backgroundAssetKey('hutan-malam');
  if (locationId) {
    const loc = locationBackgroundKey(locationId);
    if (loc) return loc;
  }
  return backgroundAssetKey(battleBackgroundKey(context, kingdom, locationId));
}

/**
 * Grimoire jenis khusus: `base` = sampul, `terbuka` = halaman terbuka; null untuk grimoire biasa.
 * Jenis yang dikenal: kegelapan, kosong, kuno, roh, suci, terkutuk, tersegel, usang, tanpa_kerajaan.
 */
export function grimoireJenisKey(jenis: string, variant: 'base' | 'terbuka' = 'base'): string | null {
  if (!jenis || jenis === 'biasa') return null;
  const key = `grimoires/lainnya/${jenis}${variant === 'terbuka' ? '-terbuka' : ''}.png`;
  return hasPixelAsset(key) ? key : null;
}

/** Sprite animasi grimoire jenis khusus: `buka` (4 frame, sekali) atau `melayang` (4 frame, berulang). */
export function grimoireJenisSprite(jenis: string, variant: 'buka' | 'melayang'): SpriteAsset | null {
  if (!jenis || jenis === 'biasa') return null;
  return resolveSprite([`grimoires/lainnya/${jenis}-${variant}.png`]);
}

/** Ikon perlengkapan 48×48: senjata → senjata/{kind}/{rarity}; zirah/sepatu/jimat → perlengkapan/{kind}/{rarity}. */
export function equipmentAssetKey(slot: 'weapon' | 'zirah' | 'sepatu' | 'jimat', kind: string, raritySlug: string): string | null {
  const slug = raritySlug.trim().toLowerCase().replace(/\s+/g, '-');
  const key = slot === 'weapon' ? `senjata/${kind}/${slug}.png` : `perlengkapan/${kind}/${slug}.png`;
  return hasPixelAsset(key) ? key : null;
}

/** Judul/logo pixel-art untuk beranda (ui/judul.png). */
export function titleArtKey(): string | null {
  const key = 'ui/judul.png';
  return hasPixelAsset(key) ? key : null;
}

/** Peta dunia 4 kerajaan. */
export function worldMapKey(): string | null {
  const key = 'maps/dunia.png';
  return hasPixelAsset(key) ? key : null;
}

export type UiPanelKind = 'panel' | 'panel-emas' | 'panel-bahaya';
export type UiButtonTone = 'utama' | 'emas' | 'bahaya';
export type UiButtonState = 'normal' | 'hover' | 'tekan' | 'mati';

export function uiPanelKey(kind: UiPanelKind): string | null {
  const key = `ui/${kind}.png`;
  return hasPixelAsset(key) ? key : null;
}

export function uiButtonKey(tone: UiButtonTone, state: UiButtonState = 'normal'): string | null {
  const key = `ui/tombol/${tone}-${state}.png`;
  return hasPixelAsset(key) ? key : null;
}

export function uiBarKey(kind: 'bingkai' | 'hp' | 'mana' | 'xp'): string | null {
  const key = `ui/bar/${kind}.png`;
  return hasPixelAsset(key) ? key : null;
}

export type WeatherKey = 'bara' | 'daun' | 'hujan' | 'salju';
export const WEATHER_KEYS: WeatherKey[] = ['bara', 'daun', 'hujan', 'salju'];

/** Cuaca sesuai latar pertarungan: Heart = hujan, Spade = salju, Diamond = bara; Clover/hutan = daun. */
export function weatherForBackground(bg: BattleBackgroundKey): WeatherKey | null {
  switch (bg) {
    case 'heart':
      return 'hujan';
    case 'spade':
      return 'salju';
    case 'diamond':
      return 'bara';
    case 'hutan-malam':
    case 'clover':
      return 'daun';
    default:
      return null;
  }
}

/** Sprite cuaca (8 frame 160×96, 12 fps) untuk overlay latar; diulang pelan. */
export function weatherSprite(key: WeatherKey): SpriteAsset | null {
  return resolveSprite([`cuaca/${key}.png`]);
}

export type WeaponType = 'dagger' | 'hammer' | 'spear' | 'staff' | 'sword' | 'wand';
export const WEAPON_TYPES: WeaponType[] = ['dagger', 'hammer', 'spear', 'staff', 'sword', 'wand'];

/** Ikon senjata 48×48 per jenis & kelangkaan (umum, tidak-biasa, langka, epik, legendaris, mitos). */
export function weaponKey(type: WeaponType, raritySlug: string): string | null {
  const slug = raritySlug.trim().toLowerCase().replace(/\s+/g, '-');
  const key = `senjata/${type}/${slug}.png`;
  return hasPixelAsset(key) ? key : null;
}

/** Gambar bangunan (markas, penginapan, rumah, toko) & benda dekoratif; null bila tidak ada. */
export function buildingKey(name: 'markas' | 'penginapan' | 'rumah' | 'toko'): string | null {
  const key = `bangunan/${name}.png`;
  return hasPixelAsset(key) ? key : null;
}

export function bendaKey(name: string): string | null {
  const key = `benda/${name}.png`;
  return hasPixelAsset(key) ? key : null;
}

export type StatusIconName =
  | 'beku'
  | 'lumpuh'
  | 'pendarahan'
  | 'pulih'
  | 'racun'
  | 'serang-naik'
  | 'tahan-naik'
  | 'terbakar'
  | 'terikat'
  | 'tidur';
export const STATUS_ICON_NAMES: StatusIconName[] = [
  'beku', 'lumpuh', 'pendarahan', 'pulih', 'racun', 'serang-naik', 'tahan-naik', 'terbakar', 'terikat', 'tidur',
];

/** Ikon status 24×24 (hanya untuk kondisi yang benar-benar ada di logika game: bertahan, pingsan, luka, dsb.). */
export function statusIconKey(name: StatusIconName): string | null {
  const key = `icons/status/${name}.png`;
  return hasPixelAsset(key) ? key : null;
}

/** Senjata untuk barang Toko Clover (pedang & pedang perak) — null bila bukan senjata. */
export function weaponForItem(itemId: string): { type: WeaponType; rarity: string } | null {
  switch (itemId) {
    case 'pedang':
      return { type: 'sword', rarity: 'umum' };
    case 'pedang-perak':
      return { type: 'sword', rarity: 'epik' };
    default:
      return null;
  }
}

export interface LocationScene {
  building: 'markas' | 'penginapan' | 'rumah' | 'toko';
  objects: string[];
}

/** Bangunan & benda dekoratif untuk strip suasana di panel Local per lokasi (memakai semua aset bangunan/benda). */
const LOCATION_SCENES: Record<string, LocationScene> = {
  hage: { building: 'rumah', objects: ['pohon', 'semak', 'api-unggun', 'batu'] },
  akademi: { building: 'rumah', objects: ['pohon', 'batu', 'semak'] },
  'menara-grimoire': { building: 'penginapan', objects: ['papan-misi', 'peti-kuno-tutup', 'peti-kuno-buka', 'batu'] },
  'markas-black-bulls': { building: 'markas', objects: ['papan-misi', 'tong', 'peti-kayu-tutup', 'peti-kayu-buka'] },
  'markas-golden-dawn': { building: 'markas', objects: ['papan-misi', 'tong', 'peti-kayu-tutup', 'semak'] },
  'ibu-kota': { building: 'toko', objects: ['koin-emas', 'koin-perunggu', 'peti-emas-tutup', 'peti-emas-buka'] },
  'pelabuhan-raque': { building: 'toko', objects: ['koin-perak', 'tong', 'peti-perak-tutup', 'peti-perak-buka'] },
};

const DEFAULT_SCENE: LocationScene = { building: 'penginapan', objects: ['pohon', 'semak', 'batu', 'tong'] };

export function locationScene(locationId: string): LocationScene {
  return LOCATION_SCENES[locationId] ?? DEFAULT_SCENE;
}

export interface AssetGroup {
  id: string;
  label: string;
  keys: string[];
}

const ASSET_GROUPS: [prefix: string, label: string][] = [
  ['characters/', 'Karakter'],
  ['captains/', 'Kapten'],
  ['monsters/', 'Monster'],
  ['bos/', 'Bos'],
  ['npc/', 'NPC'],
  ['effects/', 'Efek'],
  ['grimoires/kingdoms/', 'Grimoire Kerajaan'],
  ['grimoires/lainnya/', 'Grimoire Lainnya'],
  ['grimoires/rarity/', 'Grimoire Kelangkaan'],
  ['grimoires/attributes/', 'Grimoire Atribut'],
  ['icons/attributes/', 'Ikon Atribut'],
  ['icons/items/', 'Ikon Barang'],
  ['icons/ui/', 'Ikon UI'],
  ['icons/status/', 'Ikon Status'],
  ['backgrounds/', 'Latar'],
  ['backgrounds/lokasi/', 'Latar Lokasi'],
  ['maps/', 'Peta'],
  ['perlengkapan/', 'Perlengkapan'],
  ['ui/', 'UI 9-slice'],
  ['senjata/', 'Senjata'],
  ['bangunan/', 'Bangunan'],
  ['benda/', 'Benda'],
  ['cuaca/', 'Cuaca'],
];

/** Semua kelompok aset pada manifest (untuk Galeri Aset di Ensiklopedia). */
export function assetGroups(): AssetGroup[] {
  const keys = Object.keys(PIXEL_MANIFEST);
  return ASSET_GROUPS.map(([prefix, label]) => ({
    id: prefix.replace(/\/$/, '').replace(/\//g, '-'),
    label,
    keys: keys
      .filter((k) => k.startsWith(prefix) && (prefix !== 'backgrounds/' || !k.startsWith('backgrounds/lokasi/')))
      .sort(),
  })).filter((g) => g.keys.length > 0);
}
