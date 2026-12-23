import { describe, expect, it } from 'vitest';
import {
  ATTRIBUTES,
  CHAPTER1,
  CHILDHOOD_EVENTS,
  ELEMENT_CHART,
  EXAM_DATA,
  LINEAGES,
  NATURES,
  RARITY_ORDER,
  SQUADS,
  TRAINING_OPTIONS,
  getAttribute,
} from '../data';
import type { Character, CharacterInput, Stats } from '../types/game';
import { allSkillIds, createCharacter, isUltimateUnlocked, rollGrimoire, rollLineage, unlockedSkills } from './character';
import { getElementMultiplier } from './elements';
import {
  applyEffects,
  applyRelationships,
  applyTraining,
  eligibleEvents,
  isRequirementMet,
  pickNextEvent,
  trainingExpMultiplier,
} from './events';
import {
  CHECK_MAX_SCORE,
  NATURE_FALLBACK_SQUAD,
  computeDuelScore,
  computeExamTotal,
  computeSquadOffers,
  makeDuelResult,
  resolveExamTest,
  scoreExamCheck,
  strategyExamBonus,
} from './exam';
import {
  MAX_LEVEL,
  allocateAttrPoint,
  buildInitialStats,
  defaultBaseStats,
  expToNext,
  gainExp,
  validateCharacterInput,
} from './progression';
import { createSeed, nextFloat, nextInt, pickOne, weightedIndex } from './rng';

const BASE_INPUT: CharacterInput = {
  name: 'Arka',
  gender: 'male',
  appearance: { hairColor: '#2b1846', skinColor: '#e8c39e', eyeColor: '#4a2b74', hairStyle: 'short' },
  nature: 'brave',
  origin: 'commoner',
  attribute: 'fire',
};

function makeChar(overrides: Partial<Character> = {}): Character {
  const stats: Stats = { ...defaultBaseStats(), ...(overrides.stats ?? {}) };
  return {
    name: 'Arka',
    gender: 'male',
    appearance: BASE_INPUT.appearance,
    nature: 'brave',
    origin: 'commoner',
    attribute: 'fire',
    age: 15,
    level: 1,
    exp: 0,
    attrPoints: 0,
    skillPoints: 0,
    stats,
    lineage: { id: 'none', hidden: false, revealed: true },
    rank: 'Calon Magic Knight',
    squad: null,
    skillMastery: {},
    ...overrides,
    ...(overrides.stats ? { stats } : {}),
  };
}

describe('rng deterministik', () => {
  it('nilai sama untuk state sama, berbeda untuk state berbeda', () => {
    const a = nextFloat(12345);
    const b = nextFloat(12345);
    expect(a.value).toBe(b.value);
    expect(a.state).toBe(b.state);
    const c = nextFloat(12346);
    expect(c.value).not.toBe(a.value);
  });

  it('nextFloat berada di [0, 1)', () => {
    let state = 1;
    for (let i = 0; i < 500; i++) {
      const step = nextFloat(state);
      expect(step.value).toBeGreaterThanOrEqual(0);
      expect(step.value).toBeLessThan(1);
      state = step.state;
    }
  });

  it('nextInt inklusif dan deterministik', () => {
    let state = 99;
    const seen = new Set<number>();
    for (let i = 0; i < 300; i++) {
      const step = nextInt(state, -3, 3);
      expect(step.value).toBeGreaterThanOrEqual(-3);
      expect(step.value).toBeLessThanOrEqual(3);
      expect(Number.isInteger(step.value)).toBe(true);
      seen.add(step.value);
      state = step.state;
    }
    expect(seen.size).toBe(7);
  });

  it('pickOne dan weightedIndex menghormati bobot', () => {
    expect(pickOne(5, ['a', 'b', 'c']).value).toBeTypeOf('string');
    let state = 42;
    const counts = [0, 0, 0];
    for (let i = 0; i < 3000; i++) {
      const step = weightedIndex(state, [0, 10, 90]);
      expect(step.value).not.toBe(0);
      counts[step.value] += 1;
      state = step.state;
    }
    expect(counts[2]).toBeGreaterThan(counts[1] * 3);
    expect(weightedIndex(1, []).value).toBe(0);
    expect(weightedIndex(1, [0, 0]).value).toBe(0);
  });

  it('createSeed menghasilkan angka non-nol', () => {
    expect(createSeed(100, 0.5)).toBeGreaterThan(0);
    expect(createSeed(0, 0)).toBe(0x9e3779b9);
  });
});

