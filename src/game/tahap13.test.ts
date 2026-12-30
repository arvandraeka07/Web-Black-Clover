import { describe, expect, it } from 'vitest';
import { getAttribute, getEnemy, getMission } from '../data';
import type { BattleState, Character, CharacterInput, Combatant, GameState } from '../types/game';
import {
  ATTACK_UP_MULT,
  BOUND_DEFENSE_MULT,
  DEFENSE_UP_MULT,
  STATUS_DOT_RATIO,
  addStatus,
  computeDamage,
  makePlayerCombatant,
  performPlayerAction,
  startBattle,
  statusForAttribute,
  tickTurnStatuses,
} from './combat';
import {
  EQUIPMENT,
  RARITY_TIERS,
  buyEquipment,
  equipItem,
  equipmentBuyLockReason,
  equipLockReason,
  equippedSummary,
  equipmentSellLockReason,
  equipmentSellValue,
  getEquipmentDef,
  sellEquipment,
  unequipSlot,
} from './equipment';
import {
  GRIMOIRE_JENIS_INFO,
  GRIMOIRE_JENIS_ORDER,
  applyGrimoireCombatBonus,
  grimoireExpMult,
  grimoireJenisInfo,
  rollGrimoireJenis,
} from './grimoire';
import { WARGA, HARGA_WARGA_AP, meetWarga, wargaForLocation, wargaMetThisYear, wargaLockReason } from './warga';
import { defaultBaseStats } from './progression';
import { createNewGame, gameReducer } from './reducer';
import { SAVE_VERSION, parseSave } from './save';
import { NPC_ROLES } from '../art/assets';

const INPUT: CharacterInput = {
  name: 'Arka',
  gender: 'male',
  appearance: { hairColor: '#2b1846', skinColor: '#e8c39e', eyeColor: '#4a2b74', hairStyle: 'short' },
  nature: 'brave',
  origin: 'commoner',
  attribute: 'fire',
};

function dashboard(seed = 7, overrides: Partial<GameState> = {}): GameState {
  const base = createNewGame(INPUT, seed, '2026-01-01T00:00:00.000Z');
  return {
    ...base,
    phase: 'dashboard',
    character: { ...base.character, age: 15 },
    ...overrides,
  };
}

function testCharacter(overrides: Partial<Character> = {}): Character {
  return {
    name: 'Arka',
    gender: 'male',
    appearance: { hairColor: '#2b1846', skinColor: '#e8c39e', eyeColor: '#4a2b74', hairStyle: 'short' },
    nature: 'brave',
    origin: 'commoner',
    attribute: 'fire',
    age: 15,
    level: 1,
    exp: 0,
    attrPoints: 0,
    skillPoints: 0,
    stats: defaultBaseStats(),
    lineage: { id: 'none', hidden: false, revealed: true },
    rank: 'Calon Magic Knight',
    squad: null,
    skillMastery: {},
    ...overrides,
  };
}

function unit(overrides: Partial<Combatant> = {}): Combatant {
  return {
    id: 'u',
    name: 'Unit',
    side: 'player',
    attribute: 'fire',
    level: 1,
    hp: 100,
    maxHp: 100,
    mana: 50,
    maxMana: 50,
    magicPower: 20,
    strength: 10,
    defense: 10,
    speed: 12,
    luck: 0,
    skillIds: ['api-percikan', 'api-bola'],
    ultimateId: null,
    ultimateUsed: false,
    defending: false,
    ...overrides,
  };
}

function makeBattle(playerOver: Partial<Combatant> = {}, enemyOver: Partial<Combatant> = {}): BattleState {
  return {
    context: 'exam-duel',
    enemyDefId: 'kael',
    player: unit({ id: 'player', name: 'Arka', side: 'player', speed: 100, ...playerOver }),
    enemy: unit({ id: 'enemy', name: 'Kael', side: 'enemy', attribute: 'earth', speed: 1, ...enemyOver }),
    round: 1,
    queue: ['player', 'enemy'],
    status: 'ongoing',
    log: [],
    logCounter: 0,
    startedFirst: 'player',
    lastEvent: null,
  };
}

