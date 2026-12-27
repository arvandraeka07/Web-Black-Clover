import { describe, expect, it } from 'vitest';
import { CAREERS, getCareer } from '../data';
import type { CharacterInput, GameState } from '../types/game';
import { createNewGame, gameReducer } from './reducer';
import {
  careerLemburEffects,
  careerLockReason,
  careerSalary,
  careerSyaratChecklist,
  chooseCareer,
  doOvertime,
  overtimeLockReason,
} from './career';
import { endYear } from './actions';
import { rankName } from './ranks';

const INPUT: CharacterInput = {
  name: 'Arka',
  gender: 'male',
  appearance: { hairColor: '#2b1846', skinColor: '#e8c39e', eyeColor: '#4a2b74', hairStyle: 'short' },
  nature: 'brave',
  origin: 'commoner',
  attribute: 'fire',
};

function ready(overrides: Partial<GameState['actions']> = {}, character: Partial<GameState['character']> = {}): GameState {
  const base = createNewGame(INPUT, 5, '2026-01-01T00:00:00.000Z');
  return {
    ...base,
    phase: 'dashboard',
    character: {
      ...base.character,
      age: 16,
      level: 3,
      squad: 'black-bulls',
      rank: rankName(1),
      stats: {
        ...base.character.stats,
        intelligence: 16,
        strength: 14,
        defense: 12,
        luck: 10,
        yul: 200,
      },
      ...character,
    },
    actions: { ...base.actions, ap: 12, apMax: 12, year: 1, ...overrides },
  };
}

describe('Data karier (Tahap 15)', () => {
  it('lima karier valid dengan id unik, syarat, gaji, dan lembur', () => {
    expect(CAREERS).toHaveLength(5);
    expect(new Set(CAREERS.map((c) => c.id)).size).toBe(CAREERS.length);
    for (const def of CAREERS) {
      expect(getCareer(def.id)).toBe(def);
      expect(def.name.length).toBeGreaterThan(0);
      expect(def.gajiDasar).toBeGreaterThan(0);
      expect(def.gajiPerLevel).toBeGreaterThan(0);
      expect(def.lembur.yul).toBeGreaterThan(0);
      expect(def.lembur.exp).toBeGreaterThan(0);
      expect(def.syarat?.minAge).toBeGreaterThanOrEqual(16);
      expect(Object.keys(careerLemburEffects(def))).toContain('yul');
    }
    const perwira = getCareer('perwira')!;
    expect(perwira.syarat?.perluPasukan).toBe(true);
    expect(perwira.lembur.reputation).toBe(1);
    expect(perwira.lembur.stat?.magicPower).toBe(1);
  });
});

describe('Gaji & syarat karier', () => {
  it('gaji = gajiDasar + gajiPerLevel per level di atas 1', () => {
    const guru = getCareer('guru')!;
    expect(careerSalary(guru, 1)).toBe(20);
    expect(careerSalary(guru, 3)).toBe(32);
    expect(careerSalary(guru, 5)).toBe(44);
    expect(careerSalary(getCareer('perwira')!, 2)).toBe(39);
  });

  it('alasan terkunci: fase, tak dikenal, usia, level, pasukan, pangkat, stat', () => {
    expect(careerLockReason(createNewGame(INPUT, 5), 'guru')).toContain('fase');
    expect(careerLockReason(ready(), 'tidak-ada')).toContain('tidak dikenal');
    expect(careerLockReason(ready({}, { age: 15 }), 'guru')).toContain('usia');
    expect(careerLockReason(ready({}, { level: 1 }), 'guru')).toContain('Level');
    expect(careerLockReason(ready({}, { squad: null }), 'perwira')).toContain('pasukan');
    expect(careerLockReason(ready({}, { rank: rankName(0) }), 'perwira')).toContain('pangkat');
    expect(careerLockReason(ready({}, { stats: { ...ready().character.stats, intelligence: 5 } }), 'guru')).toContain(
      'Intelligence 12',
    );
    expect(careerLockReason(ready(), 'guru')).toBeNull();
    expect(careerLockReason(ready(), 'perwira')).toBeNull();
  });

  it('checklist syarat menandai tiap syarat terpenuhi atau belum', () => {
    const guru = getCareer('guru')!;
    const ok = careerSyaratChecklist(ready(), guru);
    expect(ok.length).toBeGreaterThanOrEqual(3);
    expect(ok.every((i) => i.met)).toBe(true);
    const young = careerSyaratChecklist(ready({}, { age: 14, level: 1 }), guru);
    expect(young.filter((i) => !i.met).map((i) => i.label)).toEqual(
      expect.arrayContaining(['Usia minimal 16', 'Level minimal 3']),
    );
    const perwira = careerSyaratChecklist(ready({}, { squad: null, rank: rankName(0) }), getCareer('perwira')!);
    expect(perwira.filter((i) => !i.met).map((i) => i.label)).toEqual(
      expect.arrayContaining(['Anggota Magic Knights', `Pangkat ${rankName(1)}+`]),
    );
  });
});