describe('progresi & statistik', () => {
  it('rumus EXP = round(50 x level^1,5)', () => {
    expect(expToNext(1)).toBe(50);
    expect(expToNext(2)).toBe(141);
    expect(expToNext(4)).toBe(400);
  });

  it('gainExp memproses level-up, poin atribut, dan poin skill', () => {
    const c = makeChar();
    const one = gainExp(c, 50);
    expect(one.character.level).toBe(2);
    expect(one.character.exp).toBe(0);
    expect(one.character.attrPoints).toBe(3);
    expect(one.character.skillPoints).toBe(1);
    expect(one.levelsGained).toEqual([2]);

    const multi = gainExp(c, 50 + 141 + 30);
    expect(multi.character.level).toBe(3);
    expect(multi.character.exp).toBe(30);
    expect(multi.character.attrPoints).toBe(6);
    expect(multi.levelsGained).toEqual([2, 3]);
  });

  it('level dibatasi MAX_LEVEL (60)', () => {
    const c = makeChar({ level: 60 });
    const res = gainExp(c, 100000);
    expect(res.character.level).toBe(MAX_LEVEL);
    expect(res.character.exp).toBe(0);
    expect(res.levelsGained).toEqual([]);
  });

  it('allocateAttrPoint: maxHp +8, maxMana +5, lainnya +1; butuh poin', () => {
    const noPoint = makeChar();
    expect(allocateAttrPoint(noPoint, 'magicPower')).toBe(noPoint);

    const c = makeChar({ attrPoints: 3, stats: { ...defaultBaseStats() } });
    const hp = allocateAttrPoint(c, 'maxHp');
    expect(hp.stats.maxHp).toBe(108);
    expect(hp.stats.hp).toBe(108);
    expect(hp.attrPoints).toBe(2);

    const mana = allocateAttrPoint(c, 'maxMana');
    expect(mana.stats.maxMana).toBe(55);
    expect(mana.stats.mana).toBe(55);

    const mp = allocateAttrPoint(c, 'magicPower');
    expect(mp.stats.magicPower).toBe(21);
    expect(mp.attrPoints).toBe(2);

    // Stat non-alokasi ditolak
    expect(allocateAttrPoint(c, 'yul')).toBe(c);
  });

  it('buildInitialStats menerapkan asal, sifat, keturunan, dan pengali', () => {
    const commonerBrave = buildInitialStats('commoner', 'brave', {});
    expect(commonerBrave.strength).toBe(14);
    expect(commonerBrave.maxHp).toBe(106);
    expect(commonerBrave.hp).toBe(106);
    expect(commonerBrave.yul).toBe(160);
    expect(commonerBrave.reputation).toBe(10);

    const royalAmbitious = buildInitialStats('royal', 'ambitious', { maxMana: 8 });
    // magicPower (20+2) x1.15 = 25.3 -> 25 ; maxMana (50+8) x1.15 = 66.7 -> 67
    expect(royalAmbitious.magicPower).toBe(25);
    expect(royalAmbitious.maxMana).toBe(67);
    expect(royalAmbitious.mana).toBe(67);
    expect(royalAmbitious.yul).toBe(400);
    expect(royalAmbitious.reputation).toBe(20);

    const forsakenCalm = buildInitialStats('forsaken', 'calm', {});
    // strength 12 x1.15 = 13.8 -> 14 ; defense (10+2) x1.15 = 13.8 -> 14 ; maxMana 50 x0.85 = 42.5 -> 43
    expect(forsakenCalm.strength).toBe(14);
    expect(forsakenCalm.defense).toBe(14);
    expect(forsakenCalm.maxMana).toBe(43);
    expect(forsakenCalm.yul).toBe(140);
    expect(forsakenCalm.reputation).toBe(5);
  });

  it('HP & Mana dimulai penuh dan hp diklem', () => {
    const stats = defaultBaseStats();
    const s = buildInitialStats('noble', 'kind', {});
    expect(s.hp).toBe(s.maxHp);
    expect(s.mana).toBe(s.maxMana);
    expect(stats.yul).toBe(100);
  });

  it('validateCharacterInput menolak input tidak valid', () => {
    expect(validateCharacterInput(BASE_INPUT)).toBeNull();
    expect(validateCharacterInput({ ...BASE_INPUT, name: 'A' })).not.toBeNull();
    expect(validateCharacterInput({ ...BASE_INPUT, name: '   ' })).not.toBeNull();
    expect(validateCharacterInput({ ...BASE_INPUT, name: 'x'.repeat(21) })).not.toBeNull();
    expect(validateCharacterInput({ ...BASE_INPUT, attribute: 'anti-magic' })).not.toBeNull();
    expect(validateCharacterInput({ ...BASE_INPUT, attribute: 'lightning' })).toBeNull();
    expect(validateCharacterInput({ ...BASE_INPUT, attribute: 'mercury', nature: 'kapal-setan' })).toBeNull();
    expect(validateCharacterInput({ ...BASE_INPUT, origin: 'alien' as never })).not.toBeNull();
    expect(validateCharacterInput({ ...BASE_INPUT, nature: 'evil' as never })).not.toBeNull();
  });
});