describe('Tahap 13 — perlengkapan (54 item)', () => {
  it('36 senjata + 18 zirah/sepatu/jimat, id unik, ikon & efek naik sesuai kelangkaan', () => {
    expect(EQUIPMENT).toHaveLength(54);
    expect(new Set(EQUIPMENT.map((e) => e.id)).size).toBe(54);
    expect(EQUIPMENT.filter((e) => e.slot === 'weapon')).toHaveLength(36);
    expect(EQUIPMENT.filter((e) => e.slot !== 'weapon')).toHaveLength(18);
    for (const def of EQUIPMENT) expect(def.assetKey).toBeTruthy();
    const umum = getEquipmentDef('sword-umum')!;
    const mitos = getEquipmentDef('sword-mitos')!;
    expect(umum.slot).toBe('weapon');
    expect(mitos.cost).toBeGreaterThan(umum.cost);
    expect(mitos.effects.strength!).toBeGreaterThan(umum.effects.strength!);
    expect(RARITY_TIERS.map((r) => r.id)).toEqual([
      'umum', 'tidak-biasa', 'langka', 'epik', 'legendaris', 'mitos',
    ]);
    expect(getEquipmentDef('pedang-aneh')).toBeUndefined();
  });

  it('beli → potong Yul, masuk milik, tak bisa beli dua kali atau saat Yul kurang', () => {
    const s = dashboard();
    expect(equipmentBuyLockReason(dashboard(), 'zirah-umum')).toBeNull();
    expect(equipmentBuyLockReason(dashboard(), 'zirah-legendaris')).toContain('Yul kurang');
    const yulBefore = s.character.stats.yul;
    const beli = gameReducer(s, { type: 'BUY_EQUIPMENT', itemId: 'zirah-umum' });
    expect(beli.actions.ownedEquipment).toEqual(['zirah-umum']);
    expect(beli.character.stats.yul).toBe(yulBefore - 60);
    expect(beli.journal[beli.journal.length - 1]!.judul).toBe('Zirah Umum');
    expect(equipmentBuyLockReason(beli, 'zirah-umum')).toBe('Sudah dimiliki.');
    expect(buyEquipment(beli, 'zirah-umum')).toBe(beli);
    // Bukan fase kehidupan → tolak.
    expect(equipmentBuyLockReason({ ...s, phase: 'battle' }, 'zirah-umum')).toContain('fase kehidupan');
  });

  it('pakai/lepas mengubah statistik persis; ganti slot mengembalikan efek lama', () => {
    const rich = dashboard(7, {
      character: { ...dashboard().character, stats: { ...defaultBaseStats(), yul: 5000 } },
    });
    let s = buyEquipment(rich, 'sword-umum'); // strength +4
    s = buyEquipment(s, 'dagger-umum'); // speed +3, luck +1
    s = buyEquipment(s, 'zirah-umum'); // defense +5, maxHp +8
    const base = rich.character.stats;

    expect(equipLockReason(s, 'sword-mitos')).toBe('Belum dimiliki.');
    s = equipItem(s, 'sword-umum');
    expect(s.actions.equipment.weapon).toBe('sword-umum');
    expect(s.character.stats.strength).toBe(base.strength + 4);
    // Ganti senjata: efek pedang dilepas, efek belati ditambah.
    s = equipItem(s, 'dagger-umum');
    expect(s.actions.equipment.weapon).toBe('dagger-umum');
    expect(s.character.stats.strength).toBe(base.strength);
    expect(s.character.stats.speed).toBe(base.speed + 3);
    expect(s.character.stats.luck).toBe(base.luck + 1);
    // Zirah.
    s = equipItem(s, 'zirah-umum');
    expect(s.character.stats.defense).toBe(base.defense + 5);
    expect(s.character.stats.maxHp).toBe(base.maxHp + 8);
    expect(equippedSummary(s).find((x) => x.slot === 'weapon')?.def?.id).toBe('dagger-umum');
    // Lepas: statistik kembali persis.
    s = unequipSlot(s, 'weapon');
    s = unequipSlot(s, 'zirah');
    expect(s.actions.equipment).toEqual({ weapon: null, zirah: null, sepatu: null, jimat: null });
    expect(s.character.stats.strength).toBe(base.strength);
    expect(s.character.stats.speed).toBe(base.speed);
    expect(s.character.stats.luck).toBe(base.luck);
    expect(s.character.stats.defense).toBe(base.defense);
    expect(s.character.stats.maxHp).toBe(base.maxHp);
  });

  it('jual: setengah harga, tidak bisa saat sedang dipakai; lepas dulu baru bisa', () => {
    const rich = dashboard(7, {
      character: { ...dashboard().character, stats: { ...defaultBaseStats(), yul: 1000 } },
    });
    expect(equipLockReason(rich, 'sword-umum')).toBe('Belum dimiliki.');
    let s = buyEquipment(rich, 'sword-umum');
    const sword = getEquipmentDef('sword-umum')!;
    expect(equipmentSellValue(sword)).toBe(40);
    s = equipItem(s, 'sword-umum');
    expect(equipmentSellLockReason(s, 'sword-umum')).toContain('Sedang dipakai');
    expect(sellEquipment(s, 'sword-umum')).toBe(s);
    s = unequipSlot(s, 'weapon');
    const yulBefore = s.character.stats.yul;
    s = gameReducer(s, { type: 'SELL_EQUIPMENT', itemId: 'sword-umum' });
    expect(s.actions.ownedEquipment).toEqual([]);
    expect(s.character.stats.yul).toBe(yulBefore + 40);
  });
});

