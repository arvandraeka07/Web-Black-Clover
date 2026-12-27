import { describe, expect, it } from 'vitest';
import { CLANS, RACES, TRAITS, getClan, getRace, getTrait } from '../data';
import type { CharacterInput, LegacyState } from '../types/game';
import { emptyLegacy } from './legacy';
import { createNewGame, gameReducer } from './reducer';
import {
  REBIRTH_MIN_LIVES,
  applyRebirth,
  availableTraits,
  canRebirth,
  hasTrait,
  lineageEffects,
  legacyTotalEffects,
  rebirthCount,
  rebirthEffectLabels,
  rebirthEffects,
  rebirthLabel,
  rebirthStatEffects,
  rollTrait,
  traitEffects,
} from './rebirth';

function base(overrides: Partial<LegacyState> = {}): LegacyState {
  return { ...emptyLegacy(), ...overrides };
}

describe('rebirth: syarat & penghitung', () => {
  it('belum boleh rebirth sebelum satu kehidupan selesai', () => {
    expect(canRebirth(undefined)).toBe(false);
    expect(canRebirth(emptyLegacy())).toBe(false);
    expect(canRebirth(base({ lives: REBIRTH_MIN_LIVES }))).toBe(true);
    expect(canRebirth(base({ lives: 5 }))).toBe(true);
  });

  it('rebirthCount aman untuk warisan lama tanpa field rebirths', () => {
    expect(rebirthCount(undefined)).toBe(0);
    expect(rebirthCount(emptyLegacy())).toBe(0);
    expect(rebirthCount(base({ rebirths: 3 }))).toBe(3);
    expect(rebirthCount(base({ rebirths: -2 }))).toBe(0);
  });
});

describe('rebirth: efek klan, ras, dan trait', () => {
  it('warisan kosong tidak memberi efek apa pun', () => {
    expect(rebirthEffects(emptyLegacy())).toEqual({});
    expect(rebirthStatEffects(emptyLegacy())).toEqual({});
    expect(rebirthEffectLabels(emptyLegacy())).toEqual([]);
  });

  it('klan memberi efek statistiknya', () => {
    const clan = CLANS[0]!;
    const effects = lineageEffects(base({ clanId: clan.id }));
    expect(effects).toEqual(clan.effects);
  });

  it('ras menerapkan bonus lalu penalti', () => {
    const raksasa = RACES.find((r) => r.id === 'raksasa')!;
    const effects = lineageEffects(base({ raceId: raksasa.id }));
    // maxHp 16 dari bonus, maxMana -6 dari penalti.
    expect(effects.maxHp).toBe(16);
    expect(effects.maxMana).toBe(-6);
  });

  it('klan dan ras digabung, trait menumpuk di atasnya', () => {
    const clan = getClan('verlaine')!;
    const race = getRace('elf')!;
    const trait = getTrait('mata-mana')!;
    const legacy = base({ clanId: clan.id, raceId: race.id, traits: [trait.id, trait.id] });
    const effects = rebirthEffects(legacy);
    const expectedMana = (clan.effects.maxMana ?? 0) + (race.effects.maxMana ?? 0) + (trait.effects.maxMana ?? 0) * 2;
    expect(effects.maxMana).toBe(expectedMana);
    expect(traitEffects(legacy).maxMana).toBe((trait.effects.maxMana ?? 0) * 2);
  });

  it('efek statistik rebirth tidak memuat EXP', () => {
    const legacy = base({ clanId: CLANS[0]!.id, traits: [TRAITS[0]!.id] });
    expect(rebirthStatEffects(legacy).exp).toBeUndefined();
  });

  it('id klan/ras yang tidak dikenal diabaikan tanpa melempar', () => {
    expect(lineageEffects(base({ clanId: 'tidak-ada', raceId: 'juga-tidak-ada' }))).toEqual({});
  });
});

