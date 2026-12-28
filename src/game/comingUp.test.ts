import { describe, expect, it } from 'vitest';
import { getCareer, getPartner, PARTNERS } from '../data';
import type { CharacterInput, GameState } from '../types/game';
import { OLD_AGE_LIMIT } from './actions';
import {
  comingUpList,
  featuredMilestone,
  yearsUntilOldAge,
  type ComingUpMilestone,
} from './comingUp';
import { createNewGame } from './reducer';
import { emptyRomance, MAX_CHILDREN, MAX_CHILD_TRAINING } from './romance';

const INPUT: CharacterInput = {
  name: 'Arka',
  gender: 'male',
  appearance: { hairColor: '#2b1846', skinColor: '#e8c39e', eyeColor: '#4a2b74', hairStyle: 'short' },
  nature: 'brave',
  origin: 'commoner',
  attribute: 'fire',
};

function ready(overrides: Partial<GameState> = {}, character: Partial<GameState['character']> = {}, actions: Partial<GameState['actions']> = {}): GameState {
  const base = createNewGame(INPUT, 11, '2026-01-01T00:00:00.000Z');
  return {
    ...base,
    ...overrides,
    phase: 'dashboard',
    character: { ...base.character, age: 20, level: 5, exp: 100, rank: 'Junior Kelas 5', squad: 'black-bulls', ...character },
    actions: { ...base.actions, year: 3, ...actions },
  };
}

function byId(list: ComingUpMilestone[], id: string): ComingUpMilestone | undefined {
  return list.find((item) => item.id === id);
}

describe('COMING UP — daftar milestone (Tahap 20)', () => {
  it('pemain baru di dashboard mendapat milestone pangkat, level, keluarga, karier, dan warisan', () => {
    const list = comingUpList(ready());
    expect(list.map((m) => m.id)).toEqual(['rank', 'level', 'family', 'career', 'legacy']);
    const rank = byId(list, 'rank')!;
    expect(rank.title).toBe('Naik ke Junior Kelas 4');
    expect(rank.progress).toBeGreaterThanOrEqual(0);
    expect(rank.progress).toBeLessThanOrEqual(1);
    expect(rank.progressLabel).toMatch(/^\d+%$/);
    expect(byId(list, 'career')!.progressLabel).toBe('Belum dimulai');
    expect(byId(list, 'family')!.title).toBe('Menemukan belahan jiwa');
    for (const m of list) {
      expect(m.progress).toBeGreaterThanOrEqual(0);
      expect(m.progress).toBeLessThanOrEqual(1);
      expect(m.detail.length).toBeGreaterThan(10);
    }
  });

  it('pangkat dan level mengikuti progres nyata pemain', () => {
    const state = ready({}, { level: 5, exp: 200, rank: 'Junior Kelas 5' }, { missionsDone: 3 });
    const list = comingUpList(state);
    expect(byId(list, 'level')!.title).toBe('Level 6');
    expect(byId(list, 'level')!.progressLabel).toBe(`${Math.round((200 / 559) * 100)}%`);
    expect(byId(list, 'rank')!.progress).toBeGreaterThan(0);
  });

  it('pasangan: mendekati kandidat lalu menuju pernikahan', () => {
    const approaching = ready({
      romance: {
        ...emptyRomance(),
        courtship: { noelle: { affinity: 30, trust: 18, met: true, lastYear: 2 } },
      },
    });
    const family1 = byId(comingUpList(approaching), 'family')!;
    expect(family1.title).toBe(`Mendekati ${getPartner('noelle')!.name}`);
    expect(family1.progressLabel).toBe('30%');

    const partner = PARTNERS[0]!;
    const coupled = ready({
      romance: {
        ...emptyRomance(),
        partnerId: partner.id,
        partnerSince: 2,
        courtship: {
          [partner.id]: {
            affinity: partner.syarat.minAffinity,
            trust: Math.max(0, partner.syarat.minTrust - 10),
            met: true,
            lastYear: 2,
          },
        },
      },
    });
    const family2 = byId(comingUpList(coupled), 'family')!;
    expect(family2.title).toBe(`Menikahi ${partner.name}`);
    expect(family2.progress).toBeGreaterThan(0);
    expect(family2.progress).toBeLessThan(1);
    expect(family2.detail).toContain('Kedekatan');
  });

  it('setelah menikah: anak pertama, latihan anak, lalu tambah anggota keluarga', () => {
    const partner = PARTNERS[0]!;
    const marriedBase = ready(
      {
        romance: {
          ...emptyRomance(),
          partnerId: partner.id,
          partnerSince: 2,
          marriedYear: 3,
          courtship: {
            [partner.id]: { affinity: 100, trust: 100, met: true, lastYear: 3 },
          },
        },
      },
      { age: 24 },
    );
    expect(byId(comingUpList(marriedBase), 'family')!.title).toBe('Memiliki anak pertama');

    const child = {
      id: 'anak-1',
      name: 'Lumi',
      bornYear: 3,
      bonus: { maxHp: 4, maxMana: 2, magicPower: 2, luck: 2 },
      warisan: 'Sihir ringan',
      latihan: 2,
      latihanTahun: 3,
      sifat: 'ceria',
    };
    const training = { ...marriedBase, romance: { ...marriedBase.romance!, children: [child] } };
    const fam = byId(comingUpList(training), 'family')!;
    expect(fam.title).toBe('Melatih Lumi');
    expect(fam.progressLabel).toBe(`${Math.round((2 / MAX_CHILD_TRAINING) * 100)}%`);

    const full = {
      ...marriedBase,
      romance: {
        ...marriedBase.romance!,
        children: Array.from({ length: MAX_CHILDREN }, (_, i) => ({
          ...child,
          id: `anak-${i}`,
          name: `Anak ${i + 1}`,
          latihan: MAX_CHILD_TRAINING,
        })),
      },
    };
    expect(byId(comingUpList(full), 'family')).toBeUndefined();
  });

  it('karier yang sudah diambil menampilkan target kenaikan gaji karier itu', () => {
    const def = getCareer('perwira') ?? getCareer('guru') ?? null;
    if (!def) return;
    const state = ready({}, {}, { careerId: def.id });
    const career = byId(comingUpList(state), 'career')!;
    expect(career.title).toContain(def.name);
    expect(career.progress).toBeGreaterThan(0);
  });

  it('pemain puncak: pangkat Wizard King & level 60 hilang, featured menonjolkan warisan', () => {
    const state = ready(
      {},
      { level: 60, exp: 0, rank: 'Wizard King', age: 59, stats: { ...ready().character.stats, reputation: 999 } },
      { missionsDone: 99, careerId: null },
    );
    const list = comingUpList(state);
    expect(byId(list, 'rank')).toBeUndefined();
    expect(byId(list, 'level')).toBeUndefined();
    const featured = featuredMilestone(state)!;
    expect(featured.id).toBe('legacy');
    expect(featured.progressLabel).toBe(`${Math.round((59 / OLD_AGE_LIMIT) * 100)}%`);
    expect(yearsUntilOldAge(state)).toBe(OLD_AGE_LIMIT - 59);
  });
});
