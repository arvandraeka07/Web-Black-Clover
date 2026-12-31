import { describe, expect, it } from 'vitest';
import { PARTY_COMPANIONS, SPIRITS, getPartyCompanion, getSpirit } from '../data';
import { startBattle, performPlayerAction } from './combat';
import {
  companionLockReason,
  companionUnlocked,
  contractSpirit,
  describePartyBonus,
  emptyParty,
  hasSpiritContract,
  partyAssists,
  partyBonus,
  partyProgress,
  setActiveSpirit,
  setCompanion,
  spiritLockReason,
  spiritUnlocked,
} from './party';
import { createNewGame, gameReducer } from './reducer';
import { SAVE_VERSION, parseSave, serializeState } from './save';
import type { BattleAssist, CharacterInput, GameState } from '../types/game';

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
  };
}

function metAsta(state: GameState, trust = 30, affinity = 30): GameState {
  return {
    ...state,
    canonRelations: {
      ...state.canonRelations,
      asta: { affinity, trust, met: true, alive: true },
    },
  };
}

describe('Tahap 36 — Party & Roh Iblis (v30)', () => {
  it('katalog rekan & roh valid: id unik, bonus & bantuan lengkap', () => {
    expect(PARTY_COMPANIONS.length).toBeGreaterThanOrEqual(10);
    expect(SPIRITS.length).toBeGreaterThanOrEqual(6);
    expect(new Set(PARTY_COMPANIONS.map((c) => c.id)).size).toBe(PARTY_COMPANIONS.length);
    expect(new Set(SPIRITS.map((s) => s.id)).size).toBe(SPIRITS.length);
    for (const c of PARTY_COMPANIONS) {
      expect(getPartyCompanion(c.id)?.name).toBe(c.name);
      expect(describePartyBonus(c.bonus).length).toBeGreaterThan(0);
      expect(c.bantuan.power).toBeGreaterThan(0);
      expect(['strike', 'heal', 'buff', 'guard']).toContain(c.bantuan.kind);
    }
    for (const s of SPIRITS) {
      expect(getSpirit(s.id)?.name).toBe(s.name);
      expect(['roh', 'iblis']).toContain(s.jenis);
      expect(describePartyBonus(s.bonus).length).toBeGreaterThan(0);
    }
    expect(getPartyCompanion('tidak-ada')).toBeUndefined();
    expect(getSpirit('tidak-ada')).toBeUndefined();
  });

  it('rekan kanon butuh pertemuan + kepercayaan & kedekatan minimum', () => {
    const base = dash();
    const asta = getPartyCompanion('asta')!;
    expect(companionUnlocked(base, asta)).toBe(false);
    expect(companionLockReason(base, asta)).toContain('Belum bertemu');
    const low = metAsta(base, 5, 5);
    expect(companionLockReason(low, asta)).toContain('kepercayaan');
    const ok = metAsta(base, 30, 30);
    expect(companionUnlocked(ok, asta)).toBe(true);
    expect(setCompanion(ok, 'asta').party.companion).toBe('asta');
    expect(setCompanion(base, 'asta')).toBe(base);
  });

  it('rekan pasukan butuh pasukan yang cocok dan pangkat minimum', () => {
    const base = dash();
    const luck = getPartyCompanion('luck')!;
    expect(companionLockReason(base, luck)).toContain('Black Bulls');
    const bulls = {
      ...base,
      character: { ...base.character, squad: 'black-bulls' as const, rank: 'Junior Kelas 5' },
    };
    expect(companionLockReason(bulls, luck)).toContain('pangkat');
    const senior = {
      ...bulls,
      character: { ...bulls.character, rank: 'Junior Kelas 4' },
    };
    expect(companionUnlocked(senior, luck)).toBe(true);
    const chosen = setCompanion(senior, 'luck');
    expect(chosen.party.companion).toBe('luck');
    expect(setCompanion(chosen, null).party.companion).toBeNull();
  });

  it('roh/iblis butuh flag cerita, lalu kontrak dan aktivasi', () => {
    const base = dash();
    const salamander = getSpirit('salamander')!;
    expect(spiritUnlocked(base, salamander)).toBe(false);
    expect(spiritLockReason(base, salamander)).toContain('Chapter 6');
    expect(contractSpirit(base, 'salamander')).toBe(base);

    const unlocked = { ...base, flags: { ...base.flags, chapter6Done: true } };
    expect(spiritUnlocked(unlocked, salamander)).toBe(true);
    const contracted = contractSpirit(unlocked, 'salamander');
    expect(hasSpiritContract(contracted, 'salamander')).toBe(true);
    expect(contracted.party.activeSpirit).toBe('salamander');
    expect(contracted.journal[contracted.journal.length - 1]!.yang).toBe('Kontrak');
    // Kontrak kedua tidak menggandakan.
    expect(contractSpirit(contracted, 'salamander')).toBe(contracted);
    // Roh belum terkontrak tidak bisa diaktifkan.
    expect(setActiveSpirit(contracted, 'undine')).toBe(contracted);
    expect(setActiveSpirit(contracted, null).party.activeSpirit).toBeNull();
  });

  it('bonus & bantuan menggabungkan rekan aktif + roh aktif', () => {
    let state = dash();
    expect(partyBonus(state)).toEqual({});
    expect(partyAssists(state)).toEqual([]);
    state = setCompanion(metAsta(state, 30, 30), 'asta');
    state = { ...state, flags: { ...state.flags, chapter6Done: true } };
    state = contractSpirit(state, 'salamander');
    const bonus = partyBonus(state);
    const asta = getPartyCompanion('asta')!;
    const sal = getSpirit('salamander')!;
    expect(bonus.maxHp).toBe((asta.bonus.maxHp ?? 0) + (sal.bonus.maxHp ?? 0));
    expect(bonus.magicPower).toBe((asta.bonus.magicPower ?? 0) + (sal.bonus.magicPower ?? 0));
    const assists = partyAssists(state);
    expect(assists.map((a) => a.id)).toEqual(['companion:asta', 'spirit:salamander']);
    expect(assists.every((a) => a.used === false)).toBe(true);
    const progress = partyProgress(state);
    expect(progress.companions).toBeGreaterThanOrEqual(1);
    expect(progress.contracted).toBe(1);
    expect(describePartyBonus({ maxHp: 15, luck: 2 })).toEqual(['Max HP +15', 'Luck +2']);
  });

  it('reducer: PARTY_SET_COMPANION, SPIRIT_CONTRACT, SPIRIT_SET_ACTIVE', () => {
    let state = metAsta(dash(), 30, 30);
    state = gameReducer(state, { type: 'PARTY_SET_COMPANION', companionId: 'asta' });
    expect(state.party.companion).toBe('asta');
    state = { ...state, flags: { ...state.flags, chapter9Done: true } };
    state = gameReducer(state, { type: 'SPIRIT_CONTRACT', spiritId: 'undine' });
    expect(state.party.spirits).toContain('undine');
    state = gameReducer(state, { type: 'SPIRIT_CONTRACT', spiritId: 'gnome' });
    expect(state.party.spirits).toEqual(['undine']);
    state = gameReducer(state, { type: 'SPIRIT_SET_ACTIVE', spiritId: null });
    expect(state.party.activeSpirit).toBeNull();
    state = gameReducer(state, { type: 'SPIRIT_SET_ACTIVE', spiritId: 'undine' });
    expect(state.party.activeSpirit).toBe('undine');
    state = gameReducer(state, { type: 'PARTY_SET_COMPANION', companionId: null });
    expect(state.party.companion).toBeNull();
  });

  it('pertarungan: bonus party menaikkan stat dan bantuan sekali pakai bekerja', () => {
    const ch = { ...dash().character, stats: { ...dash().character.stats, maxHp: 100, maxMana: 50, magicPower: 30, defense: 10, speed: 12, luck: 5 } };
    const bonus = { maxHp: 25, maxMana: 10, magicPower: 5, defense: 2, speed: 3, luck: 2 };
    const assist = (kind: BattleAssist['kind'], power: number): BattleAssist => ({
      id: 'companion:test',
      source: 'companion',
      name: 'Uji Bantuan',
      kind,
      power,
      used: false,
    });
    const plain = startBattle(ch, 'kael', 77, 'exam-duel', undefined, 'biasa');
    const boosted = startBattle(ch, 'kael', 77, 'exam-duel', undefined, 'biasa', bonus, [assist('strike', 1)]);
    expect(boosted.battle.player.maxHp).toBe(plain.battle.player.maxHp + 25);
    expect(boosted.battle.player.maxMana).toBe(plain.battle.player.maxMana + 10);
    expect(boosted.battle.player.magicPower).toBe(plain.battle.player.magicPower + 5);
    expect(boosted.battle.player.defense).toBe(plain.battle.player.defense + 2);
    expect(boosted.battle.player.speed).toBe(plain.battle.player.speed + 3);
    expect(boosted.battle.player.luck).toBe(plain.battle.player.luck + 2);
    expect(boosted.battle.assists?.length).toBe(1);
    expect(plain.battle.assists).toBeUndefined();

    // Bantuan serangan mengurangi HP musuh, menandai terpakai, dan tidak bisa dipakai dua kali.
    let battle = boosted.battle.queue[0] === 'player' ? boosted.battle : { ...boosted.battle, queue: ['player', 'enemy'] as ['player', 'enemy'] };
    const hit = performPlayerAction(battle, { type: 'assist', id: 'companion:test' }, 123);
    // Giliran musuh otomatis menyusul, jadi periksa log aksi bantuan & status terpakai.
    expect(hit.battle.log.some((l) => l.kind === 'skill' && l.text.includes('Uji Bantuan'))).toBe(true);
    expect(hit.battle.assists?.[0]?.used).toBe(true);
    battle = { ...hit.battle, queue: ['player', 'enemy'], status: 'ongoing' };
    const again = performPlayerAction(battle, { type: 'assist', id: 'companion:test' }, 123);
    expect(again.battle).toBe(battle);
  });

  it('pertarungan: bantuan heal, buff, dan guard menerapkan efeknya', () => {
    const ch = dash().character;
    const mk = (kind: BattleAssist['kind'], power: number) =>
      startBattle(ch, 'kael', 77, 'exam-duel', undefined, 'biasa', undefined, [
        { id: 'spirit:test', source: 'spirit', name: 'Uji Roh', kind, power, used: false },
      ]).battle;
    const lowHp = (battle: ReturnType<typeof mk>) => ({
      ...battle,
      queue: ['player', 'enemy'] as ['player', 'enemy'],
      player: { ...battle.player, hp: 10, mana: 0 },
    });

    const healLog = (battle: ReturnType<typeof mk>) =>
      performPlayerAction(lowHp(battle), { type: 'assist', id: 'spirit:test' }, 5).battle.log.find(
        (l) => l.text.includes('Uji Roh') && l.text.includes('pulih'),
      );

    const healed = healLog(mk('heal', 0.3));
    expect(healed?.text).toMatch(/pulih [1-9]\d* HP/);
    const healedBattle = performPlayerAction(lowHp(mk('heal', 0.3)), { type: 'assist', id: 'spirit:test' }, 5).battle;
    expect(healedBattle.assists?.[0]?.used).toBe(true);

    const buffLog = performPlayerAction(lowHp(mk('buff', 0.3)), { type: 'assist', id: 'spirit:test' }, 5).battle.log.find(
      (l) => l.text.includes('memakai Uji Roh'),
    );
    expect(buffLog?.text).toContain('Serangan Naik');
    expect(buffLog?.text).toMatch(/mana pulih [1-9]\d*/);

    const guardLog = performPlayerAction(lowHp(mk('guard', 0.12)), { type: 'assist', id: 'spirit:test' }, 5).battle.log.find(
      (l) => l.text.includes('memakai Uji Roh'),
    );
    expect(guardLog?.text).toContain('Tahan Naik');
  });

  it('save v30: party & bantuan pertarungan tervalidasi dan bertahan setelah round-trip', () => {
    expect(SAVE_VERSION).toBe(32);
    let state = metAsta(dash(), 30, 30);
    state = gameReducer(state, { type: 'PARTY_SET_COMPANION', companionId: 'asta' });
    state = { ...state, flags: { ...state.flags, chapter6Done: true } };
    state = gameReducer(state, { type: 'SPIRIT_CONTRACT', spiritId: 'salamander' });
    const res = parseSave(serializeState(state));
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.state.party.companion).toBe('asta');
      expect(res.state.party.spirits).toEqual(['salamander']);
      expect(res.state.party.activeSpirit).toBe('salamander');
    }

    // Party rusak ditolak.
    const badCompanion = { ...state, party: { ...state.party, companion: 'tidak-ada' } };
    expect(parseSave(serializeState(badCompanion)).ok).toBe(false);
    const badActive = { ...state, party: { ...state.party, activeSpirit: 'undine' } };
    expect(parseSave(serializeState(badActive)).ok).toBe(false);
    const badSpirit = { ...state, party: { ...state.party, spirits: ['tak-dikenal'] } };
    expect(parseSave(serializeState(badSpirit)).ok).toBe(false);

    // Bantuan pertarungan rusak ditolak.
    const inBattle: GameState = {
      ...state,
      phase: 'battle',
      battle: {
        ...startBattle(state.character, 'kael', 77, 'exam-duel').battle,
        assists: [{ id: 'x', source: 'companion', name: 'X', kind: 'strike', power: 1, used: false }],
      },
    };
    expect(parseSave(serializeState(inBattle)).ok).toBe(true);
    const badAssist = { ...inBattle, battle: { ...inBattle.battle!, assists: [{ id: 'x', kind: 'salah' }] } };
    expect(parseSave(serializeState(badAssist as unknown as GameState)).ok).toBe(false);
  });

  it('migrasi v29 → v30 menambahkan party kosong & catatan jurnal', () => {
    const base = dash();
    const { party: _party, ...rest } = base;
    const v29 = { ...rest, version: 29 };
    const res = parseSave({ version: 29, savedAt: 'x', state: v29 });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.migratedFrom).toBe(29);
      expect(res.state.party).toEqual(emptyParty());
      expect(res.state.journal[res.state.journal.length - 3]!.yang).toBe('Party');
      expect(res.state.journal[res.state.journal.length - 2]!.yang).toBe('Relasi');
    }
  });
});
