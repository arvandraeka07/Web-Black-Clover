import { describe, expect, it } from 'vitest';
import { ATTRIBUTES, findSkillDef } from '../data';
import type { BattleState, Character, Combatant } from '../types/game';
import {
  BASIC_ATTACK_POWER,
  beginTurn,
  buildQueue,
  chooseEnemyAction,
  computeDamage,
  critChancePercent,
  makeEnemyCombatant,
  makePlayerCombatant,
  manaRegenAmount,
  performPlayerAction,
  startBattle,
} from './combat';
import { getEffectiveness, getElementMultiplier } from './elements';
import { defaultBaseStats } from './progression';
import { nextFloat } from './rng';

function findCritState(wantCrit: boolean, luck = 0): number {
  const chance = Math.min(0.5, 0.03 + luck * 0.004);
  for (let s = 1; s < 20000; s++) {
    const roll = nextFloat(s);
    if (wantCrit ? roll.value < chance : roll.value >= chance) return s;
  }
  throw new Error('state tidak ditemukan');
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

const player = (o: Partial<Combatant> = {}): Combatant => unit({ id: 'player', name: 'Arka', side: 'player', ...o });
const enemy = (o: Partial<Combatant> = {}): Combatant => unit({ id: 'enemy', name: 'Kael', side: 'enemy', attribute: 'fire', ...o });

function makeBattle(playerOver: Partial<Combatant> = {}, enemyOver: Partial<Combatant> = {}): BattleState {
  return {
    context: 'exam-duel',
    enemyDefId: 'kael',
    player: player({ speed: 100, ...playerOver }),
    enemy: enemy({ speed: 1, ...enemyOver }),
    round: 1,
    queue: ['player', 'enemy'],
    status: 'ongoing',
    log: [],
    logCounter: 0,
    startedFirst: 'player',
    lastEvent: null,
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

describe('bagan elemen', () => {
  it('Api > Angin > Air > Api dengan pengali 1,3 / 0,7 / 1', () => {
    expect(getElementMultiplier('fire', 'wind')).toBe(1.3);
    expect(getElementMultiplier('wind', 'fire')).toBe(0.7);
    expect(getElementMultiplier('wind', 'water')).toBe(1.3);
    expect(getElementMultiplier('water', 'wind')).toBe(0.7);
    expect(getElementMultiplier('water', 'fire')).toBe(1.3);
    expect(getElementMultiplier('fire', 'water')).toBe(0.7);
    expect(getElementMultiplier('fire', 'fire')).toBe(1);
    expect(getElementMultiplier('water', 'water')).toBe(1);
    expect(getEffectiveness('fire', 'wind')).toBe('strong');
    expect(getEffectiveness('fire', 'water')).toBe('weak');
    expect(getEffectiveness('wind', 'fire')).toBe('weak');
    expect(getEffectiveness('wind', 'water')).toBe('strong');
    expect(getEffectiveness('water', 'fire')).toBe('strong');
    expect(getEffectiveness('water', 'wind')).toBe('weak');
    expect(getEffectiveness('fire', 'fire')).toBe('neutral');
  });
});

describe('rumus damage', () => {
  // (22 x 1.0) - (10 x 0.5) = 17
  const attacker = unit({ magicPower: 22, defense: 10, luck: 0, attribute: 'fire' });
  const defender = unit({ defense: 10, attribute: 'fire' });
  const normal = findCritState(false);
  const critical = findCritState(true);

  it('base netral tanpa kritis: (Magic Power x power) - (Defense x 0,5)', () => {
    const res = computeDamage(attacker, defender, 1.0, normal);
    expect(res.crit).toBe(false);
    expect(res.damage).toBe(17);
    expect(res.effectiveness).toBe('neutral');
  });

  it('elemen unggul x1,3 dan lemah x0,7', () => {
    const strong = computeDamage(attacker, { ...defender, attribute: 'wind' }, 1.0, normal);
    expect(strong.effectiveness).toBe('strong');
    expect(strong.damage).toBe(Math.round(17 * 1.3));
    const weak = computeDamage(attacker, { ...defender, attribute: 'water' }, 1.0, normal);
    expect(weak.effectiveness).toBe('weak');
    expect(weak.damage).toBe(Math.round(17 * 0.7));
  });

  it('kritis x1,5 dan digabung elemen', () => {
    const crit = computeDamage(attacker, defender, 1.0, critical);
    expect(crit.crit).toBe(true);
    expect(crit.damage).toBe(Math.round(17 * 1.5));
    const critStrong = computeDamage(attacker, { ...defender, attribute: 'wind' }, 1.0, critical);
    expect(critStrong.damage).toBe(Math.round(17 * 1.3 * 1.5));
  });

  it('bertahan mengurangi damage menjadi setengah', () => {
    const res = computeDamage(attacker, { ...defender, defending: true }, 1.0, normal);
    expect(res.damage).toBe(Math.round(17 * 0.5));
    const both = computeDamage(attacker, { ...defender, defending: true, attribute: 'wind' }, 1.0, critical);
    expect(both.damage).toBe(Math.round(17 * 1.3 * 1.5 * 0.5));
  });

  it('damage minimal 1 walau defense sangat tinggi', () => {
    const tank = { ...defender, defense: 99999 };
    expect(computeDamage(attacker, tank, 1.0, normal).damage).toBe(1);
    expect(computeDamage(attacker, { ...tank, attribute: 'water' }, 1.0, normal).damage).toBe(1);
    expect(computeDamage(attacker, { ...tank, defending: true }, 1.0, normal).damage).toBe(1);
    expect(computeDamage(attacker, tank, 0.01, normal).damage).toBeGreaterThanOrEqual(1);
  });

  it('peluang kritis = min(50%, 3% + Luck x 0,4%)', () => {
    expect(critChancePercent(0)).toBe(3);
    expect(critChancePercent(10)).toBe(7);
    expect(critChancePercent(50)).toBe(23);
    expect(critChancePercent(500)).toBe(50);
    let state = 100;
    let crits = 0;
    const N = 4000;
    const lucky = { ...attacker, luck: 50 };
    for (let i = 0; i < N; i++) {
      const res = computeDamage(lucky, defender, 1.0, state);
      state = res.rngState;
      if (res.crit) crits += 1;
    }
    const rate = crits / N;
    expect(rate).toBeGreaterThan(0.16);
    expect(rate).toBeLessThan(0.3);
  });
});

describe('mana & urutan giliran', () => {
  it('regenerasi mana 5% Max Mana (min 1)', () => {
    expect(manaRegenAmount(50)).toBe(2);
    expect(manaRegenAmount(100)).toBe(5);
    expect(manaRegenAmount(20)).toBe(1);
    expect(manaRegenAmount(10)).toBe(1);
    expect(manaRegenAmount(0)).toBe(0);
  });

  it('beginTurn mereset bertahan dan menambah mana sampai batas maks', () => {
    const c = unit({ mana: 10, maxMana: 50, defending: true });
    const next = beginTurn(c);
    expect(next.defending).toBe(false);
    expect(next.mana).toBe(12);
    const full = beginTurn(unit({ mana: 49, maxMana: 50, defending: true }));
    expect(full.mana).toBe(50);
    expect(c.defending).toBe(true);
  });

  it('urutan giliran berdasarkan Speed, seri diacak dengan RNG', () => {
    const fast = unit({ speed: 20 });
    const slow = unit({ speed: 10 });
    expect(buildQueue(fast, slow, 1).queue).toEqual(['player', 'enemy']);
    expect(buildQueue(slow, fast, 1).queue).toEqual(['enemy', 'player']);
    const tie1 = buildQueue(slow, { ...slow }, 1);
    const tie2 = buildQueue(slow, { ...slow }, 1);
    expect(tie1.queue).toEqual(tie2.queue);
    expect(tie1.queue).toHaveLength(2);
    expect(new Set(tie1.queue).size).toBe(2);
  });
});

describe('startBattle & Combatant', () => {
  it('makePlayerCombatant mengikuti statistik & jurus level', () => {
    const char = testCharacter({
      level: 3,
      stats: { ...defaultBaseStats(), magicPower: 28, maxHp: 110, hp: 110, maxMana: 60, mana: 60 },
    });
    const c = makePlayerCombatant(char);
    expect(c.name).toBe('Arka');
    expect(c.hp).toBe(110);
    expect(c.maxHp).toBe(110);
    expect(c.mana).toBe(60);
    expect(c.magicPower).toBe(28);
    expect(c.skillIds).toContain('api-percikan');
    expect(c.skillIds).toContain('api-selendang');
    expect(c.skillIds).not.toContain('api-meteor');
    expect(c.ultimateId).toBe('api-mahkota');
    expect(c.ultimateUsed).toBe(false);
    const lv1 = makePlayerCombatant(testCharacter());
    expect(lv1.skillIds).toEqual(['api-percikan', 'api-bola']);
    expect(lv1.ultimateId).toBeNull();
  });

  it('makeEnemyCombatant menskalakan stat sesuai level', () => {
    const lv1 = makeEnemyCombatant({ id: 'kael', name: 'Kael', title: '', attributes: ['fire'], base: { hp: 96, mana: 46, magicPower: 18, strength: 10, defense: 8, speed: 10, luck: 6 }, perLevel: { hp: 12, mana: 4, magicPower: 2, strength: 1, defense: 1, speed: 1, luck: 1 }, hint: '' }, 1, 'water');
    expect(lv1.hp).toBe(96);
    expect(lv1.mana).toBe(46);
    expect(lv1.attribute).toBe('water');
    expect(lv1.side).toBe('enemy');
    const lv3 = makeEnemyCombatant({ id: 'kael', name: 'Kael', title: '', attributes: ['fire'], base: { hp: 96, mana: 46, magicPower: 18, strength: 10, defense: 8, speed: 10, luck: 6 }, perLevel: { hp: 12, mana: 4, magicPower: 2, strength: 1, defense: 1, speed: 1, luck: 1 }, hint: '' }, 3, 'wind');
    expect(lv3.hp).toBe(120);
    expect(lv3.magicPower).toBe(22);
    expect(lv3.speed).toBe(12);
    expect(lv3.skillIds).toContain('angin-puyuh');
    expect(lv3.ultimateId).toBe('angin-raja');
  });

  it('startBattle menyiapkan duel Kael selevel pemain; pemain lebih cepat bergerak dulu', () => {
    const char = testCharacter({ level: 2, stats: { ...defaultBaseStats(), speed: 40, magicPower: 25 } });
    const started = startBattle(char, 'kael', 12345);
    expect(started.battle.status).toBe('ongoing');
    expect(started.battle.enemy.name).toBe('Kael');
    expect(started.battle.enemy.level).toBe(2);
    expect(ATTRIBUTES.some((a) => a.id === started.battle.enemy.attribute)).toBe(true);
    expect(started.battle.queue[0]).toBe('player');
    expect(started.battle.log.length).toBeGreaterThanOrEqual(2);
    expect(started.battle.log[0]?.kind).toBe('info');
    expect(started.battle.player.name).toBe('Arka');
    const again = startBattle(char, 'kael', 12345);
    expect(again.battle.enemy.attribute).toBe(started.battle.enemy.attribute);
  });

  it('startBattle: musuh yang lebih cepat bertindak otomatis sebelum giliran pemain', () => {
    const char = testCharacter({ stats: { ...defaultBaseStats(), speed: 1, defense: 0, maxHp: 500, hp: 500 } });
    const started = startBattle(char, 'kael', 77);
    expect(started.battle.queue[0]).toBe('player');
    expect(started.battle.player.hp).toBeLessThan(500);
    const slower = startBattle(testCharacter(), 'kael', 77);
    expect(() => startBattle(char, 'tidak-ada', 1)).toThrow();
    expect(slower.battle.player.name).toBe('Arka');
  });
});

describe('aksi pemain', () => {
  it('serangan dasar mengurangi HP musuh tanpa biaya mana; musuh membalas otomatis', () => {
    const battle = makeBattle();
    const res = performPlayerAction(battle, { type: 'basic' }, findCritState(false));
    expect(res.usedSkillId).toBeNull();
    expect(res.battle.enemy.hp).toBeLessThan(96);
    expect(res.battle.player.mana).toBe(50);
    expect(res.battle.player.hp).toBeLessThan(100);
    expect(res.battle.queue[0]).toBe('player');
    expect(res.battle.status).toBe('ongoing');
    const kinds = res.battle.log.map((l) => l.kind);
    expect(kinds).toContain('basic');
  });

  it('jurus mengurangi mana dan HP musuh; mastery id dikembalikan', () => {
    const battle = makeBattle();
    const res = performPlayerAction(battle, { type: 'skill', skillId: 'api-bola' }, findCritState(false));
    expect(res.usedSkillId).toBe('api-bola');
    // Mana awal penuh -> regen terpotong di max 50, lalu -5 = 45
    expect(res.battle.player.mana).toBe(45);
    expect(res.battle.enemy.hp).toBeLessThan(96);
    expect(res.battle.log.some((l) => l.kind === 'skill')).toBe(true);
  });

  it('jurus ditolak bila mana kurang, jurus tak dikenal, atau bukan milik atribut', () => {
    const noMana = makeBattle({ mana: 0, maxMana: 0 });
    expect(performPlayerAction(noMana, { type: 'skill', skillId: 'api-bola' }, 1).battle).toBe(noMana);
    expect(performPlayerAction(noMana, { type: 'skill', skillId: 'api-bola' }, 1).usedSkillId).toBeNull();

    const battle = makeBattle();
    const unknown = performPlayerAction(battle, { type: 'skill', skillId: 'api-tidak-ada' }, 1);
    expect(unknown.battle).toBe(battle);
    expect(unknown.usedSkillId).toBeNull();
    const locked = performPlayerAction(battle, { type: 'skill', skillId: 'api-pilar' }, 1);
    expect(locked.battle).toBe(battle);
    const otherAttr = performPlayerAction(battle, { type: 'skill', skillId: 'air-percikan' }, 1);
    expect(otherAttr.battle).toBe(battle);
  });

  it('bertahan memasang status defending (damage musuh berikutnya setengah)', () => {
    const battle = makeBattle();
    const res = performPlayerAction(battle, { type: 'defend' }, 1);
    expect(res.usedSkillId).toBeNull();
    expect(res.battle.player.defending).toBe(true);
    expect(res.battle.log.some((l) => l.kind === 'defend' && l.actor === 'player')).toBe(true);
    // giliran musuh sudah lewat dan giliran kembali ke pemain
    expect(res.battle.queue[0]).toBe('player');
  });

  it('ultimate: butuh level 3 (ultimateId), hanya sekali per duel', () => {
    const beforeUnlock = makeBattle({ ultimateId: null, skillIds: ['api-percikan', 'api-bola'] });
    expect(performPlayerAction(beforeUnlock, { type: 'ultimate' }, 1).battle).toBe(beforeUnlock);

    const battle = makeBattle(
      { hp: 500, maxHp: 500, mana: 60, maxMana: 60, ultimateId: 'api-mahkota' },
      { hp: 2000, maxHp: 2000, mana: 0, maxMana: 0, magicPower: 1 },
    );
    const first = performPlayerAction(battle, { type: 'ultimate' }, findCritState(false));
    expect(first.usedSkillId).toBe('api-mahkota');
    expect(first.battle.player.ultimateUsed).toBe(true);
    expect(first.battle.log.some((l) => l.kind === 'ultimate')).toBe(true);
    expect(first.battle.enemy.hp).toBeLessThan(2000);

    const second = performPlayerAction(first.battle, { type: 'ultimate' }, 1);
    expect(second.battle).toBe(first.battle);
    expect(second.usedSkillId).toBeNull();
  });

  it('kabur selalu berhasil dan mengakhiri duel', () => {
    const battle = makeBattle();
    const res = performPlayerAction(battle, { type: 'flee' }, 1);
    expect(res.battle.status).toBe('fled');
    expect(res.usedSkillId).toBeNull();
    expect(res.battle.log.some((l) => l.kind === 'flee')).toBe(true);
    const after = performPlayerAction(res.battle, { type: 'basic' }, 1);
    expect(after.battle).toBe(res.battle);
  });

  it('tidak bisa bertindak saat bukan giliran pemain atau duel sudah selesai', () => {
    const enemyTurn = makeBattle();
    enemyTurn.queue = ['enemy', 'player'];
    expect(performPlayerAction(enemyTurn, { type: 'basic' }, 1).battle).toBe(enemyTurn);

    const ended = makeBattle();
    ended.status = 'won';
    expect(performPlayerAction(ended, { type: 'defend' }, 1).battle).toBe(ended);
    const fled = makeBattle();
    fled.status = 'fled';
    expect(performPlayerAction(fled, { type: 'basic' }, 1).battle).toBe(fled);
  });

  it('menang saat HP musuh habis; kalah saat HP pemain habis', () => {
    const battle = makeBattle({ magicPower: 9999 }, { hp: 10, maxHp: 10 });
    const won = performPlayerAction(battle, { type: 'basic' }, findCritState(false));
    expect(won.battle.status).toBe('won');
    expect(won.battle.enemy.hp).toBe(0);
    expect(won.battle.log[won.battle.log.length - 1]?.kind).toBe('end');

    const doomed = makeBattle({ hp: 1, maxHp: 10, defense: 0 }, { speed: 50, magicPower: 500 });
    const lost = performPlayerAction(doomed, { type: 'defend' }, findCritState(false));
    expect(lost.battle.status).toBe('lost');
    expect(lost.battle.player.hp).toBe(0);
  });

  it('ronde bertambah dan antrean dibangun ulang dengan urutan Speed', () => {
    const battle = makeBattle({ defense: 9999, hp: 9999, maxHp: 9999 }, { defense: 9999, hp: 9999, maxHp: 9999, magicPower: 0 });
    const first = performPlayerAction(battle, { type: 'defend' }, 1);
    expect(first.battle.round).toBe(2);
    expect(first.battle.queue[0]).toBe('player');
    // Pemain (speed 100) selalu lebih dulu; setelah bertahan dan musuh bertindak, giliran kembali ke pemain.
    expect(first.battle.round).toBeGreaterThanOrEqual(2);
  });
});

describe('AI musuh', () => {
  it('bertahan saat HP < 30% dengan peluang tertentu', () => {
    const low = makeBattle({}, { hp: 20, maxHp: 100 });
    let defend = 0;
    let state = 1;
    const N = 2000;
    for (let i = 0; i < N; i++) {
      const res = chooseEnemyAction(low, state);
      state = res.rngState;
      if (res.action.type === 'defend') defend += 1;
    }
    const rate = defend / N;
    expect(rate).toBeGreaterThan(0.1);
    expect(rate).toBeLessThan(0.35);

    const healthy = makeBattle({}, { hp: 100, maxHp: 100 });
    state = 1;
    for (let i = 0; i < 500; i++) {
      const res = chooseEnemyAction(healthy, state);
      expect(res.action.type).not.toBe('defend');
      state = res.rngState;
    }
  });

  it('memakai ultimate bila tersedia dan belum dipakai; tidak pernah memilih aksi tak valid', () => {
    const withUlt = makeBattle({}, { hp: 200, maxHp: 200, mana: 60, maxMana: 60, ultimateId: 'api-mahkota', ultimateUsed: false });
    let ultCount = 0;
    let state = 10;
    for (let i = 0; i < 1500; i++) {
      const res = chooseEnemyAction(withUlt, state);
      state = res.rngState;
      if (res.action.type === 'ultimate') ultCount += 1;
      if (res.action.type === 'skill') {
        const def = findSkillDef(withUlt.enemy.attribute, res.action.skillId);
        expect(def).toBeTruthy();
        expect(def!.ultimate).toBe(false);
        expect(withUlt.enemy.skillIds).toContain(res.action.skillId);
        expect(def!.manaCost).toBeLessThanOrEqual(withUlt.enemy.mana);
      }
    }
    expect(ultCount).toBeGreaterThan(0);
    expect(ultCount / 1500).toBeLessThan(0.25);

    const usedUlt = { ...withUlt, enemy: { ...withUlt.enemy, ultimateUsed: true } };
    state = 10;
    for (let i = 0; i < 300; i++) {
      const res = chooseEnemyAction(usedUlt, state);
      expect(res.action.type).not.toBe('ultimate');
      state = res.rngState;
    }

    const noMana = makeBattle({}, { hp: 200, maxHp: 200, mana: 0, maxMana: 0, ultimateUsed: true });
    state = 10;
    for (let i = 0; i < 300; i++) {
      const res = chooseEnemyAction(noMana, state);
      expect(res.action.type).toBe('basic');
      state = res.rngState;
    }
  });

  it('BASIC_ATTACK_POWER tidak memakai mana dan bernilai 0,85', () => {
    expect(BASIC_ATTACK_POWER).toBe(0.85);
  });
});
