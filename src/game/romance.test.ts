import { describe, expect, it } from 'vitest';
import { PARTNERS, getPartner } from '../data';
import type { CharacterInput, GameState } from '../types/game';
import { endYear } from './actions';
import { legacyBonus, legacyFromState } from './legacy';
import { createNewGame } from './reducer';
import {
  CHILD_MIN_AGE,
  CHILD_NAME_MAX,
  COURTSHIP_AP_COST,
  MARRIAGE_MIN_AGE,
  MARRY_AP_COST,
  MAX_CHILD_TRAINING,
  MAX_CHILDREN,
  ROMANCE_MAX,
  childBonus,
  childBonusLabel,
  childNameError,
  childTrainLockReason,
  choosePartner,
  courtPartner,
  courtshipLockReason,
  courtshipOf,
  emptyRomance,
  haveChild,
  isMarried,
  marriageLockReason,
  marryPartner,
  partnerLockReason,
  romancePartner,
  romanceYearlyHappiness,
  sanitizeChildName,
  trainChild,
} from './romance';

const INPUT: CharacterInput = {
  name: 'Arka',
  gender: 'male',
  appearance: { hairColor: '#2b1846', skinColor: '#e8c39e', eyeColor: '#4a2b74', hairStyle: 'short' },
  nature: 'brave',
  origin: 'commoner',
  attribute: 'fire',
};

const PARTNER_ID = 'noelle';

function ready(
  overrides: Partial<GameState['actions']> = {},
  character: Partial<GameState['character']> = {},
  romance = emptyRomance(),
): GameState {
  const base = createNewGame(INPUT, 9, '2026-01-01T00:00:00.000Z');
  return {
    ...base,
    phase: 'dashboard',
    romance,
    character: { ...base.character, age: 20, level: 5, ...character },
    actions: { ...base.actions, ap: 12, apMax: 12, year: 3, ...overrides },
    world: { ...base.world, locationId: 'hage' },
  };
}

/** Indeks entri jurnal terakhir (pengganti Array.prototype.at). */
function journalIndex(s: GameState): number {
  return Math.max(0, s.journal.length - 1);
}

/** Pasangan resmi yang siap menikah. */
function coupled(overrides: Partial<GameState['actions']> = {}, age = 20): GameState {
  return ready(overrides, { age }, {
    ...emptyRomance(),
    partnerId: PARTNER_ID,
    partnerSince: 2,
    courtship: { [PARTNER_ID]: { affinity: 60, trust: 60, met: true, lastYear: 2 } },
  });
}

/** Pasangan resmi yang sudah menikah. */
function married(overrides: Partial<GameState['actions']> = {}, age = 22): GameState {
  const base = coupled(overrides, age);
  return { ...base, romance: { ...base.romance, marriedYear: 3 } };
}

describe('Data kandidat pasangan (Tahap 16)', () => {
  it('delapan kandidat unik dengan syarat dan warisan anak yang valid', () => {
    expect(PARTNERS).toHaveLength(8);
    expect(new Set(PARTNERS.map((p) => p.id)).size).toBe(PARTNERS.length);
    for (const def of PARTNERS) {
      expect(getPartner(def.id)).toBe(def);
      expect(def.name.length).toBeGreaterThan(0);
      expect(def.lokasi.length).toBeGreaterThan(0);
      expect(def.syarat.minAge).toBeGreaterThanOrEqual(18);
      expect(def.syarat.minAffinity).toBeGreaterThan(0);
      expect(def.syarat.minAffinity).toBeLessThanOrEqual(ROMANCE_MAX);
      expect(def.syarat.minTrust).toBeGreaterThan(0);
      expect(def.syarat.minTrust).toBeLessThanOrEqual(ROMANCE_MAX);
      const bonus = childBonus(def, 0);
      expect(bonus.maxHp + bonus.maxMana + bonus.magicPower + bonus.luck).toBeGreaterThan(0);
    }
  });
});

