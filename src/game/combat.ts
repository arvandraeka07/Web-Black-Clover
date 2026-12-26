import { findSkillDef, getAttribute, getEnemy } from '../data';
import type {
  BattleAction,
  BattleLogEntry,
  BattleState,
  Character,
  Combatant,
  EnemyDef,
  Side,
  SkillLookup,
} from '../types/game';
import { pickEnemyAttribute } from './character';
import { getEffectiveness, getElementMultiplier, type Effectiveness } from './elements';
import { nextFloat, nextInt, pickOne } from './rng';

/** Pengali power untuk Serangan Dasar (tanpa biaya mana). */
export const BASIC_ATTACK_POWER = 0.85;
/** Regenerasi mana tiap awal giliran sendiri: 5% dari Max Mana (minimal 1). */
export const MANA_REGEN_RATE = 0.05;
/** Pengali damage serangan kritis. */
export const CRIT_MULTIPLIER = 1.5;
/** Pengurang damage saat bertahan. */
export const DEFEND_REDUCTION = 0.5;
/** Faktor Defense pada rumus damage: (Magic Power x power) - (Defense x 0,5). */
export const DEFENSE_FACTOR = 0.5;
/** Peluang kritis dasar + Luck x 0,4% (maks 50%). */
export const CRIT_CHANCE_BASE = 0.03;
export const CRIT_CHANCE_PER_LUCK = 0.004;

export interface DamageResult {
  damage: number;
  crit: boolean;
  effectiveness: Effectiveness;
  rngState: number;
}

/**
 * Rumus damage resmi:
 * (Magic Power x power) - (Defense x 0,5), minimal 1;
 * lalu dikali pengali elemen (1,3 unggul / 0,7 lemah), kritikal (x1,5),
 * dan dibagi dua bila target sedang bertahan.
 */
export function computeDamage(attacker: Combatant, defender: Combatant, power: number, rngState: number): DamageResult {
  const critChance = Math.min(0.5, CRIT_CHANCE_BASE + attacker.luck * CRIT_CHANCE_PER_LUCK);
  const critRoll = nextFloat(rngState);
  const crit = critRoll.value < critChance;
  const rng = critRoll.state;

  const base = Math.max(1, attacker.magicPower * power - defender.defense * DEFENSE_FACTOR);
  const elementMult = getElementMultiplier(attacker.attribute, defender.attribute);
  let dmg = base * elementMult;
  if (crit) dmg *= CRIT_MULTIPLIER;
  if (defender.defending) dmg *= DEFEND_REDUCTION;
  const damage = Math.max(1, Math.round(dmg));

  return {
    damage,
    crit,
    effectiveness: getEffectiveness(attacker.attribute, defender.attribute),
    rngState: rng,
  };
}

/** Pulihkan mana 5% Max Mana (min 1) bila Max Mana > 0. */
export function manaRegenAmount(maxMana: number): number {
  if (maxMana <= 0) return 0;
  return Math.max(1, Math.floor(maxMana * MANA_REGEN_RATE));
}

/** Awal giliran combatant: reset status bertahan lalu regenerasi mana. */
export function beginTurn(combatant: Combatant): Combatant {
  const regen = manaRegenAmount(combatant.maxMana);
  return {
    ...combatant,
    defending: false,
    mana: Math.min(combatant.maxMana, combatant.mana + regen),
  };
}

/** Susun urutan giliran satu ronde berdasarkan Speed (seri diacak dengan RNG). */
export function buildQueue(player: Combatant, enemy: Combatant, rngState: number): { queue: Side[]; rngState: number } {
  if (player.speed > enemy.speed) return { queue: ['player', 'enemy'], rngState };
  if (enemy.speed > player.speed) return { queue: ['enemy', 'player'], rngState };
  const roll = nextInt(rngState, 0, 1);
  return { queue: roll.value === 0 ? ['player', 'enemy'] : ['enemy', 'player'], rngState: roll.state };
}