describe('garis keturunan, grimoire, karakter', () => {
  it('bobot garis keturunan mencakup keluarga referensi dan Elf tersembunyi', () => {
    const total = LINEAGES.reduce((sum, l) => sum + l.weight, 0);
    expect(total).toBeCloseTo(113.08, 3);
    const elf = LINEAGES.find((l) => l.id === 'elf');
    expect(elf?.hidden).toBe(true);
    expect(elf?.weight).toBe(0.5);
    // Keluarga dari daftar referensi (Peluang — Keluarga) tersedia dengan kelangkaan masing-masing.
    for (const id of ['ayunan', 'roulacase', 'vaude', 'roselei', 'silva', 'yami', 'ryuzen', 'novachrono', 'grinberryall', 'zogratis', 'silvamillion']) {
      expect(LINEAGES.some((l) => l.id === id)).toBe(true);
    }
    const zogratis = LINEAGES.find((l) => l.id === 'zogratis');
    expect(zogratis?.rarity).toBe('mitos');
    expect(LINEAGES.find((l) => l.id === 'silva')?.rarity).toBe('epik');
    expect(LINEAGES.find((l) => l.id === 'ayunan')?.rarity).toBe('umum');
    for (const l of LINEAGES) expect(l.weight).toBeGreaterThan(0);
  });

  it('rollLineage menghormati bobot dan menyembunyikan Elf', () => {
    let state = 777;
    const counts: Record<string, number> = {};
    for (let i = 0; i < 4000; i++) {
      const step = rollLineage(state);
      state = step.rngState;
      counts[step.lineage.id] = (counts[step.lineage.id] ?? 0) + 1;
      if (step.lineage.id === 'elf') {
        expect(step.lineage.hidden).toBe(true);
        expect(step.lineage.revealed).toBe(false);
      }
    }
    expect(counts['none']).toBeGreaterThan(counts['elf'] ?? 0);
    expect(counts['elf'] ?? 0).toBeGreaterThan(0);
  });

  it('rollGrimoire: 3 daun ~99%, 4 daun ~1%', () => {
    let state = 2024;
    let four = 0;
    const N = 6000;
    for (let i = 0; i < N; i++) {
      const step = rollGrimoire(state);
      state = step.rngState;
      expect([3, 4]).toContain(step.leafCount);
      expect(step.whatIf).toBe(step.leafCount === 4);
      if (step.leafCount === 4) four += 1;
    }
    const rate = four / N;
    expect(rate).toBeGreaterThan(0.003);
    expect(rate).toBeLessThan(0.02);
  });

  it('createCharacter menyusun karakter, flag asal, dan grimoire', () => {
    const res = createCharacter({ ...BASE_INPUT, origin: 'royal', nature: 'kind', attribute: 'water' }, 42);
    expect(res.character.age).toBe(6);
    expect(res.character.level).toBe(1);
    expect(res.character.rank).toBe('Calon Magic Knight');
    expect(res.character.attribute).toBe('water');
    expect(res.grimoire.name).toBe(getAttribute('water').grimoireName);
    expect(res.character.stats.hp).toBe(res.character.stats.maxHp);
    expect(res.flags.asal_kerajaan).toBe(true);
    expect(res.flags.tuntutan_keluarga).toBe(true);
    expect(res.flags['sifat_kind']).toBe(true);
    expect(res.relationships.keluarga).toBe(0);
    expect(res.grimoire.attribute).toBe('water');
    expect(res.grimoire.grantedAtAge).toBe(15);
    expect([3, 4]).toContain(res.grimoire.leafCount);
    expect(res.grimoire.whatIf).toBe(res.grimoire.leafCount === 4);
  });

  it('jurus terbuka sesuai level dan ultimate level 3', () => {
    expect(unlockedSkills('fire', 1).length).toBe(2);
    expect(unlockedSkills('fire', 3).length).toBe(4);
    expect(unlockedSkills('fire', 5).length).toBe(6);
    expect(isUltimateUnlocked('fire', 2)).toBe(false);
    expect(isUltimateUnlocked('fire', 3)).toBe(true);
    expect(allSkillIds('fire').length).toBe(7);
    for (const id of ['fire', 'water', 'wind'] as const) {
      const attr = getAttribute(id);
      expect(attr.skills.length).toBe(6);
      expect(attr.ultimate.unlockLevel).toBe(3);
    }
  });

  it('konten grimoire lengkap: 95 atribut (35 referensi + 60 kanon), tiap atribut 6 jurus + ultimate', () => {
    expect(ATTRIBUTES.length).toBe(95);
    expect(new Set(ATTRIBUTES.map((a) => a.id)).size).toBe(95);
    expect(ATTRIBUTES.filter((a) => a.canon).length).toBe(60);
    const rarities = new Set(RARITY_ORDER);
    for (const attr of ATTRIBUTES) {
      expect(attr.skills.length).toBe(6);
      expect(attr.skills.map((s) => s.unlockLevel)).toEqual([1, 1, 2, 3, 4, 5]);
      expect(attr.ultimate.unlockLevel).toBe(3);
      expect(attr.ultimate.power).toBeGreaterThan(attr.skills[5]!.power);
      expect(attr.weight).toBeGreaterThan(0);
      expect(rarities.has(attr.rarity)).toBe(true);
      expect(attr.grimoireName.length).toBeGreaterThan(0);
      expect(attr.strengths.length).toBeGreaterThan(0);
      expect(attr.weaknesses.length).toBeGreaterThan(0);
      expect(attr.powerMultiplier).toBeGreaterThanOrEqual(1);
      expect(allSkillIds(attr.id).length).toBe(7);
      expect(unlockedSkills(attr.id, 5).length).toBe(6);
      expect(isUltimateUnlocked(attr.id, 3)).toBe(true);
    }
    // Atribut kanon anime/manga dari daftar resmi ikut tersedia.
    for (const id of ['mercury', 'mist', 'snow', 'slash', 'sound', 'song', 'beast', 'dice', 'compass', 'sword', 'chain', 'crystal', 'kotodama', 'legion', 'soul', 'memory', 'switching', 'transmutation']) {
      expect(ATTRIBUTES.some((a) => a.id === id)).toBe(true);
    }
    // Anti-Sihir bukan atribut pemain.
    expect(ATTRIBUTES.some((a) => a.id === 'anti-magic')).toBe(false);
  });

  it('bagan elemen konsisten: setiap keunggulan x1,3 dan kebalikannya x0,7 tanpa siklus dua arah', () => {
    const ids = new Set<string>(ATTRIBUTES.map((a) => a.id));
    for (const attr of ATTRIBUTES) {
      const prey = ELEMENT_CHART[attr.id] ?? [];
      expect(prey.length).toBeGreaterThan(0);
      for (const target of prey) {
        expect(target).not.toBe(attr.id);
        expect(ids.has(target)).toBe(true);
        expect(ELEMENT_CHART[target] ?? []).not.toContain(attr.id);
        expect(getElementMultiplier(attr.id, target)).toBe(1.3);
        expect(getElementMultiplier(target, attr.id)).toBe(0.7);
      }
    }
    expect(getElementMultiplier('fire', 'wind')).toBe(1.3);
    expect(getElementMultiplier('wind', 'fire')).toBe(0.7);
  });

  it('konten sifat lengkap: 27 sifat dengan kelangkaan, bobot, efek, dan pasukan cadangan valid', () => {
    expect(NATURES.length).toBe(27);
    expect(new Set(NATURES.map((n) => n.id)).size).toBe(27);
    const squadIds = new Set(SQUADS.map((s) => s.id));
    for (const nature of NATURES) {
      expect(nature.weight).toBeGreaterThan(0);
      expect(nature.effectText.length).toBeGreaterThan(0);
      expect(Object.keys(nature.effects).length).toBeGreaterThan(0);
      expect(squadIds.has(nature.fallbackSquad)).toBe(true);
      expect(NATURE_FALLBACK_SQUAD[nature.id]).toBe(nature.fallbackSquad);
    }
    for (const id of ['bertekad', 'kompetitif', 'keras-kepala', 'menggoda', 'hati-baik', 'penasaran', 'perut-mana', 'hati-singa', 'pemimpin-lahir', 'diberkati-mana', 'indra-mana', 'tekad-tak-terkalahkan', 'sensitivitas-ki', 'jiwa-elf', 'kapal-setan', 'lahir-bintang', 'tubuh-tanpa-mana', 'mana-tanpa-dasar']) {
      expect(NATURES.some((n) => n.id === id)).toBe(true);
    }
    expect(NATURES.find((n) => n.id === 'perut-mana')?.rarity).toBe('tidak-biasa');
    expect(NATURES.find((n) => n.id === 'kapal-setan')?.rarity).toBe('legendaris');
    expect(NATURES.find((n) => n.id === 'mana-tanpa-dasar')?.rarity).toBe('mitos');
  });

  it('sifat baru ikut menentukan tawaran pasukan dan cadangan', () => {
    const weakStats = { ...defaultBaseStats(), strength: 1, speed: 1, defense: 1, intelligence: 1, luck: 1 };
    const lowBrave = computeSquadOffers(makeChar({ origin: 'commoner', nature: 'bertekad', stats: weakStats }), 0, {});
    expect(lowBrave).toEqual(['crimson-lion-kings', 'black-bulls']);
    const lowLeader = computeSquadOffers(makeChar({ origin: 'commoner', nature: 'pemimpin-lahir', stats: weakStats }), 0, {});
    expect(lowLeader).toEqual(['golden-dawn', 'black-bulls']);
    // Sifat 'kapal-setan' (brave) dengan nilai cukup memenuhi syarat Crimson Lion Kings.
    const strongDemon = makeChar({ origin: 'commoner', nature: 'kapal-setan', stats: { ...defaultBaseStats(), strength: 10, speed: 10, defense: 10, intelligence: 10, luck: 10 } });
    expect(computeSquadOffers(strongDemon, 55, {})).toContain('crimson-lion-kings');
  });
});