describe('Tahap 13 — jenis grimoire', () => {
  it('bobot total 100, roll deterministik, info & bonus tempur/EXP tepat', () => {
    expect(GRIMOIRE_JENIS_ORDER.reduce((sum, id) => sum + GRIMOIRE_JENIS_INFO[id].bobot, 0)).toBe(100);
    const a = rollGrimoireJenis(12345);
    const b = rollGrimoireJenis(12345);
    expect(a).toEqual(b);
    expect(GRIMOIRE_JENIS_ORDER).toContain(a.jenis);
    expect(a.rngState).not.toBe(12345);
    // Sebaran: semua hasil adalah jenis yang dikenal.
    for (let s = 1; s <= 200; s++) {
      expect(GRIMOIRE_JENIS_ORDER).toContain(rollGrimoireJenis(s).jenis);
    }
    expect(grimoireJenisInfo(undefined).id).toBe('biasa');
    expect(grimoireJenisInfo('entah').id).toBe('biasa');
    expect(grimoireExpMult('kuno')).toBe(1.15);
    expect(grimoireExpMult('biasa')).toBe(1);

    const base = { magicPower: 100, maxMana: 50, mana: 50, defense: 10, luck: 8 };
    expect(applyGrimoireCombatBonus(base, 'kegelapan').magicPower).toBe(112);
    expect(applyGrimoireCombatBonus(base, 'kosong').maxMana).toBe(70);
    expect(applyGrimoireCombatBonus(base, 'kosong').mana).toBe(70);
    expect(applyGrimoireCombatBonus(base, 'roh')).toMatchObject({ maxMana: 60, luck: 10 });
    expect(applyGrimoireCombatBonus(base, 'suci')).toMatchObject({ defense: 13, luck: 10 });
    expect(applyGrimoireCombatBonus(base, 'biasa')).toEqual(base);
  });

  it('GRIMOIRE_OPEN mengundi jenis secara deterministik dan mencatatnya di jurnal', () => {
    const base = createNewGame(INPUT, 42, '2026-01-01T00:00:00.000Z');
    const s: GameState = { ...base, phase: 'grimoire', flags: { ...base.flags, grimoireOpened: false } };
    const next = gameReducer(s, { type: 'GRIMOIRE_OPEN' });
    expect(next.flags.grimoireOpened).toBe(true);
    expect(next.grimoire.jenis).toBe(rollGrimoireJenis(base.rngState).jenis);
    expect(next.rngState).toBe(rollGrimoireJenis(base.rngState).rngState);
    expect(next.journal[next.journal.length - 1]!.judul).toBe('Upacara Grimoire');
    // Sudah dibuka → tidak mengubah apa pun.
    expect(gameReducer(next, { type: 'GRIMOIRE_OPEN' })).toBe(next);
  });

  it('startBattle meneruskan bonus jenis grimoire ke combatant pemain', () => {
    const ch = testCharacter({ attribute: 'ice' });
    const biasa = startBattle(ch, 'kael', 77, 'exam-duel', undefined, 'biasa').battle;
    const kosong = startBattle(ch, 'kael', 77, 'exam-duel', undefined, 'kosong').battle;
    const kegelapan = startBattle(ch, 'kael', 77, 'exam-duel', undefined, 'kegelapan').battle;
    expect(kosong.player.maxMana).toBe(biasa.player.maxMana + 20);
    expect(kegelapan.player.magicPower).toBe(Math.round(biasa.player.magicPower * 1.12));
  });
});

