import { findSkillDef, getAttribute, getEnemy } from '../data';
import type {
  BattleAction,
  BattleAssist,
  BattleLogEntry,
  BattleState,
  BattleStatus,
  BattleStatusId,
  Character,
  Combatant,
  EnemyDef,
  GrimoireJenis,
  PartyBonus,
  Side,
  SkillLookup,
} from '../types/game';
import { pickEnemyAttribute } from './character';
import { getEffectiveness, getElementMultiplier, type Effectiveness } from './elements';
import { applyGrimoireCombatBonus } from './grimoire';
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

/** Tahap 13: pengali damange/pertahanan dari status tempur. */
export const ATTACK_UP_MULT = 1.15;
export const DEFENSE_UP_MULT = 1.25;
export const BOUND_DEFENSE_MULT = 0.8;

/** Label status tempur (ikon: icons/status/{id}.png). */
export const STATUS_LABELS: Record<BattleStatusId, string> = {
  beku: 'Beku',
  lumpuh: 'Lumpuh',
  racun: 'Racun',
  terbakar: 'Terbakar',
  terikat: 'Terikat',
  pendarahan: 'Pendarahan',
  'serang-naik': 'Serangan Naik',
  'tahan-naik': 'Tahan Naik',
};

/** Lama giliran bawaan tiap status. */
export const STATUS_DURATION: Record<BattleStatusId, number> = {
  beku: 1,
  lumpuh: 1,
  racun: 3,
  terbakar: 2,
  terikat: 2,
  pendarahan: 2,
  'serang-naik': 2,
  'tahan-naik': 2,
};

/** Porsi Max HP yang terkuras per giliran untuk status damage-over-time. */
export const STATUS_DOT_RATIO: Partial<Record<BattleStatusId, number>> = {
  racun: 0.05,
  terbakar: 0.07,
  pendarahan: 0.04,
};

/** Status yang membuat combatant kehilangan giliran. */
export const STUN_STATUSES: BattleStatusId[] = ['beku', 'lumpuh'];

/** Peta atribut -> status yang bisa diberikan skill/ultimate. */
const STATUS_BY_ATTRIBUTE: Record<string, BattleStatusId> = {
  fire: 'terbakar',
  flame: 'terbakar',
  ash: 'terbakar',
  ice: 'beku',
  snow: 'beku',
  'ice-wedge': 'beku',
  lightning: 'lumpuh',
  storm: 'lumpuh',
  spatial: 'lumpuh',
  gravity: 'lumpuh',
  poison: 'racun',
  'poison-plant': 'racun',
  blood: 'pendarahan',
  slash: 'pendarahan',
  sword: 'pendarahan',
  steel: 'pendarahan',
  bone: 'pendarahan',
  nail: 'pendarahan',
  spike: 'pendarahan',
  thread: 'terikat',
  vine: 'terikat',
  chain: 'terikat',
  briar: 'terikat',
  plant: 'terikat',
};

/** Status yang diberikan serangan berunsur atribut tertentu (null bila tak ada). */
export function statusForAttribute(attribute: string): BattleStatusId | null {
  return STATUS_BY_ATTRIBUTE[attribute] ?? null;
}

export function statusesOf(c: Combatant): BattleStatus[] {
  return c.statuses ?? [];
}

export function hasStatus(c: Combatant, id: BattleStatusId): boolean {
  return statusesOf(c).some((s) => s.id === id);
}

/** Tambah/segarkan status pada combatant (fungsi murni). */
export function addStatus(c: Combatant, id: BattleStatusId, turns: number = STATUS_DURATION[id]): Combatant {
  const current = statusesOf(c);
  const existing = current.find((s) => s.id === id);
  const next = existing
    ? current.map((s) => (s.id === id ? { ...s, turns: Math.max(s.turns, turns) } : s))
    : [...current, { id, turns }];
  return { ...c, statuses: next };
}

export interface StatusTickResult {
  combatant: Combatant;
  /** Kerusakan damage-over-time yang terjadi (id + angka). */
  dot: { id: BattleStatusId; damage: number }[];
  /** Status yang membuat giliran ini terlewat (beku/lumpuh), atau null. */
  stunned: BattleStatusId | null;
}

