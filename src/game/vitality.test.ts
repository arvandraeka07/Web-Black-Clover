import { describe, expect, it } from 'vitest';
import type { CharacterInput, GameState } from '../types/game';
import { createNewGame } from './reducer';
import {
  CLINIC_COST,
  FAINT_HP_RATIO,
  MAX_WOUNDS,
  MONTHLY_RECOVERY_RATIO,
  WOUND_CAP_RATIOS,
  clampVitality,
  clinicLockReason,
  drainVitality,
  healAtClinic,
  isFainted,
  monthlyRecovery,
  restoreHp,
  settleFaint,
  spendHp,
  vitalityCap,
  woundCount,
} from './vitality';

const INPUT: CharacterInput = {
  name: 'Arka',
  gender: 'male',
  appearance: { hairColor: '#2b1846', skinColor: '#e8c39e', eyeColor: '#4a2b74', hairStyle: 'short' },
  nature: 'brave',
  origin: 'commoner',
  attribute: 'fire',
};

/** Keadaan dashboard dengan HP, luka, dan Yul yang ditentukan tes. */
function life(opts: { hp?: number; maxHp?: number; wounds?: number; yul?: number } = {}): GameState {
  const base = createNewGame(INPUT, 11, '2026-01-01T00:00:00.000Z');
  const maxHp = opts.maxHp ?? 100;
  return {
    ...base,
    phase: 'dashboard',
    character: {
      ...base.character,
      age: 16,
      stats: { ...base.character.stats, maxHp, hp: opts.hp ?? maxHp, yul: opts.yul ?? 0 },
    },
    actions: { ...base.actions, wounds: opts.wounds ?? 0 },
  };
}

describe('Vitalitas — plafon luka', () => {
  it('plafon penuh saat tidak ada luka, lalu turun sesuai tabel rasio', () => {
    expect(WOUND_CAP_RATIOS).toHaveLength(MAX_WOUNDS + 1);
    expect(vitalityCap(life({ wounds: 0 }))).toBe(100);
    expect(vitalityCap(life({ wounds: 1 }))).toBe(85);
    expect(vitalityCap(life({ wounds: 2 }))).toBe(70);
    expect(vitalityCap(life({ wounds: 3 }))).toBe(55);
  });

  it('jumlah luka selalu dijepit ke 0..MAX_WOUNDS', () => {
    expect(woundCount(life({ wounds: 0 }).actions)).toBe(0);
    expect(woundCount(life({ wounds: 9 }).actions)).toBe(MAX_WOUNDS);
    expect(woundCount(life({ wounds: -3 }).actions)).toBe(0);
  });

  it('clampVitality memotong HP yang melewati plafon luka', () => {
    const luka = life({ hp: 100, wounds: 2 });
    expect(clampVitality(luka).character.stats.hp).toBe(70);
    const aman = life({ hp: 60, wounds: 2 });
    expect(clampVitality(aman)).toBe(aman);
  });

  it('restoreHp tidak pernah melewati plafon luka', () => {
    const luka = life({ hp: 40, wounds: 2 });
    expect(restoreHp(luka, 999).character.stats.hp).toBe(70);
  });
});

describe('Vitalitas — pengurasan HP', () => {
  it('spendHp mengurangi HP dan tidak memicu pingsan', () => {
    const next = spendHp(life({ hp: 30 }), 10);
    expect(next.character.stats.hp).toBe(20);
    expect(isFainted(next)).toBe(false);
    expect(next.actions.wounds).toBe(0);
  });

  it('spendHp tidak menurunkan HP di bawah 0', () => {
    expect(spendHp(life({ hp: 5 }), 50).character.stats.hp).toBe(0);
  });
});

