import { describe, expect, it } from 'vitest';
import { getEnemy, getMission } from '../data';
import { enemySpriteKey, monsterSpriteSprite } from '../art/assets';
import type { CharacterInput, GameState } from '../types/game';
import { doMission, isLethalMission, missionLockReason } from './actions';
import { createNewGame } from './reducer';

const INPUT: CharacterInput = {
  name: 'Arka',
  gender: 'male',
  appearance: { hairColor: '#2b1846', skinColor: '#e8c39e', eyeColor: '#4a2b74', hairStyle: 'short' },
  nature: 'brave',
  origin: 'commoner',
  attribute: 'fire',
};

const PAIRS: [enemyId: string, missionId: string, sprite: 'slime' | 'wolf' | 'golem' | 'wraith' | 'bandit', location: string][] = [
  ['lendir-rawa', 'lendir-rawa-hutan', 'slime', 'hage'],
  ['serigala-abu', 'serigala-abu-hutan', 'wolf', 'hutan-penyihir'],
  ['golem-batu', 'golem-batu-reruntuhan', 'golem', 'reruntuhan-kuno'],
  ['arwah-kabut', 'arwah-kabut-reruntuhan', 'wraith', 'reruntuhan-kuno'],
  ['bandit-jalanan', 'bandit-jalanan-pelabuhan', 'bandit', 'pelabuhan-raque'],
];

function ready(locationId: string): GameState {
  const base = createNewGame(INPUT, 17, '2026-01-01T00:00:00.000Z');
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
    actions: { ...base.actions, ap: 12, clovers: 10 },
    world: { ...base.world, locationId },
  };
}

describe('Tahap 14 — 5 monster liar sebagai musuh nyata', () => {
  it('setiap monster punya musuh, misi mematikan, dan sprite 3 animasi', () => {
    for (const [enemyId, missionId, sprite, location] of PAIRS) {
      const enemy = getEnemy(enemyId);
      expect(enemy, enemyId).toBeTruthy();
      expect(enemy!.attributes.length).toBeGreaterThan(0);
      expect(enemySpriteKey(enemyId, enemy!.name)).toEqual({ kind: 'monster', key: sprite });
      for (const anim of ['idle', 'attack', 'hurt'] as const) {
        expect(monsterSpriteSprite(sprite, anim)?.key, `${sprite}-${anim}`).toBe(`monsters/${sprite}/${anim}.png`);
      }
      const mission = getMission(missionId);
      expect(mission, missionId).toBeTruthy();
      expect(mission!.lethal).toBe(true);
      expect(mission!.enemyId).toBe(enemyId);
      expect(mission!.lokasi).toContain(location);
      expect(isLethalMission(missionId)).toBe(true);
    }
  });

  it('misi monster memulai pertarungan melawan monster yang sesuai', () => {
    for (const [enemyId, missionId, , location] of PAIRS) {
      const state = ready(location);
      expect(missionLockReason(state, missionId), missionId).toBeNull();
      const next = doMission(state, missionId);
      expect(next.phase, missionId).toBe('battle');
      expect(next.battle?.enemyDefId, missionId).toBe(enemyId);
      expect(next.battle?.context, missionId).toBe('lethal-encounter');
      expect(next.battle?.enemy.name, missionId).toBe(getEnemy(enemyId)!.name);
    }
  });
});
