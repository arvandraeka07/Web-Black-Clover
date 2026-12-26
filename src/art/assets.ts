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

/** Ikon UI 24×24 (hp, mana, attack, defend, skill, ultimate, flee, quest, time, lock). */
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