export function makePlayerCombatant(character: Character): Combatant {
  const attr = getAttribute(character.attribute);
  const level = character.level;
  const skills = attr.skills.filter((s) => s.unlockLevel <= level);
  return {
    id: 'player',
    name: character.name,
    side: 'player',
    attribute: character.attribute,
    level,
    hp: character.stats.maxHp,
    maxHp: character.stats.maxHp,
    mana: character.stats.maxMana,
    maxMana: character.stats.maxMana,
    magicPower: character.stats.magicPower,
    strength: character.stats.strength,
    defense: character.stats.defense,
    speed: character.stats.speed,
    luck: character.stats.luck,
    skillIds: skills.map((s) => s.id),
    ultimateId: attr.ultimate.unlockLevel <= level ? attr.ultimate.id : null,
    ultimateUsed: false,
    defending: false,
  };
}

export function makeEnemyCombatant(def: EnemyDef, level: number, attribute: Combatant['attribute']): Combatant {
  const lv = Math.max(1, Math.floor(level));
  const b = def.base;
  const p = def.perLevel;
  const attr = getAttribute(attribute);
  const skills = attr.skills.filter((s) => s.unlockLevel <= lv);
  const scale = (base: number, per: number) => Math.round(base + per * (lv - 1));
  return {
    id: 'enemy',
    name: def.name,
    side: 'enemy',
    attribute,
    level: lv,
    hp: scale(b.hp, p.hp),
    maxHp: scale(b.hp, p.hp),
    mana: scale(b.mana, p.mana),
    maxMana: scale(b.mana, p.mana),
    magicPower: scale(b.magicPower, p.magicPower),
    strength: scale(b.strength, p.strength),
    defense: scale(b.defense, p.defense),
    speed: scale(b.speed, p.speed),
    luck: scale(b.luck, p.luck),
    skillIds: skills.map((s) => s.id),
    ultimateId: attr.ultimate.unlockLevel <= lv ? attr.ultimate.id : null,
    ultimateUsed: false,
    defending: false,
  };
}

function pushLog(state: BattleState, entry: Omit<BattleLogEntry, 'id'>): BattleState {
  const logCounter = state.logCounter + 1;
  const full: BattleLogEntry = { ...entry, id: logCounter };
  const log = [...state.log, full].slice(-80);
  return { ...state, log, logCounter, lastEvent: full };
}

interface MoveSpec {
  id: string;
  name: string;
  power: number;
  manaCost: number;
  isUltimate: boolean;
}

function applyAttack(
  state: BattleState,
  side: Side,
  move: MoveSpec,
  rngState: number,
): { state: BattleState; rngState: number } {
  const attacker = side === 'player' ? state.player : state.enemy;
  const defender = side === 'player' ? state.enemy : state.player;
  const dmg = computeDamage(attacker, defender, move.power, rngState);
  const defenderHp = Math.max(0, defender.hp - dmg.damage);
  const nextAttacker: Combatant = {
    ...attacker,
    mana: Math.max(0, attacker.mana - move.manaCost),
    ultimateUsed: attacker.ultimateUsed || move.isUltimate,
  };
  const nextDefender: Combatant = { ...defender, hp: defenderHp };
  let nextState: BattleState =
    side === 'player'
      ? { ...state, player: nextAttacker, enemy: nextDefender }
      : { ...state, enemy: nextAttacker, player: nextDefender };

  const effText =
    dmg.effectiveness === 'strong' ? ' Efek elemen unggul!' : dmg.effectiveness === 'weak' ? ' Efek elemen lemah.' : '';
  const critText = dmg.crit ? ' Serangan kritis!' : '';
  let text: string;
  if (move.isUltimate) {
    text = `${attacker.name} melepaskan ${move.name}! ${defender.name} menerima ${dmg.damage} damage.${critText}${effText}`;
  } else if (move.id === 'basic') {
    text = `${attacker.name} menyerang dengan Serangan Dasar. ${defender.name} menerima ${dmg.damage} damage.${critText}${effText}`;
  } else {
    text = `${attacker.name} menggunakan ${move.name}. ${defender.name} menerima ${dmg.damage} damage.${critText}${effText}`;
  }
  nextState = pushLog(nextState, {
    round: nextState.round,
    actor: side,
    kind: move.isUltimate ? 'ultimate' : move.id === 'basic' ? 'basic' : 'skill',
    text,
    damage: dmg.damage,
    crit: dmg.crit,
    effectiveness: dmg.effectiveness,
    target: side === 'player' ? 'enemy' : 'player',
  });
  return { state: nextState, rngState: dmg.rngState };
}