describe('Kemajuan romansa', () => {
  it('state awal tanpa pasangan dan pendekatan default nol', () => {
    const s = ready();
    expect(s.romance.partnerId).toBeNull();
    expect(isMarried(s)).toBe(false);
    expect(courtshipOf(s, PARTNER_ID)).toEqual({ affinity: 0, trust: 0, met: false, lastYear: null });
  });

  it('mendekati kandidat memotong AP, menaikkan kedekatan, dan mencatat jurnal', () => {
    const s = ready();
    const after = courtPartner(s, PARTNER_ID);
    expect(after.actions.ap).toBe(s.actions.ap - COURTSHIP_AP_COST);
    const entry = courtshipOf(after, PARTNER_ID);
    expect(entry.met).toBe(true);
    expect(entry.affinity).toBeGreaterThan(0);
    expect(entry.trust).toBeGreaterThan(0);
    expect(entry.lastYear).toBe(s.actions.year);
    expect(after.journal[journalIndex(after)]?.yang).toBe('Romansa');
    expect(after.actions.happiness).toBeGreaterThanOrEqual(s.actions.happiness);
    // Hanya sekali per tahun.
    expect(courtshipLockReason(after, PARTNER_ID)).toMatch(/tahun ini/);
    expect(courtPartner(after, PARTNER_ID)).toBe(after);
  });

  it('kandidat hanya bisa didekati di lokasinya', () => {
    const s = ready();
    const far = { ...s, world: { ...s.world, locationId: 'istana-spade' } };
    expect(getPartner(PARTNER_ID)!.lokasi.includes('istana-spade')).toBe(false);
    expect(courtshipLockReason(far, PARTNER_ID)).toMatch(/lokasi lain/);
  });

  it('menolak pendekatan saat AP habis atau di luar fase kehidupan', () => {
    expect(courtshipLockReason(ready({ ap: 0 }), PARTNER_ID)).toMatch(/AP/);
    expect(courtshipLockReason({ ...ready(), phase: 'story' }, PARTNER_ID)).toMatch(/fase kehidupan/);
    expect(courtshipLockReason(ready(), 'tidak-ada')).toMatch(/tidak dikenal/);
  });

  it('kedekatan dijepit di batas atas dan sifat yang disukai memberi tambahan', () => {
    const maxed = ready({}, {}, {
      ...emptyRomance(),
      courtship: { [PARTNER_ID]: { affinity: ROMANCE_MAX, trust: ROMANCE_MAX, met: true, lastYear: null } },
    });
    expect(courtPartner(maxed, PARTNER_ID)).toBe(maxed);

    const lovable = ready();
    const disliked = { ...lovable, character: { ...lovable.character, nature: 'ambitious' as const } };
    const gainLove = courtshipOf(courtPartner(lovable, PARTNER_ID), PARTNER_ID).affinity;
    const gainDislike = courtshipOf(courtPartner(disliked, PARTNER_ID), PARTNER_ID).affinity;
    expect(gainLove).toBeGreaterThan(gainDislike);
  });
});