/**
 * Tick status di awal giliran combatant: damage-over-time dikurangi dari HP, status
 * beku/lumpuh menandai giliran terlewat, lalu sisa giliran semua status berkurang.
 */
export function tickTurnStatuses(c: Combatant): StatusTickResult {
  const statuses = statusesOf(c);
  if (statuses.length === 0) return { combatant: c, dot: [], stunned: null };
  let hp = c.hp;
  const dot: { id: BattleStatusId; damage: number }[] = [];
  for (const s of statuses) {
    const ratio = STATUS_DOT_RATIO[s.id];
    if (ratio) {
      const damage = Math.max(1, Math.round(c.maxHp * ratio));
      const real = Math.min(hp, damage);
      hp -= real;
      dot.push({ id: s.id, damage: real });
    }
  }
  const stunned = statuses.find((s) => STUN_STATUSES.includes(s.id))?.id ?? null;
  const remaining = statuses
    .map((s) => ({ ...s, turns: s.turns - 1 }))
    .filter((s) => s.turns > 0);
  return { combatant: { ...c, hp: Math.max(0, hp), statuses: remaining }, dot, stunned };
}

/**
 * Rumus damage resmi:
 * (Magic Power x power) - (Defense x 0,5), minimal 1;
 * lalu dikali pengali elemen (1,3 unggul / 0,7 lemah), kritikal (x1,5),
 * dan dibagi dua bila target sedang bertahan.
 * Status tempur: Serangan Naik +15% Magic Power; Tahan Naik +25% Defense; Terikat −20% Defense.
 */