/** AI musuh: memilih bertahan saat HP rendah, ultimate bila bisa, jurus, atau serangan dasar. */
export function chooseEnemyAction(
  state: BattleState,
  rngState: number,
): { action: BattleAction; rngState: number } {
  const enemy = state.enemy;
  let rng = rngState;
  const hpRatio = enemy.maxHp > 0 ? enemy.hp / enemy.maxHp : 0;
  if (hpRatio < 0.3) {
    const roll = nextFloat(rng);
    rng = roll.state;
    if (roll.value < 0.22) return { action: { type: 'defend' }, rngState: rng };
  }
  const usable = enemy.skillIds
    .map((id) => findSkillDef(enemy.attribute, id) as SkillLookup | undefined)
    .filter((s): s is SkillLookup => Boolean(s) && (s as SkillLookup).manaCost <= enemy.mana);
  const ultDef = enemy.ultimateId ? (findSkillDef(enemy.attribute, enemy.ultimateId) as SkillLookup | undefined) : undefined;
  const canUlt = Boolean(ultDef) && !enemy.ultimateUsed && enemy.mana >= (ultDef?.manaCost ?? Infinity);

  const roll = nextFloat(rng);
  rng = roll.state;
  if (canUlt && roll.value < 0.15) return { action: { type: 'ultimate' }, rngState: rng };
  if (usable.length > 0 && roll.value < 0.72) {
    const pick = pickOne(rng, usable);
    return { action: { type: 'skill', skillId: pick.value.id }, rngState: pick.state };
  }
  return { action: { type: 'basic' }, rngState: rng };
}

/** Jalankan giliran musuh otomatis sampai giliran pemain tiba atau pertarungan selesai. */
function runAutoTurns(state: BattleState, rngState: number): { battle: BattleState; rngState: number } {
  let current = state;
  let rng = rngState;
  let guard = 0;
  while (current.status === 'ongoing' && current.queue[0] === 'enemy' && guard < 8) {
    guard += 1;
    // Mulai giliran musuh.
    const enemy = beginTurn(current.enemy);
    current = { ...current, enemy };
    const chosen = chooseEnemyAction(current, rng);
    rng = chosen.rngState;
    const action = chosen.action;

    if (action.type === 'defend') {
      current = { ...current, enemy: { ...current.enemy, defending: true } };
      current = pushLog(current, {
        round: current.round,
        actor: 'enemy',
        kind: 'defend',
        text: `${current.enemy.name} bersiap bertahan. Damage berikutnya berkurang setengah.`,
      });
    } else if (action.type === 'basic') {
      const res = applyAttack(
        current,
        'enemy',
        { id: 'basic', name: 'Serangan Dasar', power: BASIC_ATTACK_POWER, manaCost: 0, isUltimate: false },
        rng,
      );
      current = res.state;
      rng = res.rngState;
    } else if (action.type === 'skill' || action.type === 'ultimate') {
      const skillId = action.type === 'skill' ? action.skillId : (current.enemy.ultimateId ?? '');
      const def = findSkillDef(current.enemy.attribute, skillId) as SkillLookup | undefined;
      const isUlt = action.type === 'ultimate';
      const valid = def && def.ultimate === isUlt && current.enemy.mana >= def.manaCost && (current.enemy.skillIds.includes(def.id) || isUlt);
      if (valid && def) {
        const res = applyAttack(
          current,
          'enemy',
          { id: def.id, name: def.name, power: def.power, manaCost: def.manaCost, isUltimate: isUlt },
          rng,
        );
        current = res.state;
        rng = res.rngState;
      } else {
        // Fallback: serangan dasar bila aksi tidak valid.
        const res = applyAttack(
          current,
          'enemy',
          { id: 'basic', name: 'Serangan Dasar', power: BASIC_ATTACK_POWER, manaCost: 0, isUltimate: false },
          rng,
        );
        current = res.state;
        rng = res.rngState;
      }
    } else {
      // Musuh tidak pernah kabur di duel ujian; perlakukan sebagai bertahan.
      current = { ...current, enemy: { ...current.enemy, defending: true } };
      current = pushLog(current, {
        round: current.round,
        actor: 'enemy',
        kind: 'defend',
        text: `${current.enemy.name} menahan posisi.`,
      });
    }

    if (current.player.hp <= 0) {
      current = { ...current, player: { ...current.player, hp: 0 }, status: 'lost' };
      const fight = current.context === 'lethal-encounter' ? 'pertarungan' : 'duel';
      current = pushLog(current, {
        round: current.round,
        actor: 'player',
        kind: 'end',
        text: `${current.player.name} tidak mampu melanjutkan. ${current.enemy.name} memenangkan ${fight}.`,
      });
      return { battle: current, rngState: rng };
    }

    // Buang giliran musuh dari antrean.
    let queue = current.queue.slice(1);
    let round = current.round;
    if (queue.length === 0) {
      round += 1;
      const rebuilt = buildQueue(current.player, current.enemy, rng);
      queue = rebuilt.queue;
      rng = rebuilt.rngState;
    }
    current = { ...current, queue, round };
  }
  return { battle: current, rngState: rng };
}

