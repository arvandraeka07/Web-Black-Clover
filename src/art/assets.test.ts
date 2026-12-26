import { describe, expect, it } from 'vitest';
import { ATTRIBUTES, SHOP_ITEMS, WORLD_LOCATIONS } from '../data';
import {
  CAPTAIN_SLUGS,
  EFFECT_ELEMENTS,
  MONSTER_SPRITES,
  NPC_ROLES,
  PIXEL_MANIFEST,
  SQUAD_CAPTAIN_SPRITE,
  STATUS_ICON_NAMES,
  assetGroups,
  attributeIconKey,
  backgroundAssetKey,
  battleBackgroundAsset,
  battleBackgroundKey,
  bendaKey,
  bossSpriteSprite,
  buildingKey,
  canonNpcRole,
  captainPortraitKey,
  captainPotretKey,
  captainSlugFor,
  captainSprite,
  characterPortrait,
  characterSpriteSprite,
  effectElementFor,
  effectSprite,
  enemySpriteKey,
  equipmentAssetKey,
  grimoireAttributeKey,
  grimoireJenisKey,
  grimoireJenisSprite,
  grimoireKingdomKey,
  grimoireKingdomSprite,
  grimoireRarityKey,
  hasPixelAsset,
  itemIconKey,
  kingdomBannerKey,
  locationBackgroundKey,
  locationScene,
  monsterSpriteSprite,
  npcIdleSprite,
  npcPortraitKey,
  pixelAssetUrl,
  playerSpriteKey,
  statusIconKey,
  titleArtKey,
  uiBarKey,
  uiButtonKey,
  uiIconKey,
  uiPanelKey,
  weaponForItem,
  weaponKey,
  weatherForBackground,
  weatherSprite,
  worldMapKey,
} from './assets';