describe('Menjadi pasangan dan menikah', () => {
  it('butuh usia, kedekatan, dan kepercayaan sesuai syarat kandidat', () => {
    const def = getPartner(PARTNER_ID)!;
    expect(partnerLockReason(ready({}, { age: 15 }), PARTNER_ID)).toMatch(/usia/);

    const cold = ready({}, {}, {
      ...emptyRomance(),
      courtship: { [PARTNER_ID]: { affinity: def.syarat.minAffinity - 1, trust: 99, met: true, lastYear: 1 } },
    });
    expect(partnerLockReason(cold, PARTNER_ID)).toMatch(/Kedekatan/);

    const distrusted = ready({}, {}, {
      ...emptyRomance(),
      courtship: { [PARTNER_ID]: { affinity: 99, trust: def.syarat.minTrust - 1, met: true, lastYear: 1 } },
    });
    expect(partnerLockReason(distrusted, PARTNER_ID)).toMatch(/Kepercayaan/);
  });

  it('resmi berpasangan saat syarat terpenuhi, dan hanya satu pasangan', () => {
    const def = getPartner(PARTNER_ID)!;
    const s = ready({}, { age: Math.max(18, def.syarat.minAge) }, {
      ...emptyRomance(),
      courtship: {
        [PARTNER_ID]: { affinity: def.syarat.minAffinity, trust: def.syarat.minTrust, met: true, lastYear: 1 },
      },
    });
    expect(partnerLockReason(s, PARTNER_ID)).toBeNull();
    const after = choosePartner(s, PARTNER_ID);
    expect(after.romance.partnerId).toBe(PARTNER_ID);
    expect(after.romance.partnerSince).toBe(s.actions.year);
    expect(romancePartner(after)?.name).toBe(def.name);
    expect(after.romance.children).toEqual([]);
    expect(after.journal[journalIndex(after)]?.judul).toContain(def.name);

    const second = PARTNERS.find((p) => p.id !== PARTNER_ID)!;
    expect(partnerLockReason(after, second.id)).toMatch(/sudah berpasangan/);
  });

  it('menikah memotong AP, menaikkan reputasi, dan hanya sekali', () => {
    const s = coupled();
    expect(marriageLockReason(s)).toBeNull();
    const after = marryPartner(s);
    expect(after.romance.marriedYear).toBe(s.actions.year);
    expect(after.actions.ap).toBe(s.actions.ap - MARRY_AP_COST);
    expect(after.character.stats.reputation).toBe(s.character.stats.reputation + 2);
    expect(after.journal[journalIndex(after)]?.judul).toContain('Menikah');
    expect(marriageLockReason(after)).toMatch(/sudah menikah/);
    expect(marryPartner(after)).toBe(after);
  });

  it('menikah ditolak tanpa pasangan atau di bawah usia minimum', () => {
    expect(marriageLockReason(ready())).toMatch(/Belum ada pasangan/);
    expect(marriageLockReason(coupled({}, MARRIAGE_MIN_AGE - 1))).toMatch(/usia minimal/);
    expect(marriageLockReason(coupled({ ap: 0 }))).toMatch(/AP/);
  });
});

describe('Anak dan latihan', () => {
  it('nama anak: fallback deterministik dan validasi input pemain', () => {
    const fallback = sanitizeChildName('', PARTNER_ID, 0);
    expect(fallback.length).toBeGreaterThan(0);
    expect(sanitizeChildName('   ', PARTNER_ID, 0)).toBe(fallback);
    expect(sanitizeChildName('  Arka   Jr  ', PARTNER_ID, 0)).toBe('Arka Jr');
    expect(sanitizeChildName('X'.repeat(40), PARTNER_ID, 0)).toHaveLength(CHILD_NAME_MAX);

    expect(childNameError(undefined)).toBeNull();
    expect(childNameError('')).toBeNull();
    expect(childNameError('Arka')).toBeNull();
    expect(childNameError('A'.repeat(CHILD_NAME_MAX))).toBeNull();
    expect(childNameError('A'.repeat(CHILD_NAME_MAX + 1))).not.toBeNull();
    expect(childNameError('<script>')).not.toBeNull();
  });

  it('anak hanya bisa lahir setelah menikah dan tanpa AP tidak ada anak', () => {
    const single = ready();
    expect(haveChild(single)).toBe(single);
    const noAp = married({ ap: 0 });
    expect(haveChild(noAp)).toBe(noAp);
    expect(childTrainLockReason(ready(), 0)).toMatch(/tidak dikenal/);
  });

  it('anak lahir dengan nama pemain, warisan pasangan, dan jurnal', () => {
    const s = married();
    const after = haveChild(s, 'Sena');
    expect(after.romance.children).toHaveLength(1);
    const child = after.romance.children[0]!;
    expect(child.name).toBe('Sena');
    expect(child.bornYear).toBe(s.actions.year);
    expect(child.latihan).toBe(0);
    expect(child.latihanTahun).toBeNull();
    expect(child.warisan.length).toBeGreaterThan(0);
    expect(child.bonus).toEqual(childBonus(getPartner(PARTNER_ID)!, 0));
    expect(after.actions.ap).toBe(s.actions.ap - 1);
    expect(after.journal[journalIndex(after)]?.judul).toContain('Sena');
  });

  it('batas lima anak dihormati', () => {
    let s = married();
    for (let i = 0; i < MAX_CHILDREN; i++) s = haveChild(s, `Anak${i}`);
    expect(s.romance.children).toHaveLength(MAX_CHILDREN);
    const blocked = haveChild(s, 'Terlambat');
    expect(blocked).toBe(s);
    expect(blocked.romance.children).toHaveLength(MAX_CHILDREN);
  });

  it('anak ditolak bila belum menikah atau masih terlalu muda', () => {
    const single = coupled();
    expect(haveChild(single)).toBe(single);
    const young = married({}, CHILD_MIN_AGE - 1);
    expect(haveChild(young)).toBe(young);
  });

  it('latihan anak menambah warisan, sekali per tahun, maksimal lima kali', () => {
    const s = haveChild(married(), 'Kira');
    const after = trainChild(s, 0);
    const child = after.romance.children[0]!;
    expect(child.latihan).toBe(1);
    expect(child.latihanTahun).toBe(s.actions.year);
    expect(child.bonus.maxHp + child.bonus.maxMana + child.bonus.magicPower + child.bonus.luck).toBeGreaterThan(
      s.romance.children[0]!.bonus.maxHp + s.romance.children[0]!.bonus.maxMana + s.romance.children[0]!.bonus.magicPower + s.romance.children[0]!.bonus.luck,
    );
    expect(after.actions.ap).toBe(s.actions.ap - 1);
    expect(childTrainLockReason(after, 0)).toMatch(/tahun ini/);

    let next = after;
    for (let i = 1; i < MAX_CHILD_TRAINING; i++) {
      next = trainChild({ ...next, actions: { ...next.actions, year: next.actions.year + 1, ap: 12 } }, 0);
    }
    expect(next.romance.children[0]!.latihan).toBe(MAX_CHILD_TRAINING);
    expect(childTrainLockReason(next, 0)).toMatch(/batas latihan/);
    expect(trainChild(next, 0)).toBe(next);
    expect(childTrainLockReason(next, 5)).toMatch(/tidak dikenal/);
  });

  it('ringkasan warisan anak untuk chip UI', () => {
    expect(childBonusLabel({ maxHp: 0, maxMana: 0, magicPower: 0, luck: 0 })).toMatch(/Belum ada/);
    expect(childBonusLabel({ maxHp: 2, maxMana: 1, magicPower: 1, luck: 1 })).toBe('+2 HP, +1 Mana, +1 Magic, +1 Luck');
  });
});

