import { describe, expect, it } from 'vitest';
import {
  LEGACY_KEY,
  createMemoryStorage,
  loadLegacy,
  saveLegacy,
} from './storage';
import type { LegacyState } from '../types/game';

describe('arsip warisan bcktk:legacy', () => {
  it('roundtrip mempertahankan seluruh field termasuk rebirth, klan, ras, trait, pasangan, dan anak', () => {
    const legacy: LegacyState = {
      lives: 3,
      bestRank: 'Ksatria Senior',
      totalReputation: 320,
      names: ['Raka', 'Sena', 'Bima'],
      titles: ['Ksatria Senior', 'Veteran Misi'],
      heirlooms: ['Pedang Baja'],
      inheritedYul: 140,
      causeOfDeath: 'usia',
      ageAtDeath: 60,
      chronicleHighlights: ['Tahun 12 · Bulan 3 — Perang'],
      partnerName: 'Mira',
      children: [
        {
          id: 'anak-1',
          name: 'Nara',
          bornYear: 12,
          bonus: { maxHp: 4, maxMana: 2, magicPower: 1, luck: 1 },
          warisan: '+4 HP, +2 Mana',
        },
      ],
      rebirths: 2,
      clanId: 'verlaine',
      raceId: 'elf',
      traits: ['mata-mana', 'tubuh-baja'],
    };
    const storage = createMemoryStorage();
    expect(saveLegacy(storage, legacy)).toBe(true);
    expect(loadLegacy(storage)).toEqual(legacy);
  });

  it('arsip lama tanpa field v17/v18 mendapat default kosong yang aman', () => {
    const storage = createMemoryStorage({
      [LEGACY_KEY]: JSON.stringify({ lives: 1, bestRank: 'Ksatria Junior', totalReputation: 10, names: ['Raka'] }),
    });
    const loaded = loadLegacy(storage);
    expect(loaded.lives).toBe(1);
    expect(loaded.rebirths).toBe(0);
    expect(loaded.clanId).toBeNull();
    expect(loaded.raceId).toBeNull();
    expect(loaded.traits).toEqual([]);
    expect(loaded.children).toBeUndefined();
  });

  it('nilai rebirth/klan/ras/trait yang rusak dibersihkan', () => {
    const storage = createMemoryStorage({
      [LEGACY_KEY]: JSON.stringify({
        lives: 2,
        rebirths: -1,
        clanId: 5,
        raceId: '',
        traits: ['ok', 7, null],
        children: [{ id: 'x' }, { id: 'a', name: 'Nara', bornYear: 1, bonus: { maxHp: 1, maxMana: 1, magicPower: 1, luck: 1 }, warisan: 'x' }],
      }),
    });
    const loaded = loadLegacy(storage);
    expect(loaded.rebirths).toBe(0);
    expect(loaded.clanId).toBeNull();
    expect(loaded.raceId).toBeNull();
    expect(loaded.traits).toEqual(['ok']);
    expect(loaded.children).toHaveLength(1);
  });

  it('arsip rusak atau kosong menghasilkan warisan kosong tanpa melempar', () => {
    expect(loadLegacy(createMemoryStorage()).lives).toBe(0);
    expect(loadLegacy(createMemoryStorage({ [LEGACY_KEY]: '{rusak' })).lives).toBe(0);
    expect(loadLegacy(null).lives).toBe(0);
  });
});