describe('rebirth: undian trait', () => {
  it('hasTrait dan availableTraits mengecualikan trait yang sudah dimiliki', () => {
    const legacy = base({ traits: ['mata-mana'] });
    expect(hasTrait(legacy, 'mata-mana')).toBe(true);
    expect(availableTraits(legacy).some((t) => t.id === 'mata-mana')).toBe(false);
    expect(availableTraits(legacy).length).toBe(TRAITS.length - 1);
  });

  it('bila semua trait sudah dimiliki, undian boleh mengulang', () => {
    const legacy = base({ traits: TRAITS.map((t) => t.id) });
    expect(availableTraits(legacy).length).toBe(TRAITS.length);
  });

  it('rollTrait deterministik untuk seed yang sama dan trait selalu valid', () => {
    const a = rollTrait(emptyLegacy(), 1234);
    const b = rollTrait(emptyLegacy(), 1234);
    expect(a.trait.id).toBe(b.trait.id);
    expect(a.rngState).toBe(b.rngState);
    expect(TRAITS.some((t) => t.id === a.trait.id)).toBe(true);
    expect(a.rngState).not.toBe(1234);
  });

  it('rollTrait menghasilkan sebaran yang memakai lebih dari satu trait', () => {
    const seen = new Set<string>();
    let state = 99;
    for (let i = 0; i < 40; i++) {
      const rolled = rollTrait(emptyLegacy(), state);
      seen.add(rolled.trait.id);
      state = rolled.rngState;
    }
    expect(seen.size).toBeGreaterThan(1);
  });
});

describe('rebirth: applyRebirth', () => {
  it('menyimpan klan, ras, trait, dan menaikkan penghitung', () => {
    const legacy = base({ lives: 2 });
    const res = applyRebirth(legacy, { clanId: 'verlaine', raceId: 'elf' }, 777);
    expect(res.legacy.clanId).toBe('verlaine');
    expect(res.legacy.raceId).toBe('elf');
    expect(res.legacy.rebirths).toBe(1);
    expect(res.legacy.traits).toHaveLength(1);
    expect(res.legacy.traits?.[0]).toBe(res.traitId);
    expect(res.legacy.lives).toBe(2);
    expect(res.rngState).not.toBe(777);
  });

  it('rebirth berikutnya menumpuk trait dan mengganti klan/ras', () => {
    const first = applyRebirth(base({ lives: 1 }), { clanId: 'verlaine', raceId: 'manusia' }, 5);
    const second = applyRebirth(first.legacy, { clanId: 'draven', raceId: 'raksasa' }, first.rngState);
    expect(second.legacy.rebirths).toBe(2);
    expect(second.legacy.traits).toHaveLength(2);
    expect(second.legacy.clanId).toBe('draven');
    expect(second.legacy.raceId).toBe('raksasa');
  });

  it('tanpa batas jumlah rebirth', () => {
    let legacy = base({ lives: 1 });
    let state = 42;
    for (let i = 1; i <= 12; i++) {
      const res = applyRebirth(legacy, { clanId: CLANS[i % CLANS.length]!.id, raceId: RACES[i % RACES.length]!.id }, state);
      legacy = res.legacy;
      state = res.rngState;
      expect(legacy.rebirths).toBe(i);
    }
    expect(legacy.traits).toHaveLength(12);
  });

  it('id klan/ras tidak dikenal diganti klan/ras pertama', () => {
    const res = applyRebirth(base({ lives: 1 }), { clanId: 'x', raceId: 'y' }, 1);
    expect(res.legacy.clanId).toBe(CLANS[0]!.id);
    expect(res.legacy.raceId).toBe(RACES[0]!.id);
  });

  it('bekerja pada warisan undefined', () => {
    const res = applyRebirth(undefined, { clanId: 'lux', raceId: 'elf' }, 3);
    expect(res.legacy.lives).toBe(0);
    expect(res.legacy.rebirths).toBe(1);
    expect(res.legacy.clanId).toBe('lux');
  });
});