describe('Tahap 13 — warga & peran NPC', () => {
  it('8 peran warga sama dengan NPC_ROLES; tiap lokasi punya warga', () => {
    expect(WARGA).toHaveLength(8);
    expect(WARGA.map((w) => w.role).sort()).toEqual([...NPC_ROLES].sort());
    expect(wargaForLocation('hage').map((w) => w.role)).toEqual(
      expect.arrayContaining(['tetua', 'anak', 'tabib', 'pedagang']),
    );
  });

  it('temui warga: 1 AP, efektif sekali per tahun, hadiah masuk & jurnal', () => {
    const s = dashboard();
    expect(s.world.locationId).toBe('hage');
    expect(wargaLockReason(s, 'guru')).toContain('tidak ada di tempat ini');
    expect(wargaLockReason(s, 'tetua')).toBeNull();

    const expBefore = s.character.exp;
    const levelBefore = s.character.level;
    const next = gameReducer(s, { type: 'MEET_WARGA', role: 'tetua' });
    expect(next.actions.ap).toBe(s.actions.ap - HARGA_WARGA_AP);
    expect(wargaMetThisYear(next, 'tetua')).toBe(true);
    expect(next.flags['warga_tetua_tahun']).toBe(1);
    expect(next.journal[next.journal.length - 1]!.yang).toBe('Warga');
    // EXP +18 (atau naik level bila cukup).
    expect(next.character.exp > expBefore || next.character.level > levelBefore).toBe(true);
    // Sekali per tahun: panggilan kedua tidak mengubah apa pun.
    expect(wargaLockReason(next, 'tetua')).toContain('sudah ditemui tahun ini');
    expect(meetWarga(next, 'tetua')).toBe(next);
    // Tahun berikutnya bisa ditemui lagi.
    const nextYear: GameState = { ...next, actions: { ...next.actions, year: 2 } };
    expect(wargaLockReason(nextYear, 'tetua')).toBeNull();
    const again = meetWarga(nextYear, 'tetua');
    expect(again.actions.ap).toBe(nextYear.actions.ap - 1);
    // AP habis → tidak bisa.
    const noAp: GameState = { ...dashboard(), actions: { ...dashboard().actions, ap: 0 } };
    expect(wargaLockReason(noAp, 'tetua')).toContain('AP tahun ini habis');
  });

  it('bangsawan memberi Clover +1 dan reputasi +2', () => {
    const base = dashboard();
    const s: GameState = { ...base, world: { ...base.world, locationId: 'ibu-kota' } };
    const next = meetWarga(s, 'bangsawan');
    expect(next.actions.clovers).toBe(s.actions.clovers + 1);
    expect(next.character.stats.reputation).toBe(s.character.stats.reputation + 2);
  });
});