describe('Vitalitas — pingsan', () => {
  it('pingsan: AP hangus, satu luka baru, HP pulih seperempat plafon baru', () => {
    const state = life({ hp: 4, maxHp: 100, wounds: 1 });
    const pingsan = drainVitality(state, 10, 'latihan fisik');

    expect(pingsan.actions.ap).toBe(0);
    expect(pingsan.actions.wounds).toBe(2);
    const capBaru = Math.round(100 * WOUND_CAP_RATIOS[2]!);
    expect(vitalityCap(pingsan)).toBe(capBaru);
    expect(pingsan.character.stats.hp).toBe(Math.max(1, Math.round(capBaru * FAINT_HP_RATIO)));
    expect(isFainted(pingsan)).toBe(false);

    const jurnal = pingsan.journal[pingsan.journal.length - 1]!;
    expect(jurnal.yang).toBe('Vitalitas');
    expect(jurnal.judul).toBe('Pingsan');
    expect(jurnal.teks).toContain('latihan fisik');
  });

  it('pingsan tidak pernah menambah luka melebihi MAX_WOUNDS', () => {
    const pingsan = drainVitality(life({ hp: 1, wounds: MAX_WOUNDS }), 20, 'misi');
    expect(pingsan.actions.wounds).toBe(MAX_WOUNDS);
  });

  it('HP tidak 0 tidak memicu pingsan', () => {
    const sisa = drainVitality(life({ hp: 50 }), 10, 'misi');
    expect(isFainted(sisa)).toBe(false);
    expect(sisa.actions.wounds).toBe(0);
    expect(sisa.character.stats.hp).toBe(40);
  });

  it('settleFaint tidak mengubah apa pun bila HP masih ada', () => {
    const aman = life({ hp: 12 });
    expect(settleFaint(aman, 'apa pun')).toBe(aman);
  });
});

describe('Vitalitas — berobat', () => {
  it('menolak berobat saat kondisi sudah penuh', () => {
    const penuh = life({ wounds: 0, yul: 500 });
    expect(clinicLockReason(penuh)).toBe('Kondisi sudah pulih sepenuhnya.');
    expect(healAtClinic(penuh)).toBe(penuh);
  });

  it('menolak berobat saat Yul kurang dan menyebut kekurangannya', () => {
    const miskin = life({ hp: 10, wounds: 1, yul: 5 });
    expect(clinicLockReason(miskin)).toBe(`Yul kurang ${CLINIC_COST - 5}. Butuh ${CLINIC_COST} Yul.`);
    expect(healAtClinic(miskin).character.stats.yul).toBe(5);
  });

  it('berobat: bayar Yul, tutup satu luka, HP pulih sampai plafon baru', () => {
    const sakit = life({ hp: 20, wounds: 2, yul: 100 });
    const sehat = healAtClinic(sakit);

    expect(sehat.character.stats.yul).toBe(100 - CLINIC_COST);
    expect(sehat.actions.wounds).toBe(1);
    expect(sehat.character.stats.hp).toBe(vitalityCap(sehat));
    expect(sehat.character.stats.hp).toBe(85);
    expect(sehat.journal[sehat.journal.length - 1]!.judul).toBe('Berobat');
  });

  it('berobat mencabut kondisi pingsan', () => {
    const pingsan = drainVitality(life({ hp: 3, yul: 100 }), 10, 'misi');
    expect(isFainted(pingsan)).toBe(false);

    const tanpaYul = healAtClinic({ ...pingsan, character: { ...pingsan.character, stats: { ...pingsan.character.stats, yul: 0 } } });
    expect(tanpaYul).toBeDefined();

    const pulih = healAtClinic(pingsan);
    expect(pulih.actions.wounds).toBe(0);
    expect(pulih.character.stats.hp).toBe(100);
    expect(pulih.character.stats.yul).toBe(100 - CLINIC_COST);
  });
});

describe('Vitalitas — pemulihan alami', () => {
  it('pemulihan bulanan menambah 5% Max HP tanpa melewati plafon', () => {
    const lelah = life({ hp: 20, wounds: 0 });
    const pulih = monthlyRecovery(lelah);
    expect(pulih.character.stats.hp).toBe(20 + Math.round(100 * MONTHLY_RECOVERY_RATIO));
  });

  it('pemulihan bulanan berhenti di plafon luka', () => {
    const luka = life({ hp: 65, wounds: 2 });
    expect(monthlyRecovery(luka).character.stats.hp).toBe(70);
  });

  it('pemulihan bulanan tidak membangkitkan pingsan dari 0 HP', () => {
    const pingsan = life({ hp: 0, wounds: 1 });
    const pulih = monthlyRecovery(pingsan);
    expect(pulih.character.stats.hp).toBe(Math.round(100 * MONTHLY_RECOVERY_RATIO));
  });
});
