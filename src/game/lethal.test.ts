import { describe, expect, it } from 'vitest';
import type { BattleState, CharacterInput, GameState } from '../types/game';
import { applyMissionCompletion, doMission, isLethalMission, missionLockReason } from './actions';
import { emptyLegacy, retireLife } from './legacy';
import { finishLethalEncounter, normalizeDeathRisk } from './lethal';
import { createNewGame, gameReducer } from './reducer';
import { parseSave, serializeState } from './save';

const INPUT: CharacterInput = {
  name: 'Arka',
  gender: 'male',
  appearance: { hairColor: '#2b1846', skinColor: '#e8c39e', eyeColor: '#4a2b74', hairStyle: 'short' },
  nature: 'brave',
  origin: 'commoner',
  attribute: 'fire',
};

function baseState(seed = 11): GameState {
  return createNewGame(INPUT, seed, '2026-01-01T00:00:00.000Z');
}

/** State siap misi mematikan: Knight Elit di Benteng Diamond, 3 AP, punya pasukan. */
function readyForLethal(): GameState {
  const base = baseState();
  return {
    ...base,
    phase: 'dashboard',
    character: {
      ...base.character,
      age: 20,
      level: 18,
      squad: 'black-bulls',
      rank: 'Knight Elit',
      stats: { ...base.character.stats, hp: 240, maxHp: 240, magicPower: 70, reputation: 160, yul: 500 },
    },
    actions: { ...base.actions, ap: 3, clovers: 10 },
    world: { ...base.world, locationId: 'benteng-diamond' },
  };
}

function startLethal(state: GameState): { state: GameState; battle: BattleState } {
  const next = doMission(state, 'serangan-iblis');
  expect(next.phase).toBe('battle');
  expect(next.battle).not.toBeNull();
  return { state: next, battle: next.battle! };
}