describe('Memilih karier & lembur', () => {
  it('chooseCareer mengisi careerId, mencatat jurnal, dan menolak karier terkunci/sama', () => {
    const s = ready();
    const next = chooseCareer(s, 'guru');
    expect(next.actions.careerId).toBe('guru');
    expect(next.journal[next.journal.length - 1]!.yang).toBe('Karier');
    expect(next.journal[next.journal.length - 1]!.teks).toContain('32 Yul');
    expect(chooseCareer(next, 'guru')).toBe(next);
    expect(careerLockReason(next, 'guru')).toContain('sudah menjalani');

    const locked = chooseCareer(ready({}, { squad: null }), 'perwira');
    expect(locked.actions.careerId).toBeNull();
    // Ganti karier boleh; karier aktif berganti.
    const pindah = chooseCareer(next, 'tabib');
    expect(pindah.actions.careerId).toBe('tabib');
    expect(pindah.journal[pindah.journal.length - 1]!.judul).toContain('Pindah Karier');
  });

  it('lembur butuh karier & AP, memotong 1 AP, memberi Yul/EXP/stat, hanya sekali per tahun', () => {
    const s = ready();
    expect(overtimeLockReason(s)).toContain('karier');
    const working = chooseCareer(s, 'guru');
    const before = working.character;
    const after = doOvertime(working);
    expect(after.actions.ap).toBe(working.actions.ap - 1);
    expect(after.actions.careerOvertimeYear).toBe(working.actions.year);
    expect(after.character.stats.yul).toBe(before.stats.yul + 10);
    expect(after.character.stats.intelligence).toBe(before.stats.intelligence + 1);
    expect(after.character.exp > before.exp || after.character.level > before.level).toBe(true);
    expect(after.journal[after.journal.length - 1]!.judul).toContain('Lembur');
    expect(overtimeLockReason(after)).toContain('sudah dipakai');
    expect(doOvertime(after)).toBe(after);

    const noAp: GameState = { ...working, actions: { ...working.actions, ap: 0 } };
    expect(overtimeLockReason(noAp)).toContain('AP');
    expect(doOvertime(noAp)).toBe(noAp);

    // Tahun baru: jatah lembur pulih.
    const nextYear = endYear(after);
    expect(nextYear.actions.careerOvertimeYear).toBeNull();
    expect(overtimeLockReason(nextYear)).toBeNull();
  });

  it('perwira memberi reputasi & Magic Power saat lembur', () => {
    const working = chooseCareer(ready(), 'perwira');
    const after = doOvertime(working);
    expect(after.character.stats.magicPower).toBe(working.character.stats.magicPower + 1);
    expect(after.character.stats.reputation).toBe(working.character.stats.reputation + 1);
  });

  it('endYear membayar gaji karier aktif dan mereset penanda lembur + pembelian pasar', () => {
    const working: GameState = {
      ...chooseCareer(ready(), 'guru'),
      actions: {
        ...chooseCareer(ready(), 'guru').actions,
        careerOvertimeYear: 1,
        marketBought: { 'roti-hangat': 2 },
      },
    };
    const yulBefore = working.character.stats.yul;
    const next = endYear(working);
    expect(next.character.stats.yul).toBe(yulBefore + 32);
    expect(next.actions.careerId).toBe('guru');
    expect(next.actions.careerOvertimeYear).toBeNull();
    expect(next.actions.marketBought).toEqual({});
    expect(next.journal.some((j) => j.judul.includes('Gaji Tahunan'))).toBe(true);

    const noCareer = endYear(ready());
    expect(noCareer.character.stats.yul).toBe(ready().character.stats.yul);
  });

  it('reducer CHOOSE_CAREER & CAREER_OVERTIME memanggil logika murni', () => {
    const s = ready();
    const chosen = gameReducer(s, { type: 'CHOOSE_CAREER', careerId: 'guru' });
    expect(chosen.actions.careerId).toBe('guru');
    const overtime = gameReducer(chosen, { type: 'CAREER_OVERTIME' });
    expect(overtime.actions.ap).toBe(s.actions.ap - 1);
    expect(overtime.actions.careerOvertimeYear).toBe(s.actions.year);
  });
});