describe('Tahap 13 — status tempur', () => {
  it('statusForAttribute memetakan atribut ke status yang benar', () => {
    expect(statusForAttribute('fire')).toBe('terbakar');
    expect(statusForAttribute('ice')).toBe('beku');
    expect(statusForAttribute('lightning')).toBe('lumpuh');
    expect(statusForAttribute('poison')).toBe('racun');
    expect(statusForAttribute('vine')).toBe('terikat');
    expect(statusForAttribute('blood')).toBe('pendarahan');
    expect(statusForAttribute('slash')).toBe('pendarahan');
    expect(statusForAttribute('sword')).toBe('pendarahan');
    expect(statusForAttribute('steel')).toBe('pendarahan');
    expect(statusForAttribute('wind')).toBeNull();
  });

  it('pendarahan: DoT 4% Max HP per giliran dan durasi turun', () => {
    const bleeding = addStatus(unit({ hp: 200, maxHp: 200 }), 'pendarahan', 2);
    const tick = tickTurnStatuses(bleeding);
    const dmg = Math.round(200 * STATUS_DOT_RATIO.pendarahan!);
    expect(dmg).toBe(8);
    expect(tick.dot).toEqual([{ id: 'pendarahan', damage: dmg }]);
    expect(tick.combatant.hp).toBe(200 - dmg);
    expect(tick.combatant.statuses).toEqual([{ id: 'pendarahan', turns: 1 }]);
    expect(tick.stunned).toBeNull();
  });

  it('skill atribut Tebasan (slash) memberi Pendarahan ke musuh', () => {
    const ch = testCharacter({ attribute: 'slash', level: 1 });
    const player = makePlayerCombatant(ch, 'biasa');
    const foe = unit({ id: 'enemy', name: 'Boneka', side: 'enemy', attribute: 'earth', speed: 1, hp: 500, maxHp: 500, magicPower: 1, defense: 1 });
    const battle: BattleState = { ...makeBattle(), player, enemy: foe };
    const res = performPlayerAction(battle, { type: 'skill', skillId: 'slash-1' }, 123);
    expect(res.battle.log.some((l) => l.text.includes('terkena Pendarahan'))).toBe(true);
  });

  it('tickTurnStatuses: DoT memotong HP sesuai rasio, beku/lumpuh melewatkan giliran, durasi turun', () => {
    const poisoned = addStatus(unit({ hp: 100, maxHp: 100 }), 'racun', 2);
    const tick = tickTurnStatuses(poisoned);
    const dmg = Math.round(100 * STATUS_DOT_RATIO.racun!);
    expect(tick.dot).toEqual([{ id: 'racun', damage: dmg }]);
    expect(tick.combatant.hp).toBe(100 - dmg);
    expect(tick.combatant.statuses).toEqual([{ id: 'racun', turns: 1 }]);
    expect(tick.stunned).toBeNull();
    // Durasi habis → status hilang.
    expect(tickTurnStatuses(tick.combatant).combatant.statuses).toEqual([]);
    // DoT tidak membuat HP negatif.
    const low = tickTurnStatuses(addStatus(unit({ hp: 3, maxHp: 100 }), 'racun')).combatant;
    expect(low.hp).toBe(0);
    // Beku → giliran terlewat lalu hilang (1 giliran).
    const frozen = tickTurnStatuses(addStatus(unit(), 'beku'));
    expect(frozen.stunned).toBe('beku');
    expect(frozen.combatant.statuses).toEqual([]);
    expect(frozen.dot).toEqual([]);
    const paralyzed = tickTurnStatuses(addStatus(unit(), 'lumpuh'));
    expect(paralyzed.stunned).toBe('lumpuh');
  });

  it('computeDamage: Serangan Naik +15% Magic Power; Tahan Naik +25% Defense; Terikat −20% Defense', () => {
    const atk = unit({ luck: 0 });
    const def = unit({ side: 'enemy', attribute: 'earth', defense: 20, luck: 0 });
    const plain = computeDamage(atk, def, 1, 1).damage;
    const up = computeDamage(addStatus(atk, 'serang-naik'), def, 1, 1).damage;
    expect(up).toBeGreaterThan(plain);
    expect(computeDamage({ ...atk, magicPower: Math.round(atk.magicPower * ATTACK_UP_MULT) }, def, 1, 1).damage).toBe(up);

    const guarded = computeDamage(atk, addStatus(def, 'tahan-naik'), 1, 1).damage;
    expect(guarded).toBeLessThan(plain);
    expect(
      computeDamage(atk, { ...def, defense: def.defense * DEFENSE_UP_MULT }, 1, 1).damage,
    ).toBe(guarded);

    const bound = computeDamage(atk, addStatus(def, 'terikat'), 1, 1).damage;
    expect(bound).toBeGreaterThan(plain);
    expect(computeDamage(atk, { ...def, defense: def.defense * BOUND_DEFENSE_MULT }, 1, 1).damage).toBe(bound);
  });

  it('skill atribut es memberi Beku → giliran musuh terlewat', () => {
    const ch = testCharacter({ attribute: 'ice', level: 1 });
    expect(getAttribute('ice').skills.some((s) => s.id === 'ice-1' && s.unlockLevel <= 1)).toBe(true);
    const player = makePlayerCombatant(ch, 'biasa');
    const foe = unit({ id: 'enemy', name: 'Boneka', side: 'enemy', attribute: 'earth', speed: 1, hp: 500, maxHp: 500, magicPower: 1, defense: 1 });
    const battle: BattleState = {
      ...makeBattle(),
      player,
      enemy: foe,
    };
    const res = performPlayerAction(battle, { type: 'skill', skillId: 'ice-1' }, 123);
    expect(res.battle.enemy.hp).toBeLessThan(500);
    expect(res.battle.log.some((l) => l.text.includes('terkena Beku'))).toBe(true);
    expect(res.battle.log.some((l) => l.text.includes('tidak bisa bertindak (Beku)'))).toBe(true);
    expect(res.battle.enemy.statuses ?? []).toEqual([]);
  });

  it('racun di awal giliran musuh mengurangi HP & tercatat di log', () => {
    const battle = makeBattle({}, { hp: 200, maxHp: 200, statuses: [{ id: 'racun', turns: 2 }] });
    const res = performPlayerAction(battle, { type: 'basic' }, 5);
    const dot = Math.round(200 * STATUS_DOT_RATIO.racun!);
    expect(res.battle.log.some((l) => l.text.includes(`terkena Racun (−${dot} HP)`))).toBe(true);
    // Musuh menerima damage serangan + DoT.
    expect(res.battle.enemy.hp).toBeLessThanOrEqual(200 - dot);
  });

  it('Terikat melarang kabur (flee) selama status masih aktif', () => {
    const battle = makeBattle({ statuses: [{ id: 'terikat', turns: 2 }] });
    const res = performPlayerAction(battle, { type: 'flee' }, 9);
    expect(res.battle.status).toBe('ongoing');
    expect(res.battle.log.some((l) => l.text.includes('terikat! Tidak bisa kabur'))).toBe(true);
    expect(res.usedSkillId).toBeNull();
  });

  it('pemain yang terkena DoT sampai HP 0 kalah di awal gilirannya', () => {
    const battle = makeBattle({ hp: 4, maxHp: 100, statuses: [{ id: 'terbakar', turns: 2 }] });
    const res = performPlayerAction(battle, { type: 'basic' }, 9);
    expect(res.battle.status).toBe('lost');
    expect(res.battle.player.hp).toBe(0);
    expect(res.battle.log.some((l) => l.text.includes('tumbang oleh Terbakar'))).toBe(true);
  });
});

