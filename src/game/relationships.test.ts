import { describe, expect, it } from 'vitest';
import { CHEMISTRY, SQUADS, getSquad } from '../data';
import { startBattle } from './combat';
import { createNewGame, gameReducer } from './reducer';
import {
  BOND_MAX_SESSIONS,
  activeChemistry,
  bondBonus,
  bondLockReason,
  bondOf,
  bondTier,
  describeRelationshipBonus,
  displayNameFor,
  emptySquadBonds,
  getSquadMember,
  relationshipBonus,
  relationshipProgress,
  squadMembers,
  totalBattleBonus,
  trainWithMember,
} from './relationships';
import { partyBonus, setCompanion } from './party';
import { SAVE_VERSION, parseSave, serializeState } from './save';
import type { CharacterInput, GameState } from '../types/game';

const INPUT: CharacterInput = {
  name: 'Arka',
  gender: 'male',
  appearance: { hairColor: '#2b1846', skinColor: '#e8c39e', eyeColor: '#4a2b74', hairStyle: 'short' },
  nature: 'brave',
  origin: 'commoner',
  attribute: 'fire',
};

function dash(seed = 5): GameState {
  const base = createNewGame(INPUT, seed, '2026-01-01T00:00:00.000Z');
  return {
    ...base,
    phase: 'dashboard',
    character: { ...base.character, age: 16, level: 10 },
    actions: { ...base.actions, year: 3, ap: 4 },
  };
}

function withSquad(state: GameState, squad: 'black-bulls' | 'golden-dawn' = 'black-bulls'): GameState {
  return { ...state, character: { ...state.character, squad } };
}

function met(state: GameState, id: string, trust = 30, affinity = 30): GameState {
  return {
    ...state,
    canonRelations: { ...state.canonRelations, [id]: { affinity, trust, met: true, alive: true } },
  };
}

