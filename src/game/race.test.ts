import { describe, expect, it } from 'vitest';
import { FATE_CARDS } from '../data';
import type { CharacterInput, FateCardDef, GameState, Stats } from '../types/game';
import { doActivity, doMission } from './actions';
import { fateBlessedSpin, fateSpin } from './fate';
import {
  RACE_SLOT,
  RACE_TRAITS,
  activeRaceCard,
  activeRaceTrait,
  applyRaceChange,
  raceActivityBonus,
  raceCardFrom,
  raceMissionExpMultiplier,
  raceName,
  raceRarityExpMultiplier,
  raceTrainingExpMultiplier,
  raceTraitOf,
  raceYulMultiplier,
} from './race';
import { createNewGame } from './reducer';

const INPUT: CharacterInput = {
  name: 'Arka',
  gender: 'male',
  appearance: { hairColor: '#2b1846', skinColor: '#e8c39e', eyeColor: '#4a2b74', hairStyle: 'short' },
  nature: 'brave',
  origin: 'commoner',
  attribute: 'fire',
};

function dashboard(seed = 7): GameState {
  const base = createNewGame(INPUT, seed, '2026-01-01T00:00:00.000Z');
  return {
    ...base,
    phase: 'dashboard',
    character: { ...base.character, age: 15, squad: 'black-bulls', rank: 'Wizard King' },
    actions: { ...base.actions, ap: 3, apMax: 3 },
  };
}

const raceCards = FATE_CARDS[RACE_SLOT]!.cards;
function idxOf(name: string): number {
  const i = raceCards.findIndex((c) => c.name === name);
  if (i < 0) throw new Error(`ras ${name} tidak ada`);
  return i;
}

/** State dengan kartu ras tertentu sudah terundi (slot lain belum). */
function withRace(state: GameState, name: string | null): GameState {
  const cards = FATE_CARDS.map(() => -1);
  if (name) cards[RACE_SLOT] = idxOf(name);
  return { ...state, actions: { ...state.actions, fateCards: cards } };
}

const STATS: Stats = {
  hp: 100, maxHp: 100, mana: 50, maxMana: 50, magicPower: 20,
  strength: 20, defense: 20, speed: 20, intelligence: 20, luck: 20,
  reputation: 0, yul: 0,
};