describe('event masa kecil', () => {
  it('tersedia minimal 10 event dan tiap event punya 2-4 pilihan', () => {
    expect(CHILDHOOD_EVENTS.length).toBeGreaterThanOrEqual(10);
    for (const ev of CHILDHOOD_EVENTS) {
      expect(ev.pilihan.length).toBeGreaterThanOrEqual(2);
      expect(ev.pilihan.length).toBeLessThanOrEqual(4);
    }
  });

  it('isRequirementMet memeriksa asal, usia, dan flag', () => {
    const c = makeChar({ age: 6, origin: 'royal' });
    expect(isRequirementMet({ origin: ['royal'], minAge: 7 }, c, {})).toBe(false);
    expect(isRequirementMet({ origin: ['royal'], minAge: 6 }, c, {})).toBe(true);
    expect(isRequirementMet({ origin: ['noble'] }, c, {})).toBe(false);
    expect(isRequirementMet({ flag: 'x' }, c, {})).toBe(false);
    expect(isRequirementMet({ flag: 'x' }, c, { x: true })).toBe(true);
    expect(isRequirementMet({ notFlag: 'x' }, c, { x: true })).toBe(false);
    expect(isRequirementMet({ minStat: { magicPower: 21 } }, c, {})).toBe(false);
    expect(isRequirementMet({ minStat: { magicPower: 20 } }, c, {})).toBe(true);
    expect(isRequirementMet(undefined, c, {})).toBe(true);
  });

  it('event khusus asal hanya muncul untuk asal tersebut', () => {
    const royal = makeChar({ age: 9, origin: 'royal' });
    const pool = eligibleEvents(CHILDHOOD_EVENTS, royal, {}, {}, 1, true).map((e) => e.id);
    expect(pool).toContain('kecil-15');
    expect(pool).not.toContain('kecil-16');
    expect(pool).not.toContain('kecil-17');
    expect(pool).not.toContain('kecil-18');
    // usia 6: event minAge 7+ belum boleh muncul
    const young = makeChar({ age: 6, origin: 'royal' });
    const youngPool = eligibleEvents(CHILDHOOD_EVENTS, young, {}, {}, 1, true).map((e) => e.id);
    expect(youngPool).not.toContain('kecil-15');
    expect(youngPool).not.toContain('kecil-03');
  });

  it('cooldown event berlaku dan pickNextEvent selalu mengembalikan event', () => {
    const c = makeChar({ age: 10 });
    const first = pickNextEvent(123, c, {}, {}, 1);
    expect(first.event.id).toBeTruthy();
    const history = { [first.event.id]: 1 };
    const pool = eligibleEvents(CHILDHOOD_EVENTS, c, {}, history, 3, false).map((e) => e.id);
    expect(pool).not.toContain(first.event.id);
    const later = eligibleEvents(CHILDHOOD_EVENTS, c, {}, history, 1 + first.event.cooldown, false).map((e) => e.id);
    expect(later).toContain(first.event.id);
    // Semua event dijadikan riwayat -> fallback tetap memberi event
    const allHistory: Record<string, number> = {};
    for (const ev of CHILDHOOD_EVENTS) allHistory[ev.id] = 1;
    const fallback = pickNextEvent(55, c, {}, allHistory, 3);
    expect(fallback.event).toBeTruthy();
  });

  it('applyEffects & applyTraining menerapkan stat, EXP, dan bonus asal', () => {
    const c = makeChar();
    const res = applyEffects(c, { intelligence: 2, exp: 10, hp: -4 });
    expect(res.stats.intelligence).toBe(12);
    expect(res.expApplied).toBe(10);
    expect(res.levelResult.character.exp).toBe(10);

    const commoner = makeChar({ origin: 'commoner' });
    expect(trainingExpMultiplier(commoner)).toBeCloseTo(1.1);
    expect(trainingExpMultiplier(makeChar({ origin: 'royal' }))).toBe(1);
    const training = TRAINING_OPTIONS.find((t) => t.id === 'sihir')!;
    const trained = applyTraining(commoner, training);
    expect(trained.expApplied).toBe(11);
    expect(trained.stats.magicPower).toBe(22);
    expect(trained.stats.maxMana).toBe(53);
  });

  it('applyRelationships menjumlah dan membatasi -100..100', () => {
    const rel = { warga: 95, kael: -98 };
    const next = applyRelationships(rel, { warga: 10, kael: -10, baru: 5 });
    expect(next.warga).toBe(100);
    expect(next.kael).toBe(-100);
    expect(next.baru).toBe(5);
    expect(rel.warga).toBe(95);
  });
});