describe('Tahap 13 — 3 bos baru & misi mematikan', () => {
  it('golem-lumut, raja-lendir, serigala-bara terdaftar beserta misi lethal-nya', () => {
    for (const [enemyId, missionId] of [
      ['golem-lumut', 'golem-lumut-purba'],
      ['raja-lendir', 'raja-lendir-pelabuhan'],
      ['serigala-bara', 'serigala-bara-perbatasan'],
    ] as const) {
      const enemy = getEnemy(enemyId);
      expect(enemy, enemyId).toBeTruthy();
      expect(enemy!.attributes.length).toBeGreaterThan(0);
      const mission = getMission(missionId);
      expect(mission, missionId).toBeTruthy();
      expect(mission!.lethal).toBe(true);
      expect(mission!.enemyId).toBe(enemyId);
      expect((mission!.lokasi ?? []).length).toBeGreaterThan(0);
    }
  });

  it('startBattle memakai musuh & konteks lethal yang benar', () => {
    const ch = testCharacter({ level: 5 });
    const res = startBattle(ch, 'golem-lumut', 31, 'lethal-encounter', 'golem-lumut-purba', 'biasa');
    expect(res.battle.context).toBe('lethal-encounter');
    expect(res.battle.missionId).toBe('golem-lumut-purba');
    expect(res.battle.enemy.name).toBe(getEnemy('golem-lumut')!.name);
    expect(res.battle.log[0]!.text).toContain('Pertarungan mematikan dimulai!');
  });
});

