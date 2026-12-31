import { describe, expect, it } from 'vitest';
import { ATTRIBUTES, SPECIAL_GRIMOIRES, getSpecialGrimoire } from '../data';
import { applyGrimoireCombatBonus, GRIMOIRE_JENIS_INFO, GRIMOIRE_JENIS_ORDER, grimoireExpMult } from './grimoire';
import { validateCharacterInput } from './progression';
import { createNewGame, gameReducer } from './reducer';
import { SAVE_VERSION, parseSave, serializeState } from './save';
import {
  performSpecialRitual,
  specialGrimoireOf,
  specialGrimoiresFor,
  specialRitualChecks,
  specialRitualLockReason,
} from './specialGrimoires';
import type { CharacterInput, GameState } from '../types/game';

const INPUT: CharacterInput = {
  name: 'Arka',
  gender: 'male',
  appearance: { hairColor: '#2b1846', skinColor: '#e8c39e', eyeColor: '#4a2b74', hairStyle: 'short' },
  nature: 'brave',
  origin: 'commoner',
  attribute: 'fire',
};

function ready(overrides: Partial<GameState> = {}, attribute: CharacterInput['attribute'] = 'fire'): GameState {
  const input = { ...INPUT, attribute };
  const base = createNewGame(input, 13, '2026-01-01T00:00:00.000Z');
  return {
    ...base,
    phase: 'dashboard',
    flags: { ...base.flags, grimoireOpened: true },
    character: {
      ...base.character,
      attribute,
      age: 20,
      level: 30,
      rank: 'Knight Senior',
      stats: { ...base.character.stats, magicPower: 70, intelligence: 40, defense: 45, luck: 35, yul: 3000 },
    },
    actions: { ...base.actions, year: 3, ap: 12 },
    ...overrides,
  };
}

