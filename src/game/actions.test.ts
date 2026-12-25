import { describe, expect, it } from 'vitest';
import type { CharacterInput, GameState } from '../types/game';
import {
  AP_MAX,
  HAPPINESS_START,
  activityLockReason,
  calendarLabel,
  createActionState,
  doActivity,
  endMonth,
} from './actions';
import { createNewGame, gameReducer } from './reducer';

const INPUT: CharacterInput = {
  name: 'Arka',
  gender: 'male',
  appearance: { hairColor: '#2b1846', skinColor: '#e8c39e', eyeColor: '#4a2b74', hairStyle: 'short' },
  nature: 'brave',
  origin: 'commoner',
  attribute: 'fire',
};

function dashboard(seed = 7): GameState {
  return {
    ...createNewGame(INPUT, seed, '2026-01-01T00:00:00.000Z'),
    phase: 'dashboard',
    character: { ...createNewGame(INPUT, seed, '2026-01-01T00:00:00.000Z').character, age: 15 },
  };
}

describe('Actions bulanan', () => {
  it('state awal: Tahun 1 Bulan 1, AP penuh 3', () => {
    expect(createActionState()).toEqual({
      year: 1,
      month: 1,
      ap: 3,
      apMax: 3,
      recent: [],
      happiness: HAPPINESS_START,
      pendingEventId: null,
      clovers: 0,
      spins: 0,
      blessedSpins: 0,
      missionsDone: 0,
      codesRedeemed: [],
      tickets: 30,
      pity: 0,
      fateCards: [],
      fateLocks: [false, false, false, false],
      gear: [],
    });
    expect(AP_MAX).toBe(3);
    expect(calendarLabel(createActionState())).toBe('Tahun 1 · Bulan 1');
  });

  it('doActivity mengurangi AP, menerapkan efek, mencatat jurnal & recent', () => {
    const s = dashboard();
    const yulBefore = s.character.stats.yul;
    const repBefore = s.character.stats.reputation;
    const expBefore = s.character.exp;
    const journalBefore = s.journal.length;
    const next = doActivity(s, 'bantu-warga');
    expect(next.actions.ap).toBe(2);
    expect(next.character.stats.yul).toBe(yulBefore + 5);
    expect(next.character.stats.reputation).toBe(repBefore + 2);
    expect(next.character.exp >= expBefore + 6 || next.character.level > s.character.level).toBe(true);
    expect(next.actions.recent[0]).toEqual({ activityId: 'bantu-warga', year: 1, month: 1 });
    expect(next.journal.length).toBeGreaterThanOrEqual(journalBefore + 1);
    expect(next.journal[next.journal.length - 1].judul).toBe('Bantu Warga');
    expect(next.journalCounter).toBe(s.journalCounter + 1);
  });

  it('AP habis menolak aktivitas tanpa mengubah state', () => {
    let s = dashboard();
    s = doActivity(s, 'baca-buku');
    s = doActivity(s, 'baca-buku');
    s = doActivity(s, 'baca-buku');
    expect(s.actions.ap).toBe(0);
    const blocked = doActivity(s, 'baca-buku');
    expect(blocked).toBe(s);
    expect(activityLockReason(s, 'baca-buku')).toContain('AP');
  });

  it('ditolak bila fase bukan dashboard atau id tidak dikenal', () => {
    const childhood = createNewGame(INPUT, 1);
    expect(doActivity(childhood, 'baca-buku')).toBe(childhood);
    expect(activityLockReason(childhood, 'baca-buku')).toContain('fase');
    const s = dashboard();
    expect(doActivity(s, 'tidak-ada')).toBe(s);
    expect(activityLockReason(s, 'tidak-ada')).toContain('tidak dikenal');
    expect(activityLockReason(s, 'baca-buku')).toBeNull();
  });

  it('tidur cukup menaikkan HP tetapi tidak melebihi maxHp', () => {
    const base = dashboard();
    const s: GameState = {
      ...base,
      character: {
        ...base.character,
        stats: { ...base.character.stats, hp: base.character.stats.maxHp - 5, mana: base.character.stats.maxMana - 2 },
      },
    };
    const next = doActivity(s, 'tidur-cukup');
    expect(next.character.stats.hp).toBe(next.character.stats.maxHp);
    expect(next.character.stats.mana).toBe(next.character.stats.maxMana);
  });

  it('endMonth dari Bulan 5 maju ke Bulan 6, usia tetap, AP penuh, dan memunculkan event bulanan', () => {
    const s0 = dashboard();
    const s = { ...s0, actions: { ...s0.actions, month: 5, ap: 0 } };
    const next = endMonth(s);
    expect(next.actions).toMatchObject({ year: s.actions.year, month: 6, ap: 3, apMax: s.actions.apMax });
    expect(next.character.age).toBe(s.character.age);
    expect(typeof next.actions.pendingEventId).toBe('string');
  });

  it('endMonth dari Bulan 12 naik ke Tahun 2 Bulan 1, usia +1, jurnal tonggak', () => {
    const s0 = dashboard();
    const s = { ...s0, actions: { ...s0.actions, year: 1, month: 12, ap: 1 } };
    const next = endMonth(s);
    expect(next.actions.year).toBe(2);
    expect(next.actions.month).toBe(1);
    expect(next.actions.ap).toBe(3);
    expect(next.character.age).toBe(s.character.age + 1);
    expect(next.journal[next.journal.length - 1].judul).toContain('Usia');
  });

  it('12 kali Akhiri Bulan dari awal menghasilkan Tahun 2 Bulan 1 dan usia +1', () => {
    let s = dashboard();
    const age0 = s.character.age;
    for (let i = 0; i < 12; i++) s = endMonth(s);
    expect(s.actions.year).toBe(2);
    expect(s.actions.month).toBe(1);
    expect(s.character.age).toBe(age0 + 1);
  });

  it('reducer DO_ACTIVITY & END_MONTH memanggil logika murni', () => {
    const s = dashboard();
    const a = gameReducer(s, { type: 'DO_ACTIVITY', activityId: 'latih-mantra' });
    expect(a.actions.ap).toBe(2);
    expect(a.character.stats.magicPower).toBe(s.character.stats.magicPower + 1);
    const b = gameReducer(a, { type: 'END_MONTH' });
    expect(b.actions.month).toBe(2);
    expect(b.actions.ap).toBe(3);
  });
});
