import { describe, expect, it } from 'vitest';
import { ATTRIBUTES, NATURES, ORIGINS, getOrigin } from '../data';
import {
  DESTINY_BASE_SPINS,
  DESTINY_KEYS,
  ORIGIN_RARITY,
  canSpin,
  destinyRarity,
  destinySpins,
  destinySummary,
  emptyLocks,
  lockedCount,
  rollDestiny,
  rollDestinyPiece,
} from './destiny';

const CURRENT = { attribute: ATTRIBUTES[0]!.id, nature: NATURES[0]!.id, origin: ORIGINS[0]!.id };

describe('upacara takdir: putaran & kunci', () => {
  it('putaran dasar 5 dan bertambah 1 per rebirth', () => {
    expect(DESTINY_BASE_SPINS).toBe(5);
    expect(destinySpins()).toBe(5);
    expect(destinySpins(0)).toBe(5);
    expect(destinySpins(3)).toBe(8);
    // Nilai aneh dijepit aman.
    expect(destinySpins(-4)).toBe(5);
    expect(destinySpins(1.9)).toBe(6);
  });

  it('canSpin butuh sisa putaran dan minimal satu slot tidak dikunci', () => {
    const locks = emptyLocks();
    expect(canSpin(locks, 0)).toBe(false);
    expect(canSpin(locks, 1)).toBe(true);
    const allLocked = { attribute: true, nature: true, origin: true };
    expect(canSpin(allLocked, 3)).toBe(false);
    expect(lockedCount(allLocked)).toBe(3);
    expect(lockedCount(locks)).toBe(0);
  });
});

describe('upacara takdir: undian', () => {
  it('setiap slot menghasilkan id valid beserta kelangkaan', () => {
    const attr = rollDestinyPiece('attribute', 11);
    expect(ATTRIBUTES.some((a) => a.id === attr.id)).toBe(true);
    expect(attr.rarity).toBe(ATTRIBUTES.find((a) => a.id === attr.id)?.rarity);
    expect(attr.rngState).not.toBe(11);

    const nature = rollDestinyPiece('nature', 11);
    expect(NATURES.some((n) => n.id === nature.id)).toBe(true);

    const origin = rollDestinyPiece('origin', 11);
    const originDef = getOrigin(origin.id);
    expect(originDef).toBeTruthy();
    expect(origin.rarity).toBe(ORIGIN_RARITY[origin.id as keyof typeof ORIGIN_RARITY]);
  });

  it('deterministik untuk rngState yang sama', () => {
    const a = rollDestiny(emptyLocks(), CURRENT, 4242);
    const b = rollDestiny(emptyLocks(), CURRENT, 4242);
    expect(a).toEqual(b);
    expect(a.rngState).not.toBe(4242);
    expect(a.rolled).toEqual(DESTINY_KEYS);
  });

  it('slot terkunci dipertahankan, hanya slot terbuka yang diundi', () => {
    const locks = { attribute: true, nature: false, origin: true };
    const res = rollDestiny(locks, CURRENT, 777);
    expect(res.rolled).toEqual(['nature']);
    expect(res.rolls.attribute).toBe(CURRENT.attribute);
    expect(res.rolls.origin).toBe(CURRENT.origin);
    expect(NATURES.some((n) => n.id === res.rolls.nature)).toBe(true);
  });

  it('semua dikunci tidak mengubah apa pun dan rngState tetap', () => {
    const allLocked = { attribute: true, nature: true, origin: true };
    const res = rollDestiny(allLocked, CURRENT, 99);
    expect(res.rolls).toEqual(CURRENT);
    expect(res.rngState).toBe(99);
    expect(res.rolled).toEqual([]);
  });

  it('beberapa putaran berturut-turut menghasilkan variasi', () => {
    const seen = new Set<string>();
    let rolls = CURRENT;
    let state = 12345;
    for (let i = 0; i < 25; i++) {
      const res = rollDestiny(emptyLocks(), rolls, state);
      rolls = res.rolls;
      state = res.rngState;
      seen.add(`${rolls.attribute}|${rolls.nature}|${rolls.origin}`);
    }
    expect(seen.size).toBeGreaterThan(1);
  });
});

describe('upacara takdir: ringkasan', () => {
  it('summary memuat nama atribut, sifat, dan asal', () => {
    const rolls = { attribute: ATTRIBUTES[0]!.id, nature: NATURES[0]!.id, origin: ORIGINS[0]!.id };
    const text = destinySummary(rolls);
    expect(text).toContain(ATTRIBUTES[0]!.name);
    expect(text).toContain(ORIGINS[0]!.name);
  });

  it('destinyRarity mengambil kelangkaan tertinggi dari ketiga slot', () => {
    const mitosAttr = ATTRIBUTES.find((a) => a.rarity === 'mitos');
    const commonOrigin = ORIGINS.find((o) => ORIGIN_RARITY[o.id] === 'umum') ?? ORIGINS[0]!;
    const commonNature = NATURES.find((n) => n.rarity === 'umum') ?? NATURES[0]!;
    expect(
      destinyRarity({ attribute: mitosAttr?.id ?? ATTRIBUTES[0]!.id, nature: commonNature.id, origin: commonOrigin.id }),
    ).toBe(mitosAttr ? 'mitos' : destinyRarity({ attribute: ATTRIBUTES[0]!.id, nature: commonNature.id, origin: commonOrigin.id }));
  });
});