describe('encounter mematikan (Tahap 8)', () => {
  it('serangan-iblis ditandai mematikan dan memulai pertarungan, bukan selesai instan', () => {
    const ready = readyForLethal();
    expect(isLethalMission('serangan-iblis')).toBe(true);
    expect(isLethalMission('patroli-perbatasan')).toBe(false);
    expect(missionLockReason(ready, 'serangan-iblis')).toBeNull();

    const { state, battle } = startLethal(ready);
    expect(battle.context).toBe('lethal-encounter');
    expect(battle.missionId).toBe('serangan-iblis');
    expect(battle.enemyDefId).toBe('iblis-reruntuhan');
    expect(battle.enemy.name).toBe('Iblis Reruntuhan');
    expect(state.actions.ap).toBe(0);
    expect(state.actions.missionsDone).toBe(0);
    expect(state.journal[state.journal.length - 1]?.judul).toContain('Misi Mematikan');
    // Misi biasa tetap selesai instan.
    const normal = doMission({ ...ready, world: { ...ready.world, locationId: 'markas-black-bulls' } }, 'patroli-perbatasan');
    expect(normal.phase).toBe('dashboard');
    expect(normal.actions.missionsDone).toBe(1);
  });

  it('menang menyelesaikan misi dan mengembalikan ke dasbor tanpa kematian', () => {
    const { state, battle } = startLethal(readyForLethal());
    const wonBattle: BattleState = { ...battle, status: 'won', enemy: { ...battle.enemy, hp: 0 } };
    const resolved = finishLethalEncounter(state, wonBattle, 'legacy');
    expect(resolved.phase).toBe('dashboard');
    expect(resolved.battle).toBeNull();
    expect(resolved.epilogue).toBeNull();
    expect(resolved.actions.missionsDone).toBe(1);
    expect(resolved.actions.clovers).toBe(59); // 10 + 14 Clover + 35 bonus pertama
    expect(resolved.actions.clearedMissions).toContain('serangan-iblis');
    expect(resolved.character.rank).toBe('Knight Elit');
    expect(resolved.journal[resolved.journal.length - 1]?.judul).toContain('Kemenangan');
  });

  it('kalah dengan risiko legacy = gugur, epilog menyimpan ringkasan hidup, dan save bertahan', () => {
    const { state, battle } = startLethal(readyForLethal());
    const lostBattle: BattleState = { ...battle, status: 'lost', player: { ...battle.player, hp: 0 } };
    const dead = gameReducer({ ...state, battle: lostBattle }, { type: 'BATTLE_FINISH', deathRisk: 'legacy' });
    expect(dead.phase).toBe('epilogue');
    expect(dead.battle).toBeNull();
    expect(dead.epilogue).not.toBeNull();
    expect(dead.epilogue?.cause).toBe('gugur');
    expect(dead.epilogue?.causeLabel).toContain('Hadapi Sarang Iblis');
    expect(dead.epilogue?.causeLabel).toContain('Iblis Reruntuhan');
    expect(dead.epilogue?.name).toBe('Arka');
    expect(dead.epilogue?.age).toBe(20);
    expect(dead.epilogue?.rank).toBe('Knight Elit');
    expect(dead.epilogue?.titles).toContain('Knight Elit');
    expect(dead.legacy.lives).toBe(1);
    expect(dead.legacy.causeOfDeath).toContain('Gugur dalam misi');
    expect(dead.legacy.ageAtDeath).toBe(20);
    expect(dead.legacy.inheritedYul).toBe(50); // 10% dari 500 Yul
    expect(dead.epilogue?.assets.inheritedYul).toBe(50);
    expect(dead.journal[dead.journal.length - 1]?.yang).toBe('Warisan');
    // Langsung lewat fungsi murni juga memberi hasil sama.
    expect(finishLethalEncounter(state, lostBattle, 'legacy').phase).toBe('epilogue');

    // Save tidak terhapus: epilog & warisan lolos serialisasi + validasi.
    const roundtrip = parseSave(serializeState(dead));
    expect(roundtrip.ok).toBe(true);
    if (roundtrip.ok) {
      expect(roundtrip.state.phase).toBe('epilogue');
      expect(roundtrip.state.epilogue?.cause).toBe('gugur');
      expect(roundtrip.state.legacy.lives).toBe(1);
    }
  });

  it('kalah dengan Mode Aman = pingsan/cedera, bukan mati', () => {
    const { state, battle } = startLethal(readyForLethal());
    const lostBattle: BattleState = { ...battle, status: 'lost', player: { ...battle.player, hp: 0 } };
    const result = finishLethalEncounter(state, lostBattle, 'safe');
    expect(result.phase).toBe('dashboard');
    expect(result.epilogue).toBeNull();
    expect(result.legacy.lives).toBe(0);
    expect(result.character.stats.hp).toBeGreaterThan(0);
    expect(result.actions.wounds).toBe(1);
    const last = result.journal[result.journal.length - 1];
    expect(last?.teks).toContain('Mode Aman');
    expect(result.journal.some((j) => j.judul === 'Pingsan')).toBe(true);
    // Mode Aman tidak mengubah siapa pun menjadi abadi di luar pertarungan: misi berakhir di dasbor.
    expect(result.actions.missionsDone).toBe(0);
  });

  it('mundur dari pertarungan mematikan mengembalikan ke dasbor tanpa hadiah', () => {
    const { state, battle } = startLethal(readyForLethal());
    const fled: BattleState = { ...battle, status: 'fled' };
    const result = finishLethalEncounter(state, fled, 'legacy');
    expect(result.phase).toBe('dashboard');
    expect(result.battle).toBeNull();
    expect(result.epilogue).toBeNull();
    expect(result.actions.missionsDone).toBe(0);
    expect(result.journal[result.journal.length - 1]?.judul).toContain('Mundur');
  });

  it('reducer menolak BATTLE_FINISH saat pertarungan masih berjalan, dan INHERIT_LIFE memulai generasi baru', () => {
    const { state } = startLethal(readyForLethal());
    expect(gameReducer(state, { type: 'BATTLE_FINISH', deathRisk: 'legacy' })).toBe(state);

    const dead = finishLethalEncounter(
      state,
      { ...state.battle!, status: 'lost', player: { ...state.battle!.player, hp: 0 } },
      'legacy',
    );
    const reborn = gameReducer(dead, { type: 'INHERIT_LIFE' });
    expect(reborn.phase).toBe('rebirth');
    expect(reborn.epilogue).toBeNull();
    expect(reborn.legacy.lives).toBe(1);
    // v18: pemain lalu memilih klan & ras, trait diundi, dan lanjut membuat karakter.
    const afterRebirth = gameReducer(reborn, { type: 'REBIRTH_APPLY', clanId: 'verlaine', raceId: 'elf' });
    expect(afterRebirth.phase).toBe('rebirth');
    expect(afterRebirth.legacy.rebirths).toBe(1);
    expect(afterRebirth.legacy.clanId).toBe('verlaine');
    expect(afterRebirth.legacy.raceId).toBe('elf');
    expect(afterRebirth.legacy.traits).toHaveLength(1);
    expect(afterRebirth.journal[afterRebirth.journal.length - 1]?.yang).toBe('Rebirth');
    const heir = gameReducer(afterRebirth, { type: 'REBIRTH_CONFIRM' });
    expect(heir.phase).toBe('create');

    // Penerus membawa porsi Yul warisan (+ bonus pangkat) dan gelar keluarga.
    const withTitles = { ...dead, legacy: { ...dead.legacy, titles: ['Knight Elit'], heirlooms: ['Pedang Latihan'] } };
    const nextLife = createNewGame(INPUT, 12, '2026-02-01T00:00:00.000Z', withTitles.legacy);
    const plain = createNewGame(INPUT, 12, '2026-02-01T00:00:00.000Z', emptyLegacy());
    // Penerus membawa porsi Yul warisan + bonus pangkat Knight Elit (48 Yul).
    expect(nextLife.character.stats.yul).toBe(plain.character.stats.yul + 50 + 48);
    expect(nextLife.legacy.heirlooms).toEqual(['Pedang Latihan']);
    expect(nextLife.epilogue).toBeNull();
  });

  it('usia tua dan pensiun tetap menghasilkan ringkasan epilog lengkap', () => {
    const ready = readyForLethal();
    const old = retireLife(
      { ...ready, character: { ...ready.character, age: 60 }, flags: { ...ready.flags, festivalJuara: true } },
      'usia tua',
    );
    expect(old.phase).toBe('epilogue');
    expect(old.epilogue?.cause).toBe('usia tua');
    expect(old.epilogue?.causeLabel).toContain('Menutup usia');
    expect(old.epilogue?.titles).toContain('Juara Lomba Kendali Mana');
    expect(old.legacy.causeOfDeath).toContain('Menutup usia');
    expect(old.legacy.ageAtDeath).toBe(60);

    const pension = retireLife(ready, 'pensiun');
    expect(pension.epilogue?.cause).toBe('pensiun');
    expect(pension.legacy.causeOfDeath).toContain('pensiun');
  });

  it('normalizeDeathRisk dan applyMissionCompletion bekerja sesuai kontrak', () => {
    expect(normalizeDeathRisk('safe')).toBe('safe');
    expect(normalizeDeathRisk('legacy')).toBe('legacy');
    expect(normalizeDeathRisk(undefined)).toBe('legacy');
    expect(normalizeDeathRisk('nekat')).toBe('legacy');

    const ready = readyForLethal();
    const done = applyMissionCompletion(ready, {
      id: 'uji',
      name: 'Uji',
      description: '',
      icon: 'flag',
      apCost: 1,
      minRank: 0,
      effects: { yul: 10 },
    });
    expect(done.actions.ap).toBe(3); // AP tidak dipotong di sini
    expect(done.actions.missionsDone).toBe(1);
  });
});