export interface StartBattleResult {
  battle: BattleState;
  rngState: number;
}

/** Mulai pertarungan melawan musuh dari data enemies.json (duel ujian atau encounter mematikan). */
export function startBattle(
  character: Character,
  enemyDefId: string,
  rngState: number,
  context: BattleState['context'] = 'exam-duel',
  missionId?: string,
): StartBattleResult {
  const def = getEnemy(enemyDefId);
  if (!def) throw new Error(`Musuh tidak dikenal: ${enemyDefId}`);
  const player = makePlayerCombatant(character);
  const attrStep = pickEnemyAttribute(rngState, def.attributes);
  let rng = attrStep.rngState;
  const enemy = makeEnemyCombatant(def, character.level, attrStep.attribute);
  const order = buildQueue(player, enemy, rng);
  rng = order.rngState;

  let battle: BattleState = {
    context,
    ...(missionId ? { missionId } : {}),
    enemyDefId,
    player,
    enemy,
    round: 1,
    queue: order.queue,
    status: 'ongoing',
    log: [],
    logCounter: 0,
    startedFirst: order.queue[0] ?? 'player',
    lastEvent: null,
  };
  battle = pushLog(battle, {
    round: 1,
    kind: 'info',
    text: `${context === 'lethal-encounter' ? 'Pertarungan mematikan dimulai!' : 'Duel dimulai!'} ${player.name} (${getAttribute(player.attribute).name}) melawan ${enemy.name} (${getAttribute(enemy.attribute).name}).`,
  });
  battle = pushLog(battle, {
    round: 1,
    kind: 'info',
    text: `${order.queue[0] === 'player' ? player.name : enemy.name} bergerak lebih dulu berdasarkan Speed.`,
  });

  const advanced = runAutoTurns(battle, rng);
  return { battle: advanced.battle, rngState: advanced.rngState };
}

export interface BattleActionResult {
  battle: BattleState;
  rngState: number;
  /** Id jurus yang benar-benar dipakai (untuk menaikkan mastery); null bila bukan aksi valid. */
  usedSkillId: string | null;
}