describe('Tahap 13 — simpan v15', () => {
  it('v14 → versi terbaru: perlengkapan default kosong, grimoire.jenis default biasa', () => {
    expect(SAVE_VERSION).toBe(26);
    const base = createNewGame(INPUT, 7, '2026-01-01T00:00:00.000Z');
    const v14 = JSON.parse(JSON.stringify(base)) as Record<string, unknown>;
    v14.version = 14;
    const actions = v14.actions as Record<string, unknown>;
    delete actions.ownedEquipment;
    delete actions.equipment;
    delete (v14.grimoire as Record<string, unknown>).jenis;
    const res = parseSave({ version: 14, savedAt: '2026-01-01T00:00:00.000Z', state: v14 });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.migratedFrom).toBe(14);
      expect(res.state.version).toBe(SAVE_VERSION);
      expect(res.state.actions.ownedEquipment).toEqual([]);
      expect(res.state.actions.equipment).toEqual({ weapon: null, zirah: null, sepatu: null, jimat: null });
      expect(res.state.actions.careerId).toBeNull();
      expect(res.state.actions.marketBought).toEqual({});
      expect(res.state.grimoire.jenis).toBe('biasa');
    }
  });

  it('v15 mempertahankan perlengkapan terpakai & jenis grimoire yang valid', () => {
    const base = createNewGame(INPUT, 7, '2026-01-01T00:00:00.000Z');
    const s: GameState = {
      ...base,
      phase: 'dashboard',
      grimoire: { ...base.grimoire, jenis: 'suci' },
      actions: {
        ...base.actions,
        ownedEquipment: ['sword-epik', 'zirah-umum'],
        equipment: { weapon: 'sword-epik', zirah: 'zirah-umum', sepatu: null, jimat: null },
      },
    };
    const ok = parseSave({ version: SAVE_VERSION, savedAt: 'x', state: s });
    expect(ok.ok).toBe(true);
    if (ok.ok) {
      expect(ok.state.actions.ownedEquipment).toEqual(['sword-epik', 'zirah-umum']);
      expect(ok.state.actions.equipment.weapon).toBe('sword-epik');
      expect(ok.state.grimoire.jenis).toBe('suci');
    }
  });

  it('menolak data perlengkapan/jenis/status tempur yang rusak', () => {
    const base = createNewGame(INPUT, 7, '2026-01-01T00:00:00.000Z');
    const withActions = (patch: Record<string, unknown>, extra: Record<string, unknown> = {}) => ({
      version: SAVE_VERSION,
      savedAt: 'x',
      state: { ...base, ...extra, actions: { ...base.actions, ...patch } },
    });
    expect(parseSave(withActions({ ownedEquipment: [5] })).ok).toBe(false);
    expect(parseSave(withActions({ equipment: { weapon: 5, zirah: null, sepatu: null, jimat: null } })).ok).toBe(false);
    expect(parseSave(withActions({ equipment: null })).ok).toBe(false);
    expect(
      parseSave({
        version: SAVE_VERSION,
        savedAt: 'x',
        state: { ...base, grimoire: { ...base.grimoire, jenis: 'api' } },
      }).ok,
    ).toBe(false);
    // Status tempur rusak pada fase battle.
    const badBattle = {
      version: SAVE_VERSION,
      savedAt: 'x',
      state: {
        ...base,
        phase: 'battle',
        battle: {
          context: 'exam-duel',
          enemyDefId: 'kael',
          player: { statuses: [{ id: 'api', turns: 1 }] },
          enemy: {},
          round: 1,
          queue: ['player'],
          status: 'ongoing',
        },
      },
    };
    expect(parseSave(badBattle).ok).toBe(false);
  });

  it('menerima status tempur valid pada fase battle', () => {
    const base = createNewGame(INPUT, 7, '2026-01-01T00:00:00.000Z');
    const goodBattle = {
      version: SAVE_VERSION,
      savedAt: 'x',
      state: {
        ...base,
        phase: 'battle',
        battle: {
          context: 'exam-duel',
          enemyDefId: 'kael',
          player: { statuses: [{ id: 'racun', turns: 2 }] },
          enemy: { statuses: [{ id: 'terbakar', turns: 1 }] },
          round: 1,
          queue: ['player'],
          status: 'ongoing',
        },
      },
    };
    expect(parseSave(goodBattle).ok).toBe(true);
  });
});