describe('rebirth: integrasi karakter baru & reducer', () => {
  const INPUT: CharacterInput = {
    name: 'Arka',
    gender: 'male',
    appearance: { hairColor: '#3b2a1e', skinColor: '#e8c39e', eyeColor: '#2f8f74', hairStyle: 'short' },
    nature: 'brave',
    origin: 'commoner',
    attribute: 'fire',
  };

  it('bonus klan, ras, dan trait masuk ke statistik karakter baru tanpa menghapus warisan lama', () => {
    const plain = createNewGame(INPUT, 31, '2026-03-01T00:00:00.000Z', emptyLegacy());
    const legacy = base({ lives: 1, clanId: 'verlaine', raceId: 'elf', traits: ['mata-mana'], rebirths: 1 });
    const reborn = createNewGame(INPUT, 31, '2026-03-01T00:00:00.000Z', legacy);
    // Warisan (lives 1): magicPower +1, luck +1, maxHp +6, maxMana +3.
    // Klan Verlaine: magicPower +2, maxMana +8 | Elf: maxMana +12, magicPower +3, speed +2 | Mata Mana: maxMana +4, intelligence +2.
    expect(reborn.character.stats.maxMana).toBe(plain.character.stats.maxMana + 3 + 8 + 12 + 4);
    expect(reborn.character.stats.magicPower).toBe(plain.character.stats.magicPower + 1 + 2 + 3);
    // Verlaine speed +1, Elf speed +2, Elf penalti maxHp -4 (warisan +6 → total +2).
    expect(reborn.character.stats.speed).toBe(plain.character.stats.speed + 1 + 2);
    expect(reborn.character.stats.intelligence).toBe(plain.character.stats.intelligence + 2);
    expect(reborn.character.stats.maxHp).toBe(plain.character.stats.maxHp + 6 - 4);
  });

  it('legacyTotalEffects menjumlahkan warisan lama dan rebirth tanpa saling menimpa', () => {
    const legacy = base({ lives: 2, clanId: 'verlaine', raceId: 'elf', traits: ['mata-mana'], rebirths: 1 });
    const total = legacyTotalEffects(legacy);
    expect(total.maxMana).toBe(2 * 3 + 8 + 12 + 4);
    expect(total.magicPower).toBe(2 + 2 + 3);
    expect(total.maxHp).toBe(2 * 6 - 4);
    expect(total.luck).toBe(2);
    expect(total.speed).toBe(3);
  });

  it('penalti ras mengurangi statistik generasi baru', () => {
    const plain = createNewGame(INPUT, 31, '2026-03-01T00:00:00.000Z', emptyLegacy());
    const raksasa = createNewGame(
      INPUT,
      31,
      '2026-03-01T00:00:00.000Z',
      base({ lives: 1, raceId: 'raksasa', rebirths: 1 }),
    );
    expect(raksasa.character.stats.maxHp).toBe(plain.character.stats.maxHp + 6 + 16);
    // Warisan lives 1 (+3 Mana) lalu penalti Raksasa (-6) → selisih -3.
    expect(raksasa.character.stats.maxMana).toBe(plain.character.stats.maxMana + 3 - 6);
  });

  it('reducer: REBIRTH_APPLY hanya berlaku di fase rebirth, REBIRTH_SKIP langsung ke create', () => {
    const start = createNewGame(INPUT, 9, '2026-03-01T00:00:00.000Z', emptyLegacy());
    expect(gameReducer(start, { type: 'REBIRTH_APPLY', clanId: 'lux', raceId: 'elf' })).toBe(start);
    expect(gameReducer(start, { type: 'REBIRTH_SKIP' })).toBe(start);

    const waiting = { ...start, phase: 'rebirth' as const };
    const skipped = gameReducer(waiting, { type: 'REBIRTH_SKIP' });
    expect(skipped.phase).toBe('create');
    expect(skipped.legacy.rebirths).toBe(0);
    expect(skipped.legacy.clanId).toBeNull();

    const applied = gameReducer(waiting, { type: 'REBIRTH_APPLY', clanId: 'lux', raceId: 'elf' });
    expect(applied.phase).toBe('rebirth');
    expect(applied.legacy.rebirths).toBe(1);
    expect(applied.legacy.traits).toHaveLength(1);
    expect(gameReducer(applied, { type: 'REBIRTH_CONFIRM' }).phase).toBe('create');
  });
});

describe('rebirth: label tampilan', () => {
  it('label kosong tanpa rebirth', () => {
    expect(rebirthLabel(emptyLegacy())).toBe('Belum ada rebirth');
  });

  it('label memuat nama klan, ras, dan trait', () => {
    const legacy = base({ clanId: 'lux', raceId: 'elf', traits: ['mata-mana'] });
    const label = rebirthLabel(legacy);
    expect(label).toContain('Klan Lux');
    expect(label).toContain('Elf');
    expect(label).toContain('Mata Mana');
  });

  it('label efek memuat tanda positif dan negatif', () => {
    const legacy = base({ raceId: 'raksasa' });
    const labels = rebirthEffectLabels(legacy);
    expect(labels).toContain('Max HP +16');
    expect(labels).toContain('Max Mana -6');
  });
});