describe('Efek tahunan dan warisan keluarga', () => {
  it('pasangan menambah kebahagiaan tahunan; akhiri tahun memberi EXP dan mereset latihan', () => {
    const s = haveChild(married(), 'Navi');
    expect(romanceYearlyHappiness(s)).toBeGreaterThan(0);
    const trained = trainChild(s, 0);
    expect(trained.romance.children[0]!.latihanTahun).toBe(trained.actions.year);
    const next = endYear(trained);
    if (next.phase === 'dashboard') {
      expect(next.actions.year).toBe(trained.actions.year + 1);
      expect(next.actions.happiness).toBeGreaterThan(0);
      expect(next.romance.children[0]!.latihanTahun).toBeNull();
      expect(next.character.exp).toBeGreaterThanOrEqual(trained.character.exp);
    }
  });

  it('tanpa pasangan tidak ada bonus tahunan', () => {
    expect(romanceYearlyHappiness(ready())).toBe(0);
  });

  it('warisan anak dibawa ke generasi berikutnya lewat legacyBonus', () => {
    const s = haveChild(haveChild(married(), 'Sena'), 'Kira');
    const trained = trainChild(s, 0);
    const legacy = legacyFromState(trained, 'pensiun');
    expect(legacy.partnerName).toBe(getPartner(PARTNER_ID)!.name);
    expect(legacy.children).toHaveLength(2);
    const base = legacyBonus({ ...s.legacy, children: undefined, lives: 0, bestRank: s.legacy.bestRank });
    const withKids = legacyBonus(legacy);
    expect(withKids.maxHp).toBeGreaterThanOrEqual(base.maxHp);
    expect(withKids.maxMana).toBeGreaterThanOrEqual(base.maxMana);
    expect(withKids.magicPower).toBeGreaterThanOrEqual(base.magicPower);
  });
});