/** Aksi pemain pada gilirannya; giliran musuh otomatis menyusul. */
export function performPlayerAction(battle: BattleState, action: BattleAction, rngState: number): BattleActionResult {
  if (battle.status !== 'ongoing' || battle.queue[0] !== 'player') {
    return { battle, rngState, usedSkillId: null };
  }
  let rng = rngState;
  const playerAtStart = beginTurn(battle.player);
  let state: BattleState = { ...battle, player: playerAtStart };
  let usedSkillId: string | null = null;

  if (action.type === 'flee') {
    const lethal = state.context === 'lethal-encounter';
    state = { ...state, player: { ...playerAtStart, defending: false }, status: 'fled' };
    state = pushLog(state, {
      round: state.round,
      actor: 'player',
      kind: 'flee',
      text: lethal ? `${playerAtStart.name} memilih mundur dari pertarungan.` : `${playerAtStart.name} memilih mundur dari duel.`,
      target: 'enemy',
    });
    state = pushLog(state, {
      round: state.round,
      actor: 'player',
      kind: 'end',
      text: lethal
        ? `Pertarungan dihentikan. ${playerAtStart.name} mundur dengan selamat.`
        : `Duel dihentikan. ${playerAtStart.name} mundur dengan hormat.`,
    });
    return { battle: state, rngState: rng, usedSkillId: null };
  }

  if (action.type === 'defend') {
    state = { ...state, player: { ...playerAtStart, defending: true } };
    state = pushLog(state, {
      round: state.round,
      actor: 'player',
      kind: 'defend',
      text: `${playerAtStart.name} bersiap bertahan. Damage masuk berikutnya berkurang setengah sampai giliran berikutnya.`,
    });
  } else if (action.type === 'basic') {
    const res = applyAttack(
      state,
      'player',
      { id: 'basic', name: 'Serangan Dasar', power: BASIC_ATTACK_POWER, manaCost: 0, isUltimate: false },
      rng,
    );
    state = res.state;
    rng = res.rngState;
  } else if (action.type === 'skill' || action.type === 'ultimate') {
    const isUlt = action.type === 'ultimate';
    const skillId = action.type === 'skill' ? action.skillId : (playerAtStart.ultimateId ?? '');
    const def = findSkillDef(playerAtStart.attribute, skillId) as SkillLookup | undefined;
    const valid =
      Boolean(def) &&
      def!.ultimate === isUlt &&
      (!isUlt || (playerAtStart.ultimateId !== null && !playerAtStart.ultimateUsed)) &&
      (isUlt || playerAtStart.skillIds.includes(def!.id)) &&
      playerAtStart.mana >= def!.manaCost;
    if (!valid || !def) return { battle, rngState, usedSkillId: null };
    const res = applyAttack(
      state,
      'player',
      { id: def.id, name: def.name, power: def.power, manaCost: def.manaCost, isUltimate: isUlt },
      rng,
    );
    state = res.state;
    rng = res.rngState;
    usedSkillId = def.id;
  } else {
    return { battle, rngState, usedSkillId: null };
  }

  if (state.enemy.hp <= 0) {
    state = { ...state, enemy: { ...state.enemy, hp: 0 }, status: 'won' };
    const fight = state.context === 'lethal-encounter' ? 'pertarungan' : 'duel';
    state = pushLog(state, {
      round: state.round,
      actor: 'enemy',
      kind: 'end',
      text: `${state.enemy.name} tidak mampu melanjutkan. ${playerAtStart.name} memenangkan ${fight}!`,
    });
    return { battle: state, rngState: rng, usedSkillId };
  }

  // Buang giliran pemain, lalu jalankan giliran musuh otomatis.
  let queue = state.queue.slice(1);
  let round = state.round;
  if (queue.length === 0) {
    round += 1;
    const rebuilt = buildQueue(state.player, state.enemy, rng);
    queue = rebuilt.queue;
    rng = rebuilt.rngState;
  }
  state = { ...state, queue, round };
  const advanced = runAutoTurns(state, rng);
  return { battle: advanced.battle, rngState: advanced.rngState, usedSkillId };
}

/** Ringkasan peluang kritis untuk ditampilkan di UI. */
export function critChancePercent(luck: number): number {
  return Math.round(Math.min(0.5, CRIT_CHANCE_BASE + luck * CRIT_CHANCE_PER_LUCK) * 100);
}