describe('Tahap 37 — Relationships penuh (v31)', () => {
  it('katalog chemistry & anggota pasukan valid', () => {
    expect(CHEMISTRY.length).toBeGreaterThanOrEqual(10);
    expect(new Set(CHEMISTRY.map((c) => c.id)).size).toBe(CHEMISTRY.length);
    const memberIds = new Set(SQUADS.flatMap((s) => (s.anggota ?? []).map((m) => m.id)));
    for (const chem of CHEMISTRY) {
      expect(chem.a).not.toBe(chem.b);
      expect(describeRelationshipBonus(chem.bonus).length).toBeGreaterThan(0);
      expect(memberIds.has(chem.a) || displayNameFor(dash(), chem.a) !== chem.a).toBe(true);
      expect(memberIds.has(chem.b) || displayNameFor(dash(), chem.b) !== chem.b).toBe(true);
    }
    for (const squad of SQUADS) {
      const ids = (squad.anggota ?? []).map((m) => m.id);
      expect(ids.length).toBeGreaterThan(0);
      expect(new Set(ids).size).toBe(ids.length);
    }
    expect(getSquad('black-bulls')?.anggota?.map((m) => m.id)).toContain('asta');
  });

  it('chemistry aktif hanya setelah salah satu karakternya dikenal', () => {
    const base = dash();
    expect(activeChemistry(base)).toEqual([]);
    expect(relationshipBonus(base)).toEqual({});
    const known = met(base, 'asta');
    const active = activeChemistry(known);
    expect(active.map((c) => c.id)).toContain('asta-yuno');
    expect(relationshipBonus(known).magicPower).toBeGreaterThan(0);
    expect(relationshipProgress(known).chemistry).toBe(active.length);
    expect(relationshipProgress(known).chemistryTotal).toBe(CHEMISTRY.length);
  });

  it('Squad Members mengikuti pasukan pemain', () => {
    const base = dash();
    expect(squadMembers(base)).toEqual([]);
    expect(bondLockReason(base, 'asta')).toContain('pasukan');
    const bulls = withSquad(base);
    expect(squadMembers(bulls).length).toBeGreaterThanOrEqual(4);
    expect(getSquadMember(bulls, 'asta')?.nama).toBe('Asta');
    expect(getSquadMember(bulls, 'yuno')).toBeUndefined();
    const dawn = withSquad(base, 'golden-dawn');
    expect(getSquadMember(dawn, 'yuno')?.nama).toBe('Yuno');
  });

  it('latihan bersama memakai 1 AP, sekali per tahun, maksimal 5 sesi, dan tercatat di jurnal', () => {
    let state = withSquad(dash());
    expect(bondLockReason(state, 'asta')).toBeNull();
    expect(bondTier(0).label).toBe('Belum Kenal');
    expect(bondBonus(0)).toEqual({});

    const trained = trainWithMember(state, 'asta');
    expect(trained.actions.ap).toBe(3);
    expect(bondOf(trained, 'asta')).toEqual({ sesi: 1, lastYear: 3 });
    expect(bondTier(1).label).toBe('Rekan Latihan');
    expect(bondBonus(1).maxHp).toBe(5);
    expect(trained.journal[trained.journal.length - 1]!.yang).toBe('Relasi');
    expect(trained.journal[trained.journal.length - 1]!.judul).toContain('Asta');

    // Sekali per tahun.
    expect(bondLockReason(trained, 'asta')).toContain('tahun ini');
    expect(trainWithMember(trained, 'asta')).toBe(trained);

    // Tahun berikutnya bisa lagi sampai batas maksimal.
    state = { ...trained, actions: { ...trained.actions, year: 4, ap: 12 } };
    let s = state;
    for (let i = 0; i < 10; i += 1) {
      s = { ...s, actions: { ...s.actions, year: s.actions.year + 1 } };
      if (s.squadBonds.asta!.sesi < BOND_MAX_SESSIONS) s = trainWithMember(s, 'asta');
    }
    expect(bondOf(s, 'asta').sesi).toBe(BOND_MAX_SESSIONS);
    expect(bondLockReason(s, 'asta')).toContain('rekan terdekat');
    expect(bondTier(BOND_MAX_SESSIONS).label).toBe('Satu Jiwa');
    expect(relationshipProgress(s).bondSessions).toBe(BOND_MAX_SESSIONS);

    // AP habis tidak bisa latihan.
    const noAp = { ...withSquad(dash(7)), actions: { ...dash(7).actions, ap: 0 } };
    expect(bondLockReason(noAp, 'asta')).toContain('AP');
    expect(trainWithMember(noAp, 'asta')).toBe(noAp);
    // Anggota di luar pasukan ditolak.
    expect(trainWithMember(withSquad(dash()), 'yuno')).toEqual(withSquad(dash()));
  });

  it('reducer GUIDE: TRAIN_SQUAD_MEMBER meneruskan aksi', () => {
    const state = withSquad(dash());
    const next = gameReducer(state, { type: 'TRAIN_SQUAD_MEMBER', memberId: 'asta' });
    expect(next.actions.ap).toBe(3);
    expect(next.squadBonds.asta?.sesi).toBe(1);
  });

  it('bonus relasi digabung dengan bonus party dan masuk ke pertarungan', () => {
    let state = withSquad(dash());
    state = met(state, 'asta', 40, 40);
    state = trainWithMember(state, 'asta');
    state = setCompanion(state, 'asta');
    const rel = relationshipBonus(state);
    expect(rel.maxHp).toBeGreaterThanOrEqual(5);
    expect(rel.defense).toBeGreaterThanOrEqual(1);
    const total = totalBattleBonus(state);
    const party = partyBonus(state);
    expect(total.maxHp).toBe((party.maxHp ?? 0) + (rel.maxHp ?? 0));
    const plain = startBattle(state.character, 'kael', 42, 'exam-duel').battle;
    const boosted = startBattle(state.character, 'kael', 42, 'exam-duel', undefined, undefined, total).battle;
    expect(boosted.player.maxHp).toBe(plain.player.maxHp + (total.maxHp ?? 0));
    expect(boosted.player.defense).toBeGreaterThanOrEqual(plain.player.defense + (total.defense ?? 0));
  });

  it('save v31: squadBonds tervalidasi, bertahan round-trip, dan migrasi v30 → v31', () => {
    expect(SAVE_VERSION).toBe(34);
    let state = withSquad(dash());
    state = trainWithMember(state, 'asta');
    const res = parseSave(serializeState(state));
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.state.squadBonds.asta).toEqual({ sesi: 1, lastYear: 3 });

    const bad = { ...state, squadBonds: { asta: { sesi: -1 } } };
    expect(parseSave(serializeState(bad as unknown as GameState)).ok).toBe(false);
    const badYear = { ...state, squadBonds: { asta: { sesi: 1, lastYear: 'x' } } };
    expect(parseSave(serializeState(badYear as unknown as GameState)).ok).toBe(false);

    const base = dash();
    const { squadBonds: _b, ...rest } = base;
    const v30 = { ...rest, version: 30 };
    const migrated = parseSave({ version: 30, savedAt: 'x', state: v30 });
    expect(migrated.ok).toBe(true);
    if (migrated.ok) {
      expect(migrated.migratedFrom).toBe(30);
      expect(migrated.state.squadBonds).toEqual(emptySquadBonds());
      expect(migrated.state.version).toBe(SAVE_VERSION);
      expect(migrated.state.journal[migrated.state.journal.length - 4]!.yang).toBe('Relasi');
    }
  });
});