describe('Tahap 39 — Grimoire khusus playable lewat ritual (v33)', () => {
  it('katalog grimoire khusus lengkap, bukan atribut awal, dan tidak diundi', () => {
    expect(SPECIAL_GRIMOIRES.length).toBeGreaterThanOrEqual(14);
    expect(new Set(SPECIAL_GRIMOIRES.map((g) => g.id)).size).toBe(SPECIAL_GRIMOIRES.length);
    for (const g of SPECIAL_GRIMOIRES) {
      expect(['iblis', 'sejati', 'anti-sihir']).toContain(g.jenis);
      expect(GRIMOIRE_JENIS_INFO[g.jenis].bobot).toBe(0);
      expect(GRIMOIRE_JENIS_ORDER).not.toContain(g.jenis);
      expect(g.syarat.minLevel).toBeGreaterThan(0);
      expect(g.syarat.apCost).toBeGreaterThan(0);
      expect(g.syarat.costYul).toBeGreaterThan(0);
      if (g.id === 'anti-magic') expect(g.attribute).toBeUndefined();
      else expect(g.attribute).toBeDefined();
      expect(ATTRIBUTES.some((a) => a.id === g.id)).toBe(false);
    }
    expect(validateCharacterInput({ ...INPUT, attribute: 'anti-magic' })).not.toBeNull();
    expect(ATTRIBUTES.some((a) => a.id === 'anti-magic')).toBe(false);
    expect(getSpecialGrimoire('demon-fire')?.name).toBe('Api Iblis');
    expect(getSpecialGrimoire('tidak-ada')).toBeUndefined();
  });

  it('ritual atribut api: Api Iblis lalu naik ke Api Sejati, memotong Yul & AP serta mencatat jurnal', () => {
    const state = ready();
    expect(specialRitualLockReason(state, getSpecialGrimoire('demon-fire')!)).toBeNull();
    const demon = performSpecialRitual(state, 'demon-fire');
    expect(demon.grimoire.specialId).toBe('demon-fire');
    expect(demon.grimoire.jenis).toBe('iblis');
    expect(demon.grimoire.name).toBe('Grimoire Iblis Merah');
    expect(demon.actions.ap).toBe(10);
    expect(demon.character.stats.yul).toBe(2200);
    expect(specialGrimoireOf(demon)?.id).toBe('demon-fire');
    expect(demon.journal[demon.journal.length - 1]!.judul).toBe('Grimoire Khusus: Api Iblis');
    expect(demon.journal[demon.journal.length - 1]!.yang).toBe('Pencapaian');

    // Menjalani ritual yang sama lagi ditolak (state tidak berubah).
    expect(performSpecialRitual(demon, 'demon-fire')).toBe(demon);

    const trueMagic = performSpecialRitual(demon, 'true-fire');
    expect(trueMagic.grimoire.specialId).toBe('true-fire');
    expect(trueMagic.grimoire.jenis).toBe('sejati');
    expect(trueMagic.grimoire.name).toBe('Grimoire Api Sejati');
    expect(trueMagic.actions.ap).toBe(8);
    expect(trueMagic.character.stats.yul).toBe(700);
    expect(trueMagic.grimoire.specialId).not.toBe(demon.grimoire.specialId);
  });

  it('syarat ritual diperiksa: atribut salah, level, pangkat, stat, Yul, AP, fase, dan grimoire belum dibuka', () => {
    const def = getSpecialGrimoire('demon-fire')!;
    const wrongAttr = ready({}, 'water');
    expect(specialRitualLockReason(wrongAttr, def)).toContain('Atribut sihir Api');
    expect(performSpecialRitual(wrongAttr, 'demon-fire')).toBe(wrongAttr);

    const lowLevel = ready({ character: { ...ready().character, level: 5 } });
    expect(specialRitualLockReason(lowLevel, def)).toBe('Level 15+.');
    expect(performSpecialRitual(lowLevel, 'demon-fire')).toBe(lowLevel);

    const lowRank = ready({ character: { ...ready().character, rank: 'Junior Kelas 5' } });
    expect(specialRitualLockReason(lowRank, def)).toContain('Pangkat');

    const lowStat = ready({ character: { ...ready().character, stats: { ...ready().character.stats, magicPower: 20 } } });
    expect(specialRitualLockReason(lowStat, def)).toBe('Magic Power 35+.');
    expect(performSpecialRitual(lowStat, 'demon-fire')).toBe(lowStat);

    const poor = ready({ character: { ...ready().character, stats: { ...ready().character.stats, yul: 10 } } });
    expect(specialRitualLockReason(poor, def)).toBe('Biaya 800 Yul.');

    const noAp = ready({ actions: { ...ready().actions, ap: 0 } });
    expect(specialRitualLockReason(noAp, def)).toBe('AP 2.');

    const wrongPhase = ready({ phase: 'story' });
    expect(specialRitualLockReason(wrongPhase, def)).toContain('dasbor');

    const closed = ready({ flags: {} });
    expect(specialRitualLockReason(closed, def)).toContain('Buka grimoire');
    expect(specialRitualChecks(ready(), def).every((c) => c.met)).toBe(true);
  });

  it('Anti-Sihir bisa diperoleh atribut apa pun dan bonus tempur grimoire khusus aktif', () => {
    const state = ready({}, 'wind');
    const ids = specialGrimoiresFor(state).map((g) => g.id);
    expect(ids).toEqual(['anti-magic', 'true-wind']); // wind punya True Magic, belum punya bentuk iblis di katalog
    const next = performSpecialRitual(state, 'anti-magic');
    expect(next.grimoire.specialId).toBe('anti-magic');
    expect(next.grimoire.jenis).toBe('anti-sihir');
    expect(next.grimoire.name).toBe('Grimoire Semanggi Lima Daun');
    expect(next.actions.ap).toBe(9);
    expect(next.character.stats.yul).toBe(1000);

    const base = { magicPower: 100, maxMana: 50, mana: 50, defense: 10, luck: 10 };
    expect(applyGrimoireCombatBonus(base, 'iblis')).toMatchObject({ magicPower: 125, maxMana: 65, defense: 10, luck: 10 });
    expect(applyGrimoireCombatBonus(base, 'sejati')).toMatchObject({ magicPower: 120, maxMana: 60 });
    expect(applyGrimoireCombatBonus(base, 'anti-sihir')).toMatchObject({ magicPower: 100, defense: 16, luck: 18 });
    expect(grimoireExpMult('sejati')).toBe(1.1);
    expect(grimoireExpMult('iblis')).toBe(1);
    expect(grimoireExpMult('anti-sihir')).toBe(1);
  });

  it('reducer SPECIAL_GRIMOIRE_RITUAL meneruskan aksi dan menolak id tak dikenal', () => {
    const state = ready();
    const next = gameReducer(state, { type: 'SPECIAL_GRIMOIRE_RITUAL', specialId: 'demon-fire' });
    expect(next.grimoire.specialId).toBe('demon-fire');
    expect(next.actions.ap).toBe(10);
    expect(gameReducer(state, { type: 'SPECIAL_GRIMOIRE_RITUAL', specialId: 'tidak-ada' })).toBe(state);
  });

  it('save v33: specialId tervalidasi, round-trip, dan migrasi v32 → v33', () => {
    expect(SAVE_VERSION).toBe(34);
    const next = performSpecialRitual(ready(), 'demon-fire');
    const parsed = parseSave(serializeState(next));
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.state.grimoire.specialId).toBe('demon-fire');
      expect(parsed.state.grimoire.jenis).toBe('iblis');
    }

    const badId = { ...next, grimoire: { ...next.grimoire, specialId: 'palsu' } };
    expect(parseSave(serializeState(badId as unknown as GameState)).ok).toBe(false);
    const mismatch = { ...next, grimoire: { ...next.grimoire, specialId: 'true-fire' } };
    expect(parseSave(serializeState(mismatch as unknown as GameState)).ok).toBe(false);
    const badJenis = { ...next, grimoire: { ...next.grimoire, jenis: 'apa' } };
    expect(parseSave(serializeState(badJenis as unknown as GameState)).ok).toBe(false);

    const base = ready();
    const v32 = { ...base, version: 32, grimoire: { ...base.grimoire, jenis: 'kuno' as const } };
    const migrated = parseSave({ version: 32, savedAt: 'x', state: v32 });
    expect(migrated.ok).toBe(true);
    if (migrated.ok) {
      expect(migrated.migratedFrom).toBe(32);
      expect(migrated.state.version).toBe(SAVE_VERSION);
      expect(migrated.state.grimoire.specialId).toBeUndefined();
      expect(migrated.state.grimoire.jenis).toBe('kuno');
      const v33Entry = migrated.state.journal[migrated.state.journal.length - 2]!;
      expect(v33Entry.judul).toBe('Grimoire Khusus Tersedia');
      expect(v33Entry.yang).toBe('Pencapaian');
      expect(migrated.state.journal[migrated.state.journal.length - 1]!.judul).toBe('Usaha & Pasar Lanjutan Tersedia');
    }
  });
});