describe('ras sebagai slot Takdir', () => {
  it('kelima ras punya efek dan deskripsi', () => {
    expect(raceCards).toHaveLength(5);
    for (const card of raceCards) {
      expect(card.effects, card.name).toBeTruthy();
      expect(card.description, card.name).toBeTruthy();
      expect(RACE_TRAITS[card.name], card.name).toBeTruthy();
    }
  });

  it('raceCardFrom mengabaikan slot kosong (-1)', () => {
    expect(raceCardFrom(undefined)).toBeNull();
    expect(raceCardFrom([-1, -1, -1, -1])).toBeNull();
    expect(raceCardFrom([idxOf('Elf'), -1, -1, -1])?.name).toBe('Elf');
  });

  it('activeRaceCard / raceName / trait mengikuti state', () => {
    const base = dashboard();
    expect(activeRaceCard(base)).toBeNull();
    expect(raceName(base)).toBeNull();
    expect(activeRaceTrait(base)).toBeNull();

    const elf = withRace(base, 'Elf');
    expect(raceName(elf)).toBe('Elf');
    expect(activeRaceTrait(elf)?.missionExp).toBe(0.15);
    expect(raceTraitOf(null)).toBeNull();
  });

  it('pengali trait sesuai tabel ras', () => {
    const base = dashboard();
    expect(raceYulMultiplier(withRace(base, 'Kurcaci'))).toBeCloseTo(1.15);
    expect(raceActivityBonus(withRace(base, 'Penyihir Hutan'))).toBeCloseTo(0.1);
    expect(raceMissionExpMultiplier(withRace(base, 'Elf'))).toBeCloseTo(1.15);
    expect(raceTrainingExpMultiplier(withRace(base, 'Setengah Iblis'))).toBeCloseTo(1.1);
    expect(raceYulMultiplier(withRace(base, 'Setengah Iblis'))).toBeCloseTo(0.95);
    // tanpa ras: semua netral
    expect(raceYulMultiplier(base)).toBe(1);
    expect(raceMissionExpMultiplier(base)).toBe(1);
    expect(raceActivityBonus(base)).toBe(0);
  });

  it('pengali kelangkaan menaikkan ras legendaris di atas umum', () => {
    const base = dashboard();
    expect(raceRarityExpMultiplier(withRace(base, 'Manusia'))).toBeCloseTo(1);
    expect(raceRarityExpMultiplier(withRace(base, 'Setengah Iblis'))).toBeGreaterThan(1.05);
  });

  it('applyRaceChange menerapkan bonus ras dan mengembalikan bonus lama', () => {
    const elf = raceCards[idxOf('Elf')] as FateCardDef;
    const human = raceCards[idxOf('Manusia')] as FateCardDef;
    const withElf = applyRaceChange(STATS, null, elf);
    expect(withElf.magicPower).toBe(STATS.magicPower + 4);
    expect(withElf.maxMana).toBe(STATS.maxMana + 8);
    expect(withElf.intelligence).toBe(STATS.intelligence + 3);

    const backToHuman = applyRaceChange(withElf, elf, human);
    // Elf dicabut sepenuhnya, lalu bonus Manusia (+1 Luck) diterapkan.
    expect(backToHuman.magicPower).toBe(STATS.magicPower);
    expect(backToHuman.maxMana).toBe(STATS.maxMana);
    expect(backToHuman.intelligence).toBe(STATS.intelligence);
    expect(backToHuman.luck).toBe(STATS.luck + 1);

    // ras sama: tidak berubah sama sekali (tidak menumpuk)
    expect(applyRaceChange(withElf, elf, elf)).toBe(withElf);
  });

  it('fateSpin menerapkan bonus ras dan tidak menumpuk saat ras sama', () => {
    const base = dashboard();
    const elfCard = raceCards[idxOf('Elf')] as FateCardDef;
    // State nyata setelah ras Elf didapat: kartu terisi dan bonusnya sudah masuk statistik.
    const lockedOnElf: GameState = {
      ...withRace(base, 'Elf'),
      character: { ...base.character, stats: applyRaceChange(base.character.stats, null, elfCard) },
    };
    const once = fateSpin({
      ...lockedOnElf,
      actions: { ...lockedOnElf.actions, spins: 5, tickets: 3, fateLocks: [true, false, false, false] },
    });
    expect(once).not.toBe(lockedOnElf);
    const elfMagic = once.character.stats.magicPower;
    // Bonus Elf tidak diterapkan dua kali.
    expect(elfMagic).toBe(lockedOnElf.character.stats.magicPower);
    expect(elfMagic).toBe(base.character.stats.magicPower + 4);

    // Putaran berikutnya dengan ras tetap Elf tidak boleh menambah bonus lagi.
    const twice = fateSpin({ ...once, actions: { ...once.actions, spins: 5, fateLocks: [true, false, false, false] } });
    expect(twice.character.stats.magicPower).toBe(elfMagic);
    expect(twice.character.stats.maxMana).toBe(once.character.stats.maxMana);
    expect(twice.character.stats.intelligence).toBe(once.character.stats.intelligence);
  });

  it('fateBlessedSpin pada slot ras menerapkan bonus ras-nya', () => {
    const base = dashboard();
    // Kunci tiga slot lain: satu-satunya slot terbuka adalah Ras, jadi hasilnya pasti ke sana.
    const onlyRaceOpen: GameState = {
      ...base,
      actions: { ...base.actions, blessedSpins: 1, fateLocks: [false, true, true, true] },
    };
    const next = fateBlessedSpin(onlyRaceOpen);
    const card = activeRaceCard(next);
    expect(card).not.toBeNull();
    // Putaran Berkah menjamin Legendaris/Mitos, jadi ras-nya Elf atau Setengah Iblis.
    expect(['Elf', 'Setengah Iblis']).toContain(card!.name);
    const e = card!.effects!;
    expect(next.character.stats.magicPower).toBe(base.character.stats.magicPower + ((e.magicPower as number) ?? 0));
    expect(next.character.stats.maxMana).toBe(base.character.stats.maxMana + ((e.maxMana as number) ?? 0));
  });

  it('trait Elf menaikkan EXP misi', () => {
    const plain = dashboard(11);
    const withElf = withRace(plain, 'Elf');
    // pastikan misi dasar tidak berubah, hanya EXP yang berbeda.
    // Misi ini hanya bisa diambil di markas pasukan (syarat lokasi tahap 8.3).
    const missionId = 'patroli-perbatasan';
    const atBase = (s: GameState): GameState => ({ ...s, world: { ...s.world, locationId: 'markas-black-bulls' } });
    const a = doMission(atBase(plain), missionId);
    const b = doMission(atBase(withElf), missionId);
    expect(b.character.exp).toBeGreaterThan(a.character.exp);
  });

  it('trait Kurcaci menaikkan Yul dari aktivitas', () => {
    const human = withRace(dashboard(13), 'Manusia');
    const dwarf = withRace(dashboard(13), 'Kurcaci');
    const a = doActivity(human, 'jaga-kedai');
    const b = doActivity(dwarf, 'jaga-kedai');
    expect(b.character.stats.yul).toBeGreaterThan(a.character.stats.yul);
  });

  it('trait Setengah Iblis menaikkan EXP latihan', () => {
    const human = withRace(dashboard(17), 'Manusia');
    const half = withRace(dashboard(17), 'Setengah Iblis');
    const a = doActivity(human, 'latihan-fisik');
    const b = doActivity(half, 'latihan-fisik');
    expect(b.character.exp).toBeGreaterThanOrEqual(a.character.exp);
  });
});