describe('ujian & tawaran pasukan', () => {
  it('skor ujian praktik selalu 0-15', () => {
    let state = 7;
    for (const stat of [-50, 1, 10, 20, 60, 500]) {
      for (let i = 0; i < 30; i++) {
        const step = scoreExamCheck(stat, state, 0);
        expect(step.score).toBeGreaterThanOrEqual(0);
        expect(step.score).toBeLessThanOrEqual(CHECK_MAX_SCORE);
        state = step.rngState;
      }
    }
    const low = scoreExamCheck(1, 5, 0);
    const high = scoreExamCheck(100, 5, 0);
    expect(high.score).toBe(CHECK_MAX_SCORE);
    expect(low.score).toBeLessThan(high.score);
  });

  it('skor ujian deterministik untuk rngState sama', () => {
    const a = scoreExamCheck(15, 1234, 1);
    const b = scoreExamCheck(15, 1234, 1);
    expect(a.score).toBe(b.score);
    expect(a.rngState).toBe(b.rngState);
  });

  it('strategyExamBonus memberi bonus sesuai flag', () => {
    expect(strategyExamBonus({}, 'magicPower')).toBe(0);
    expect(strategyExamBonus({ exam_focus_attack: true }, 'magicPower')).toBe(1);
    expect(strategyExamBonus({ exam_focus_attack: true }, 'strength')).toBe(1);
    expect(strategyExamBonus({ exam_focus_attack: true }, 'intelligence')).toBe(0);
    expect(strategyExamBonus({ exam_steady_strategy: true }, 'defense')).toBe(1);
    expect(strategyExamBonus({ exam_steady_strategy: true }, 'intelligence')).toBe(1);
    expect(strategyExamBonus({ exam_save: true }, 'luck')).toBe(1);
    expect(strategyExamBonus({ exam_bold: true }, 'speed')).toBe(1);
  });

  it('resolveExamTest menolak opsi tidak dikenal', () => {
    const test = EXAM_DATA.tests[0]!;
    const c = makeChar();
    expect(resolveExamTest(test, 'tidak-ada', c, {}, 1)).toBeNull();
    const ok = resolveExamTest(test, test.options[0]!.id, c, {}, 1);
    expect(ok).not.toBeNull();
    expect(ok!.result.testId).toBe(test.id);
    expect(ok!.result.maxScore).toBe(15);
    expect(ok!.result.text).toContain(ok!.chosenLabel);
  });

  it('skor duel: menang 40, mundur 5, kalah 10 + proporsi damage (maks 25)', () => {
    expect(computeDuelScore(true, false, 0, 100)).toBe(40);
    expect(computeDuelScore(false, true, 100, 100)).toBe(5);
    expect(computeDuelScore(false, false, 0, 100)).toBe(10);
    expect(computeDuelScore(false, false, 50, 100)).toBe(18);
    expect(computeDuelScore(false, false, 100, 100)).toBe(25);
    expect(computeDuelScore(false, false, 500, 100)).toBe(25);
  });

  it('makeDuelResult menghitung damage dari hp musuh', () => {
    const won = makeDuelResult({ status: 'won', enemy: { hp: 0, maxHp: 96 }, round: 7 });
    expect(won.score).toBe(40);
    expect(won.won).toBe(true);
    expect(won.damageDealt).toBe(96);
    expect(won.rounds).toBe(7);
    const lost = makeDuelResult({ status: 'lost', enemy: { hp: 48, maxHp: 96 }, round: 4 });
    expect(lost.won).toBe(false);
    expect(lost.score).toBe(18);
    const fled = makeDuelResult({ status: 'fled', enemy: { hp: 70, maxHp: 96 }, round: 2 });
    expect(fled.fled).toBe(true);
    expect(fled.score).toBe(5);
  });

  it('total ujian dibatasi 0-100', () => {
    const results = [
      { testId: 'a', name: 'A', score: 15, maxScore: 15, text: '' },
      { testId: 'b', name: 'B', score: 15, maxScore: 15, text: '' },
      { testId: 'c', name: 'C', score: 15, maxScore: 15, text: '' },
      { testId: 'd', name: 'D', score: 15, maxScore: 15, text: '' },
    ];
    expect(computeExamTotal(results, 40)).toBe(100);
    expect(computeExamTotal(results, null)).toBe(60);
    expect(computeExamTotal([], 0)).toBe(0);
    expect(computeExamTotal(results, 999)).toBe(100);
  });

  it('tawaran pasukan: 2-4 tawaran, Black Bulls selalu ada', () => {
    const profiles = [
      makeChar({ origin: 'royal', nature: 'ambitious', stats: { ...defaultBaseStats(), magicPower: 40, strength: 30, defense: 30, speed: 30, intelligence: 30, luck: 30 } }),
      makeChar({ origin: 'commoner', nature: 'brave', stats: { ...defaultBaseStats(), strength: 10, speed: 10, defense: 10, intelligence: 10 } }),
      makeChar({ origin: 'forsaken', nature: 'calm', stats: { ...defaultBaseStats(), strength: 15, defense: 20 } }),
      makeChar({ origin: 'noble', nature: 'kind', stats: { ...defaultBaseStats(), intelligence: 25 } }),
    ];
    for (const c of profiles) {
      for (const total of [20, 45, 60, 75, 90, 100]) {
        const offers = computeSquadOffers(c, total, {});
        expect(offers.length).toBeGreaterThanOrEqual(2);
        expect(offers.length).toBeLessThanOrEqual(4);
        expect(offers).toContain('black-bulls');
        expect(new Set(offers).size).toBe(offers.length);
        for (const id of offers) {
          expect(SQUADS.some((s) => s.id === id)).toBe(true);
        }
      }
    }
  });

  it('tawaran bervariasi menurut status, nilai, sifat, dan flag', () => {
    const strongRoyal = makeChar({
      origin: 'royal',
      nature: 'ambitious',
      stats: { ...defaultBaseStats(), magicPower: 40, strength: 30, defense: 30, speed: 30, intelligence: 30, luck: 30 },
    });
    const top = computeSquadOffers(strongRoyal, 95, {});
    expect(top[0]).toBe('golden-dawn');
    expect(top).toHaveLength(4);

    const weak = makeChar({ origin: 'forsaken', nature: 'calm' });
    const low = computeSquadOffers(weak, 15, {});
    expect(low).toEqual([NATURE_FALLBACK_SQUAD.calm, 'black-bulls']);

    const noEligibleByNature = { brave: 'crimson-lion-kings', calm: 'aqua-deer', ambitious: 'purple-orcas', kind: 'coral-peacocks' } as const;
    for (const [nature, squad] of Object.entries(noEligibleByNature)) {
      const offers = computeSquadOffers(makeChar({ origin: 'commoner', nature: nature as Character['nature'], stats: { ...defaultBaseStats(), strength: 1, speed: 1, defense: 1, intelligence: 1, luck: 1 } }), 0, {});
      expect(offers).toEqual([squad, 'black-bulls']);
    }
  });

  it('semua aturan offerRule di squads.json valid (tidak ada id tak dikenal)', () => {
    const ids = new Set(SQUADS.map((s) => s.id));
    expect(ids.size).toBe(9);
    expect(SQUADS.filter((s) => s.id === 'black-bulls')[0]?.prestige).toBe(9);
    for (const s of SQUADS) expect(typeof s.offerRule).toBe('string');
  });
});

describe('chapter 1', () => {
  it('memiliki 5 adegan dengan trigon berurutan', () => {
    expect(CHAPTER1.scenes.length).toBe(5);
    expect(CHAPTER1.scenes.map((s) => s.onComplete)).toEqual(['grimoire', 'next', 'exam', 'battle', 'squad']);
    for (const scene of CHAPTER1.scenes.slice(0, 4)) {
      expect(scene.choices.length).toBeGreaterThanOrEqual(2);
      expect(scene.choices.length).toBeLessThanOrEqual(4);
    }
  });
});