export function computeDamage(attacker: Combatant, defender: Combatant, power: number, rngState: number): DamageResult {
  const critChance = Math.min(0.5, CRIT_CHANCE_BASE + attacker.luck * CRIT_CHANCE_PER_LUCK);
  const critRoll = nextFloat(rngState);
  const crit = critRoll.value < critChance;
  const rng = critRoll.state;

  const attackPower = hasStatus(attacker, 'serang-naik') ? attacker.magicPower * ATTACK_UP_MULT : attacker.magicPower;
  let defense = defender.defense;
  if (hasStatus(defender, 'tahan-naik')) defense *= DEFENSE_UP_MULT;
  if (hasStatus(defender, 'terikat')) defense *= BOUND_DEFENSE_MULT;
  const base = Math.max(1, attackPower * power - defense * DEFENSE_FACTOR);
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

export function makePlayerCombatant(
  character: Character,
  grimoireJenis?: GrimoireJenis,
  partyBonus?: PartyBonus,
): Combatant {
  const attr = getAttribute(character.attribute);
  const level = character.level;
  const skills = attr.skills.filter((s) => s.unlockLevel <= level);
  const p = partyBonus ?? {};
  const bonus = applyGrimoireCombatBonus(
    {
      magicPower: character.stats.magicPower,
      maxMana: character.stats.maxMana,
      mana: character.stats.maxMana,
      defense: character.stats.defense,
      luck: character.stats.luck,
    },
    grimoireJenis,
  );
  const maxHp = character.stats.maxHp + (p.maxHp ?? 0);
  const maxMana = bonus.maxMana + (p.maxMana ?? 0);
  return {
    id: 'player',
    name: character.name,
    side: 'player',
    attribute: character.attribute,
    level,
    hp: maxHp,
    maxHp,
    mana: Math.min(maxMana, bonus.mana + (p.maxMana ?? 0)),
    maxMana,
    magicPower: Math.max(0, bonus.magicPower + (p.magicPower ?? 0)),
    strength: character.stats.strength,
    defense: Math.max(0, bonus.defense + (p.defense ?? 0)),
    speed: Math.max(1, character.stats.speed + (p.speed ?? 0)),
    luck: Math.max(0, bonus.luck + (p.luck ?? 0)),
    skillIds: skills.map((s) => s.id),
    ultimateId: attr.ultimate.unlockLevel <= level ? attr.ultimate.id : null,
    ultimateUsed: false,
    defending: false,
    statuses: [],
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
    statuses: [],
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
  let nextAttacker: Combatant = {
    ...attacker,
    mana: Math.max(0, attacker.mana - move.manaCost),
    ultimateUsed: attacker.ultimateUsed || move.isUltimate,
  };
  let nextDefender: Combatant = { ...defender, hp: defenderHp };
  // Tahap 13: skill & ultimate memberi status sesuai atribut penyerang; ultimate menaikkan serangan sendiri.
  let statusNote = '';
  if ((move.id !== 'basic' || move.isUltimate) && defenderHp > 0) {
    const st = statusForAttribute(attacker.attribute);
    if (st && !hasStatus(nextDefender, st)) {
      nextDefender = addStatus(nextDefender, st);
      statusNote = ` ${defender.name} terkena ${STATUS_LABELS[st]} (${STATUS_DURATION[st]} giliran).`;
    }
  }
  if (move.isUltimate) nextAttacker = addStatus(nextAttacker, 'serang-naik');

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
    text: `${text}${statusNote}`,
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
    // Tahap 13: tick status (damage-over-time / beku / lumpuh) sebelum musuh bertindak.
    const tick = tickTurnStatuses(current.enemy);
    current = { ...current, enemy: tick.combatant };
    for (const d of tick.dot) {
      current = pushLog(current, {
        round: current.round,
        actor: 'enemy',
        kind: 'info',
        text: `${current.enemy.name} terkena ${STATUS_LABELS[d.id]} (−${d.damage} HP).`,
        damage: d.damage,
        target: 'enemy',
      });
    }
    if (current.enemy.hp <= 0) {
      current = { ...current, enemy: { ...current.enemy, hp: 0 }, status: 'won' };
      const by = tick.dot.length > 0 ? STATUS_LABELS[tick.dot[0]!.id] : 'efek status';
      current = pushLog(current, {
        round: current.round,
        actor: 'enemy',
        kind: 'end',
        text: `${current.enemy.name} tumbang oleh ${by}. ${current.player.name} memenangkan pertarungan!`,
      });
      return { battle: current, rngState: rng };
    }
    if (tick.stunned) {
      current = pushLog(current, {
        round: current.round,
        actor: 'enemy',
        kind: 'info',
        text: `${current.enemy.name} tidak bisa bertindak (${STATUS_LABELS[tick.stunned]}).`,
      });
    } else {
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
  grimoireJenis?: GrimoireJenis,
  partyBonus?: PartyBonus,
  assists?: BattleAssist[],
): StartBattleResult {
  const def = getEnemy(enemyDefId);
  if (!def) throw new Error(`Musuh tidak dikenal: ${enemyDefId}`);
  const player = makePlayerCombatant(character, grimoireJenis, partyBonus);
  const battleAssists = (assists ?? []).map((a) => ({ ...a, used: false }));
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
    ...(battleAssists.length > 0 ? { assists: battleAssists } : {}),
  };
  battle = pushLog(battle, {
    round: 1,
    kind: 'info',
    text: `${context === 'lethal-encounter' ? 'Pertarungan mematikan dimulai!' : 'Duel dimulai!'} ${player.name} (${getAttribute(player.attribute).name}) melawan ${enemy.name} (${getAttribute(enemy.attribute).name}).`,
  });
  if (battleAssists.length > 0) {
    battle = pushLog(battle, {
      round: 1,
      kind: 'info',
      text: `Bantuan siap: ${battleAssists.map((a) => a.name).join(', ')} (sekali pakai per pertarungan).`,
    });
  }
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
  const began = beginTurn(battle.player);
  // Tahap 13: tick status pemain di awal giliran (DoT & beku/lumpuh).
  const tick = tickTurnStatuses(began);
  const playerAtStart = tick.combatant;
  let state: BattleState = { ...battle, player: playerAtStart };
  let usedSkillId: string | null = null;
  for (const d of tick.dot) {
    state = pushLog(state, {
      round: state.round,
      actor: 'player',
      kind: 'info',
      text: `${playerAtStart.name} terkena ${STATUS_LABELS[d.id]} (−${d.damage} HP).`,
      damage: d.damage,
      target: 'player',
    });
  }
  if (state.player.hp <= 0) {
    state = { ...state, player: { ...state.player, hp: 0 }, status: 'lost' };
    const fight = state.context === 'lethal-encounter' ? 'pertarungan' : 'duel';
    const by = tick.dot.length > 0 ? STATUS_LABELS[tick.dot[0]!.id] : 'efek status';
    state = pushLog(state, {
      round: state.round,
      actor: 'player',
      kind: 'end',
      text: `${playerAtStart.name} tumbang oleh ${by}. ${state.enemy.name} memenangkan ${fight}.`,
    });
    return { battle: state, rngState: rng, usedSkillId: null };
  }
  if (tick.stunned) {
    state = pushLog(state, {
      round: state.round,
      actor: 'player',
      kind: 'info',
      text: `${playerAtStart.name} tidak bisa bertindak (${STATUS_LABELS[tick.stunned]}).`,
    });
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
    return { battle: advanced.battle, rngState: advanced.rngState, usedSkillId: null };
  }

  if (action.type === 'assist') {
    const assists = state.assists ?? [];
    const assist = assists.find((a) => a.id === action.id && !a.used);
    if (!assist) return { battle, rngState, usedSkillId: null };
    state = { ...state, assists: assists.map((a) => (a.id === assist.id ? { ...a, used: true } : a)) };
    const who = assist.source === 'spirit' ? 'Roh' : 'Rekan';
    if (assist.kind === 'strike') {
      const dmg = computeDamage(playerAtStart, state.enemy, assist.power, rng);
      rng = dmg.rngState;
      const hp = Math.max(0, state.enemy.hp - dmg.damage);
      state = { ...state, enemy: { ...state.enemy, hp } };
      state = pushLog(state, {
        round: state.round,
        actor: 'player',
        kind: 'skill',
        text: `${who} memakai ${assist.name}! ${state.enemy.name} menerima ${dmg.damage} damage.${dmg.crit ? ' Serangan kritis!' : ''}`,
        damage: dmg.damage,
        crit: dmg.crit,
        effectiveness: dmg.effectiveness,
        target: 'enemy',
      });
    } else if (assist.kind === 'heal') {
      const heal = Math.max(1, Math.round(state.player.maxHp * assist.power));
      const before = state.player.hp;
      const hp = Math.min(state.player.maxHp, before + heal);
      state = { ...state, player: { ...state.player, hp } };
      state = pushLog(state, {
        round: state.round,
        actor: 'player',
        kind: 'skill',
        text: `${who} memakai ${assist.name}! ${state.player.name} pulih ${hp - before} HP.`,
      });
    } else if (assist.kind === 'buff') {
      const manaGain = Math.max(0, Math.round(state.player.maxMana * assist.power));
      const mana = Math.min(state.player.maxMana, state.player.mana + manaGain);
      state = { ...state, player: addStatus({ ...state.player, mana }, 'serang-naik') };
      state = pushLog(state, {
        round: state.round,
        actor: 'player',
        kind: 'skill',
        text: `${who} memakai ${assist.name}! Serangan Naik (+15% Magic Power) aktif dan mana pulih ${manaGain}.`,
      });
    } else {
      const heal = Math.max(0, Math.round(state.player.maxHp * assist.power));
      const hp = Math.min(state.player.maxHp, state.player.hp + heal);
      state = { ...state, player: addStatus({ ...state.player, hp, defending: true }, 'tahan-naik') };
      state = pushLog(state, {
        round: state.round,
        actor: 'player',
        kind: 'skill',
        text: `${who} memakai ${assist.name}! Tahan Naik (+25% Defense) aktif, bertahan, dan ${state.player.name} pulih ${Math.max(0, hp - playerAtStart.hp)} HP.`,
      });
    }
  } else if (action.type === 'flee') {
    if (hasStatus(playerAtStart, 'terikat')) {
      state = pushLog(state, {
        round: state.round,
        actor: 'player',
        kind: 'info',
        text: `${playerAtStart.name} terikat! Tidak bisa kabur sampai ikatan lepas.`,
      });
      return { battle: state, rngState: rng, usedSkillId: null };
    }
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
    const guarded = addStatus({ ...playerAtStart, defending: true }, 'tahan-naik');
    state = { ...state, player: guarded };
    state = pushLog(state, {
      round: state.round,
      actor: 'player',
      kind: 'defend',
      text: `${playerAtStart.name} bersiap bertahan. Damage masuk berikutnya berkurang setengah sampai giliran berikutnya, dan Tahan Naik (+25% Defense) aktif 2 giliran.`,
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
  } else if (action.type !== 'assist') {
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