describe('aset pixel-art: manifest & pemetaan', () => {
  it('manifest memuat aset inti (karakter, monster, efek, ikon, grimoire, npc, latar, ui, peta)', () => {
    expect(Object.keys(PIXEL_MANIFEST).length).toBeGreaterThan(400);
    for (const key of [
      'characters/raka/idle.png',
      'characters/kael/portrait.png',
      'monsters/wraith/idle.png',
      'monsters/golem/attack.png',
      'effects/fire/slash.png',
      'effects/steel/impact.png',
      'icons/ui/attack.png',
      'icons/attributes/fire.png',
      'icons/items/ap.png',
      'grimoires/rarity/mitos-open.png',
      'grimoires/attributes/fire.png',
      'grimoires/kingdoms/clover/epik.png',
      'grimoires/kingdoms/clover/clover-buka.png',
      'npc/penjaga/potret.png',
      'backgrounds/arena-ujian.png',
      'maps/dunia.png',
      'ui/panel.png',
      'ui/tombol/emas-normal.png',
      'ui/bar/hp.png',
    ]) {
      expect(hasPixelAsset(key)).toBe(true);
    }
    expect(pixelAssetUrl('icons/ui/attack.png')).toBe('/pixel-assets/icons/ui/attack.png');
  });

  it('sprite pemain dipetakan dari gender + gaya rambut secara deterministik', () => {
    expect(playerSpriteKey({ gender: 'male', appearance: { hairStyle: 'short' } })).toBe('raka');
    expect(playerSpriteKey({ gender: 'male', appearance: { hairStyle: 'spiky' } })).toBe('bima');
    expect(playerSpriteKey({ gender: 'female', appearance: { hairStyle: 'long' } })).toBe('ratih');
    expect(playerSpriteKey({ gender: 'female', appearance: { hairStyle: 'short' } })).toBe('sekar');
    expect(playerSpriteKey({ gender: 'other', appearance: { hairStyle: 'spiky' } })).toBe('lintang');
    expect(playerSpriteKey({})).toBe('raka');
  });

  it('sprite karakter 64×64 punya metadata frame; karakter tak dikenal jatuh ke raka', () => {
    const idle = characterSpriteSprite('raka', 'idle');
    expect(idle?.meta).toMatchObject({ frameWidth: 64, frameHeight: 64, frames: 4 });
    const attack = characterSpriteSprite('kael', 'attack');
    expect(attack?.meta).toMatchObject({ frameWidth: 64, frames: 6 });
    expect(characterPortrait('kael')).toBe('characters/kael/portrait.png');
    expect(characterSpriteSprite('tidak-ada' as never, 'idle')?.key).toBe('characters/raka/idle.png');
  });

  it('lawan: Kael memakai sprite karakter, iblis memakai bos hantu-merah, monster punya animasi', () => {
    expect(enemySpriteKey('kael', 'Kael')).toEqual({ kind: 'character', key: 'kael' });
    expect(enemySpriteKey('iblis-reruntuhan', 'Iblis Reruntuhan')).toEqual({ kind: 'boss', key: 'hantu-merah' });
    expect(enemySpriteKey('golem-batu', 'Golem Batu')).toEqual({ kind: 'monster', key: 'golem' });
    expect(enemySpriteKey('lendir-rawa', 'Lendir Rawa')).toEqual({ kind: 'monster', key: 'slime' });
    expect(enemySpriteKey('serigala-abu', 'Serigala Abu')).toEqual({ kind: 'monster', key: 'wolf' });
    expect(enemySpriteKey('arwah-kabut', 'Arwah Kabut')).toEqual({ kind: 'monster', key: 'wraith' });
    expect(enemySpriteKey('bandit-jalanan', 'Bandit Jalanan')).toEqual({ kind: 'monster', key: 'bandit' });
    const unknown = enemySpriteKey('musuh-misterius');
    expect(unknown.kind).toBe('monster');
    for (const anim of ['idle', 'attack', 'hurt'] as const) {
      expect(monsterSpriteSprite('wraith', anim)?.meta).toMatchObject({ frameWidth: 64, frameHeight: 64 });
      expect(bossSpriteSprite('hantu-merah', anim)?.meta).toMatchObject({ frameWidth: 128, frameHeight: 128 });
    }
    expect(monsterSpriteSprite('wraith', 'attack')?.meta.frames).toBeGreaterThan(1);
  });

  it('efek: atribut dengan folder efek sendiri dipakai langsung; lainnya jatuh ke 16 unsur', () => {
    expect(EFFECT_ELEMENTS).toHaveLength(16);
    for (const el of ['fire', 'water', 'steel', 'healing', 'blood', 'plant', 'poison', 'sand', 'spatial', 'time', 'lightning', 'dark', 'ice'] as const) {
      expect(effectElementFor(el)).toBe(el);
    }
    expect(EFFECT_ELEMENTS).toContain(effectElementFor('atribut-aneh-xyz'));
    expect(effectElementFor('flame')).toBe('fire');
    for (const el of EFFECT_ELEMENTS) {
      for (const type of ['projectile', 'slash', 'impact', 'shield', 'heal'] as const) {
        const sprite = effectSprite(el, type);
        expect(sprite?.meta).toMatchObject({ frameWidth: 64, frameHeight: 64, frames: 6 });
      }
    }
  });

  it('ikon atribut & barang lengkap; atribut/barang tak dikenal mengembalikan null (fallback)', () => {
    for (const attr of ATTRIBUTES) {
      expect(attributeIconKey(attr.id)).toBe(`icons/attributes/${attr.id}.png`);
      expect(grimoireAttributeKey(attr.id)).toBe(`grimoires/attributes/${attr.id}.png`);
    }
    for (const item of SHOP_ITEMS) {
      expect(itemIconKey(item.id)).toBe(`icons/items/${item.id}.png`);
    }
    expect(attributeIconKey('tidak-ada')).toBeNull();
    expect(itemIconKey('tidak-ada')).toBeNull();
    for (const name of [
      'hp', 'mana', 'attack', 'defend', 'skill', 'ultimate', 'flee', 'quest', 'time', 'lock',
      'alert', 'bolt', 'book-open', 'check', 'coin', 'compass', 'crown', 'flag', 'footprints', 'gift',
      'heart', 'home', 'hourglass', 'info', 'menu', 'parchment', 'save', 'settings', 'smile', 'sparkles',
      'star', 'target', 'user',
    ]) {
      expect(uiIconKey(name)).toBe(`icons/ui/${name}.png`);
    }
    expect(uiIconKey('tidak-ada')).toBeNull();
  });

  it('grimoire kelangkaan & kerajaan memakai slug huruf kecil', () => {
    expect(grimoireRarityKey('Umum')).toBe('grimoires/rarity/umum.png');
    expect(grimoireRarityKey('Tidak Biasa', true)).toBe('grimoires/rarity/tidak-biasa-open.png');
    expect(grimoireRarityKey('Mitos', true)).toBe('grimoires/rarity/mitos-open.png');
    expect(grimoireRarityKey('tidak-dikenal')).toBeNull();
    expect(grimoireKingdomKey('clover', 'epik')).toBe('grimoires/kingdoms/clover/epik.png');
    expect(grimoireKingdomKey('clover', 'epik', 'open')).toBe('grimoires/kingdoms/clover/terbuka.png');
    expect(grimoireKingdomKey('heart', 'umum', 'buka')).toBe('grimoires/kingdoms/heart/heart-buka.png');
    expect(grimoireKingdomKey('clover', 'umum', 'cover')).toBe('grimoires/kingdoms/clover/umum.png');
  });

  it('NPC, latar pertarungan, peta dunia, dan potongan UI tersedia', () => {
    for (const role of NPC_ROLES) {
      expect(npcPortraitKey(role)).toBe(`npc/${role}/potret.png`);
      expect(npcIdleSprite(role)?.meta).toMatchObject({ frameWidth: 64, frames: 4 });
    }
    expect(canonNpcRole('sister-lily')).toBe('tabib');
    expect(canonNpcRole('nash')).toBe('anak');
    expect(canonNpcRole('tidak-ada')).toBe('pengelana');
    expect(battleBackgroundKey('exam-duel', 'clover', 'hage')).toBe('arena-ujian');
    expect(battleBackgroundKey('lethal-encounter', 'clover', 'hutan-penyihir')).toBe('hutan-malam');
    expect(battleBackgroundKey('lethal-encounter', 'diamond', 'benteng-diamond')).toBe('diamond');
    expect(backgroundAssetKey('arena-ujian')).toBe('backgrounds/arena-ujian.png');
    expect(worldMapKey()).toBe('maps/dunia.png');
    expect(uiPanelKey('panel-emas')).toBe('ui/panel-emas.png');
    expect(uiButtonKey('utama', 'hover')).toBe('ui/tombol/utama-hover.png');
    expect(uiBarKey('hp')).toBe('ui/bar/hp.png');
  });

  it('potret kapten: 11 slug, nama kapten dipetakan, dan berkas publik tersedia di manifest publik', () => {
    expect(CAPTAIN_SLUGS).toHaveLength(11);
    expect(captainSlugFor('Yami Sukehiro')).toBe('yami');
    expect(captainSlugFor('William Vangeance')).toBe('william');
    expect(captainSlugFor('Nozel Silva')).toBe('nozel');
    expect(captainSlugFor('Fuegoleon Vermillion')).toBe('fuegoleon');
    expect(captainSlugFor('Charlotte Roselei')).toBe('charlotte');
    expect(captainSlugFor('Dorothy Unsworth')).toBe('dorothy');
    expect(captainSlugFor('Jack the Ripper')).toBe('jack');
    expect(captainSlugFor('Rill Boismortier')).toBe('rill');
    expect(captainSlugFor('Kaiser Granvorka')).toBe('kaiser');
    expect(captainSlugFor('Asta')).toBe('asta');
    expect(captainSlugFor('Gueldre Poizot')).toBeNull();
    expect(captainPortraitKey('yami')).toBe('captains/yami.png');
    for (const slug of CAPTAIN_SLUGS) {
      expect(hasPixelAsset(captainPortraitKey(slug)), slug).toBe(true);
    }
  });

  it('kapten original beranimasi, bos, cuaca, senjata, bangunan & benda (paket 7–8)', () => {
    for (const squadId of Object.keys(SQUAD_CAPTAIN_SPRITE)) {
      expect(captainSprite(squadId, 'idle')?.meta).toMatchObject({ frameWidth: 64, frameHeight: 64, frames: 4 });
      expect(captainSprite(squadId, 'attack')?.meta.frames).toBeGreaterThan(1);
      expect(captainPotretKey(squadId)).toMatch(/^captains\/kapten-0\d\/potret\.png$/);
    }
    expect(captainSprite('tidak-ada')).toBeNull();
    expect(captainPotretKey('tidak-ada')).toBeNull();
    expect(bossSpriteSprite('hantu-merah', 'idle')?.meta).toMatchObject({ frameWidth: 128, frames: 4 });
    expect(bossSpriteSprite('raja-lendir', 'attack')?.meta.frames).toBeGreaterThan(1);
    expect(weatherForBackground('heart')).toBe('hujan');
    expect(weatherForBackground('spade')).toBe('salju');
    expect(weatherForBackground('diamond')).toBe('bara');
    expect(weatherForBackground('clover')).toBe('daun');
    expect(weatherForBackground('arena-ujian')).toBeNull();
    expect(weatherSprite('hujan')?.meta).toMatchObject({ frameWidth: 160, frames: 8 });
    for (const type of ['dagger', 'hammer', 'spear', 'staff', 'sword', 'wand'] as const) {
      for (const r of ['umum', 'tidak-biasa', 'langka', 'epik', 'legendaris', 'mitos']) {
        expect(weaponKey(type, r)).toBe(`senjata/${type}/${r}.png`);
      }
    }
    expect(weaponKey('sword', 'tidak-dikenal')).toBeNull();
    expect(buildingKey('markas')).toBe('bangunan/markas.png');
    expect(bendaKey('peti-emas-buka')).toBe('benda/peti-emas-buka.png');
    expect(bendaKey('tidak-ada')).toBeNull();
  });

  it('semua aset manifest tercakup Galeri Aset & helper suasana/status/grimoire lengkap', () => {
    const groups = assetGroups();
    const covered = new Set(groups.flatMap((g) => g.keys));
    for (const key of Object.keys(PIXEL_MANIFEST)) expect(covered.has(key)).toBe(true);
    const labels = groups.map((g) => g.label);
    for (const label of ['Kapten', 'Bos', 'Senjata', 'Bangunan', 'Benda', 'Cuaca', 'Ikon Status', 'Grimoire Lainnya', 'UI 9-slice', 'Peta']) {
      expect(labels).toContain(label);
    }
    for (const name of STATUS_ICON_NAMES) {
      expect(statusIconKey(name)).toBe(`icons/status/${name}.png`);
    }
    expect(weaponForItem('pedang')).toEqual({ type: 'sword', rarity: 'umum' });
    expect(weaponForItem('pedang-perak')).toEqual({ type: 'sword', rarity: 'epik' });
    expect(weaponForItem('ramuan')).toBeNull();
    // Setiap lokasi punya suasana: bangunan & benda yang dipetakan semuanya ada di manifest.
    const buildings = new Set<string>();
    const objects = new Set<string>();
    for (const loc of WORLD_LOCATIONS) {
      const scene = locationScene(loc.id);
      buildings.add(scene.building);
      expect(buildingKey(scene.building)).not.toBeNull();
      for (const obj of scene.objects) {
        objects.add(obj);
        expect(bendaKey(obj)).not.toBeNull();
      }
    }
    expect(buildings.size).toBe(4);
    expect(objects.size).toBe(17);
    expect(grimoireKingdomSprite('clover', 'buka')?.meta.frames).toBe(4);
    expect(grimoireKingdomSprite('clover', 'melayang')?.meta.frames).toBe(4);
  });

  it('paket 9: latar lokasi, judul, grimoire jenis, perlengkapan 54 item, & warga lengkap', () => {
    expect(Object.keys(PIXEL_MANIFEST)).toHaveLength(678);
    // 11 potret kapten kanon (captains/{slug}.png) ikut manifest → tampil di Galeri Aset.
    for (const slug of CAPTAIN_SLUGS) {
      const meta = PIXEL_MANIFEST[captainPortraitKey(slug)];
      expect(meta, slug).toBeTruthy();
      expect(meta!.h).toBe(144);
    }
    const groups = assetGroups();
    const labels = groups.map((g) => g.label);
    expect(labels).toContain('Latar Lokasi');
    expect(labels).toContain('Perlengkapan');
    // 14 latar lokasi (backgrounds/lokasi/{id}.png) untuk lokasi dunia.
    for (const loc of WORLD_LOCATIONS) {
      expect(locationBackgroundKey(loc.id)).toBe(`backgrounds/lokasi/${loc.id}.png`);
    }
    expect(locationBackgroundKey('tidak-ada')).toBeNull();
    expect(battleBackgroundAsset('lethal-encounter', 'clover', 'hutan-penyihir')).toBe('backgrounds/hutan-malam.png');
    expect(battleBackgroundAsset('exam-duel', 'clover', 'hage')).toBe('backgrounds/arena-ujian.png');
    expect(battleBackgroundAsset('lethal-encounter', 'clover', 'tidak-ada')).toBe('backgrounds/clover.png');
    expect(titleArtKey()).toBe('ui/judul.png');
    // Grimoire jenis khusus: 5 jenis punya gambar, biasa = null (tampilan lama).
    expect(grimoireJenisKey('biasa')).toBeNull();
    for (const jenis of ['kegelapan', 'kosong', 'kuno', 'roh', 'suci']) {
      expect(grimoireJenisKey(jenis)).toBe(`grimoires/lainnya/${jenis}.png`);
    }
    expect(grimoireJenisKey('tidak-ada')).toBeNull();
    // Perlengkapan: 36 senjata (6 jenis × 6 kelangkaan) + 18 zirah/sepatu/jimat.
    for (const kind of ['sword', 'dagger', 'hammer', 'spear', 'staff', 'wand']) {
      for (const r of ['umum', 'tidak-biasa', 'langka', 'epik', 'legendaris', 'mitos']) {
        expect(equipmentAssetKey('weapon', kind, r)).toBe(`senjata/${kind}/${r}.png`);
      }
    }
    for (const kind of ['zirah', 'sepatu', 'jimat']) {
      for (const r of ['umum', 'tidak-biasa', 'langka', 'epik', 'legendaris', 'mitos']) {
        expect(equipmentAssetKey(kind === 'zirah' ? 'zirah' : kind === 'sepatu' ? 'sepatu' : 'jimat', kind, r)).toBe(
          `perlengkapan/${kind}/${r}.png`,
        );
      }
    }
    expect(equipmentAssetKey('weapon', 'sword', 'tidak-dikenal')).toBeNull();
    // 8 peran warga = NPC_ROLES, masing-masing punya potret + idle.
    expect([...NPC_ROLES].sort()).toEqual(
      ['anak', 'bangsawan', 'guru', 'pedagang', 'pengelana', 'penjaga', 'tabib', 'tetua'].sort(),
    );
  });

  it('paket ensiklopedia visual: seluruh jenis/kerajaan/tingkat grimoire, banner kerajaan, & monster liar', () => {
    const jenisList = ['kegelapan', 'kosong', 'kuno', 'roh', 'suci', 'terkutuk', 'tersegel', 'usang', 'tanpa_kerajaan'];
    for (const jenis of jenisList) {
      expect(grimoireJenisKey(jenis), jenis).toBe(`grimoires/lainnya/${jenis}.png`);
      expect(grimoireJenisKey(jenis, 'terbuka'), jenis).toBe(`grimoires/lainnya/${jenis}-terbuka.png`);
      expect(grimoireJenisSprite(jenis, 'buka')?.meta).toMatchObject({ frameWidth: 48, frames: 4 });
      expect(grimoireJenisSprite(jenis, 'melayang')?.meta).toMatchObject({ frameWidth: 48, frames: 4 });
    }
    expect(grimoireJenisKey('biasa', 'terbuka')).toBeNull();
    expect(grimoireJenisSprite('biasa', 'buka')).toBeNull();
    const kingdoms = ['clover', 'diamond', 'heart', 'spade'] as const;
    const rarities = ['umum', 'tidak-biasa', 'langka', 'epik', 'legendaris', 'mitos'];
    for (const kingdom of kingdoms) {
      expect(kingdomBannerKey(kingdom)).toBe(`backgrounds/${kingdom}.png`);
      for (const rarity of rarities) {
        expect(grimoireKingdomKey(kingdom, rarity, 'cover')).toBe(`grimoires/kingdoms/${kingdom}/${rarity}.png`);
        expect(grimoireRarityKey(rarity)).toBe(`grimoires/rarity/${rarity}.png`);
        expect(grimoireRarityKey(rarity, true)).toBe(`grimoires/rarity/${rarity}-open.png`);
      }
      expect(grimoireKingdomKey(kingdom, 'umum', 'open')).toBe(`grimoires/kingdoms/${kingdom}/terbuka.png`);
      expect(grimoireKingdomSprite(kingdom, 'buka')?.meta.frames).toBe(4);
      expect(grimoireKingdomSprite(kingdom, 'melayang')?.meta.frames).toBe(4);
    }
    for (const key of MONSTER_SPRITES) {
      expect(monsterSpriteSprite(key, 'idle')?.key).toBe(`monsters/${key}/idle.png`);
      expect(monsterSpriteSprite(key, 'attack')?.key).toBe(`monsters/${key}/attack.png`);
      expect(monsterSpriteSprite(key, 'hurt')?.key).toBe(`monsters/${key}/hurt.png`);
    }
  });
});
