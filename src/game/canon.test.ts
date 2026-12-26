import { describe, expect, it } from 'vitest';
import { CANON_CHARACTERS, getCanonCharacter, getMission } from '../data';
import type { CharacterInput, GameState } from '../types/game';
import { missionLockReason, doMission } from './actions';
import {
  CANON_AFFINITY_MAX,
  CANON_AP_COST,
  canonAttitude,
  canonDialogEntry,
  canonGreeting,
  canonLockReason,
  canonMonthIndex,
  canonRelationOf,
  canonResumeNodeId,
  canonScheduleLabel,
  choiceLockReason,
  describeCanonEffects,
  emptyCanonRelations,
  resolveCanonChoice,
} from './canon';
import { createNewGame, gameReducer } from './reducer';
import { parseSave, serializeState } from './save';

const INPUT: CharacterInput = {
  name: 'Arka',
  gender: 'male',
  appearance: { hairColor: '#2b1846', skinColor: '#e8c39e', eyeColor: '#4a2b74', hairStyle: 'short' },
  nature: 'brave',
  origin: 'commoner',
  attribute: 'fire',
};

function dashboard(overrides: Partial<CharacterInput> = {}): GameState {
  const base = createNewGame({ ...INPUT, ...overrides }, 7, '2026-01-01T00:00:00.000Z');
  return {
    ...base,
    phase: 'dashboard',
    character: { ...base.character, age: 15, squad: 'black-bulls', rank: 'Junior Kelas 5' },
  };
}

describe('Data karakter kanon', () => {
  it('minimal 6 karakter, id unik, sumber berlabel, dan dialog lengkap', () => {
    expect(CANON_CHARACTERS.length).toBeGreaterThanOrEqual(6);
    expect(new Set(CANON_CHARACTERS.map((c) => c.id)).size).toBe(CANON_CHARACTERS.length);
    for (const def of CANON_CHARACTERS) {
      expect(getCanonCharacter(def.id)).toBe(def);
      expect(['[BC]', '[REF]', '[USULAN]']).toContain(def.sumber);
      expect(def.dialog.length).toBeGreaterThanOrEqual(2);
      expect(def.relationshipRules.suka.length).toBeGreaterThan(0);
      expect(def.relationshipRules.tidakSuka.length).toBeGreaterThan(0);
      const root = def.dialog[0]!;
      expect(root.pilihan.length).toBeGreaterThanOrEqual(2);
      for (const node of def.dialog) {
        expect(node.pilihan.length).toBeGreaterThanOrEqual(2);
        for (const choice of node.pilihan) {
          // Tidak ada pilihan tanpa konsekuensi eksplisit.
          expect(Object.keys(choice.efek).length).toBeGreaterThan(0);
          if (choice.next) {
            expect(def.dialog.some((n) => n.id === choice.next)).toBe(true);
          }
        }
      }
    }
  });

  it('ada karakter yang tersedia Bulan 1 di Hage dan pilihan yang membuka misi serta kronik', () => {
    const available = CANON_CHARACTERS.filter(
      (c) => (!c.availability.bulan || c.availability.bulan.includes(1)) && c.availability.lokasi?.includes('hage'),
    );
    expect(available.length).toBeGreaterThanOrEqual(1);

    const allChoices = CANON_CHARACTERS.flatMap((c) => c.dialog.flatMap((n) => n.pilihan));
    expect(allChoices.some((ch) => ch.efek.akses?.includes('latihan-asta'))).toBe(true);
    expect(allChoices.some((ch) => ch.efek.worldFlags && ch.efek.kronik)).toBe(true);

    const mission = getMission('latihan-bersama-asta');
    expect(mission?.syaratFlag).toBe('akses_latihan-asta');
  });

  it('label jadwal dan lokasi terbaca (kalender tahunan)', () => {
    expect(canonScheduleLabel(getCanonCharacter('asta')!)).toBe('Setiap tahun · Desa Hage');
    expect(canonScheduleLabel(getCanonCharacter('sister-lily')!)).toBe('Setiap tahun · Desa Hage');
  });
});

describe('Ketersediaan karakter kanon', () => {
  it('semua karakter kanon tersedia di Hage sepanjang tahun; di luar Hage terkunci alasan lokasi', () => {
    const s = dashboard();
    for (const def of CANON_CHARACTERS) expect(canonLockReason(s, def.id)).toBeNull();
    const elsewhere: GameState = { ...s, world: { ...s.world, locationId: 'ibu-kota' } };
    expect(canonLockReason(elsewhere, 'noelle-silva')).toContain('berada di');
    expect(canonLockReason(elsewhere, 'magna-swing')).toContain('berada di');
  });

  it('menolak saat fase salah, karakter tak dikenal, lokasi beda, mati, atau AP habis', () => {
    const s = dashboard();
    expect(canonLockReason({ ...s, phase: 'childhood' }, 'asta')).toContain('fase kehidupan');
    expect(canonLockReason(s, 'tidak-ada')).toContain('tidak dikenal');
    const otherPlace: GameState = { ...s, world: { ...s.world, locationId: 'ibu-kota' } };
    expect(canonLockReason(otherPlace, 'asta')).toContain('Desa Hage');
    const dead: GameState = {
      ...s,
      canonRelations: { asta: { affinity: 10, trust: 10, met: true, alive: false } },
    };
    expect(canonLockReason(dead, 'asta')).toContain('tidak bisa ditemui');
    const noAp: GameState = { ...s, actions: { ...s.actions, ap: 0 } };
    expect(canonLockReason(noAp, 'asta')).toContain('AP');
  });

  it('sekali temu per bulan dan memakai 1 AP', () => {
    const s = dashboard();
    const met = resolveCanonChoice(s, 'asta', 'awal', 0);
    expect(met.actions.ap).toBe(s.actions.ap - CANON_AP_COST);
    expect(canonLockReason(met, 'asta')).toContain('tahun ini');
    expect(met.canonRelations.asta?.lastMonth).toBe(canonMonthIndex(s.actions));
    expect(resolveCanonChoice(met, 'asta', 'awal', 0)).toBe(met);
  });
});

describe('resolveCanonChoice: dialog bercabang', () => {
  it('pilihan awal menerapkan affinity/trust, mencatat jurnal Relasi, dan state asal tidak berubah', () => {
    const s = dashboard();
    const snapshot = JSON.stringify(s);
    const next = resolveCanonChoice(s, 'asta', 'awal', 0);
    expect(JSON.stringify(s)).toBe(snapshot);
    expect(emptyCanonRelations()).toEqual({});
    expect(canonRelationOf(s, 'asta')).toEqual({ affinity: 0, trust: 0, met: false, alive: true });

    const rel = next.canonRelations.asta!;
    expect(rel).toMatchObject({ affinity: 2, trust: 1, met: true, alive: true, lastMonth: 1 });
    expect(rel.reached).toContain('latihan');
    expect(rel.answered).toContain('awal');

    const entry = next.journal[next.journal.length - 1]!;
    expect(entry.yang).toBe('Relasi');
    expect(entry.judul).toContain('Asta');
    expect(entry.teks).toContain('Affinity +2');
  });

  it('node lanjutan tanpa AP: membuka akses misi, flag dunia, kronik, dan sekali pakai', () => {
    const s = dashboard();
    const root = resolveCanonChoice(s, 'asta', 'awal', 0);
    const after = resolveCanonChoice(root, 'asta', 'latihan', 0);

    expect(after.actions.ap).toBe(root.actions.ap);
    expect(after.canonRelations.asta).toMatchObject({ affinity: 5, trust: 3 });
    expect(after.flags['akses_latihan-asta']).toBe(true);
    expect(after.world.flags.hageLatihanBersama).toBe(true);
    const kronik = after.world.chronicle[after.world.chronicle.length - 1]!;
    expect(kronik.jenis).toBe('alternatif');
    expect(kronik.judul).toBe('Latihan Bersama di Hage');
    expect(after.journal[after.journal.length - 1]!.yang).toBe('Relasi');

    // node lanjutan hanya dijawab sekali (pilihan mana pun ditolak setelahnya)
    expect(resolveCanonChoice(after, 'asta', 'latihan', 0)).toBe(after);
    expect(resolveCanonChoice(after, 'asta', 'latihan', 1)).toBe(after);
    // tanpa node akar lebih dulu, node lanjutan ditolak
    expect(resolveCanonChoice(s, 'asta', 'latihan', 0)).toBe(s);
    // node lanjutan tidak bisa dipakai tahun berikutnya
    const nextYear: GameState = { ...after, actions: { ...after.actions, year: after.actions.year + 1, ap: 12 } };
    expect(resolveCanonChoice(nextYear, 'asta', 'latihan', 0)).toBe(nextYear);
    // node yang tidak pernah dicapai lewat next ditolak
    const noReach: GameState = {
      ...root,
      canonRelations: {
        asta: { affinity: 2, trust: 1, met: true, alive: true, lastMonth: 1 },
      },
    };
    expect(resolveCanonChoice(noReach, 'asta', 'latihan', 0)).toBe(noReach);
  });

  it('membuka misi Latihan Bersama Asta lewat flag akses', () => {
    const s = dashboard();
    // Bertemu Asta di Desa Hage, lalu misinya hanya ada di Markas Black Bulls (tahap 8.3).
    const atBase = (state: GameState): GameState => ({
      ...state,
      world: { ...state.world, locationId: 'markas-black-bulls' },
    });
    const locked = missionLockReason(atBase(s), 'latihan-bersama-asta');
    expect(locked).toBeTruthy();
    expect(doMission(atBase(s), 'latihan-bersama-asta')).toEqual(atBase(s));

    const root = resolveCanonChoice(s, 'asta', 'awal', 0);
    const after = atBase(resolveCanonChoice(root, 'asta', 'latihan', 0));
    expect(missionLockReason(after, 'latihan-bersama-asta')).toBeNull();
    const done = doMission(after, 'latihan-bersama-asta');
    expect(done.actions.missionsDone).toBe(after.actions.missionsDone + 1);
    expect(done.character.stats.strength).toBe(after.character.stats.strength + 1);
  });

  it('pilihan negatif menurunkan affinity/trust dan aktivasi flag pilihan', () => {
    const s = dashboard();
    const next = resolveCanonChoice(s, 'asta', 'awal', 2);
    expect(next.canonRelations.asta).toMatchObject({ affinity: -1, trust: 0 });
    expect(next.flags.menolak_ajakan_asta).toBe(true);
  });

  it('pilihan bersyarat terkunci sampai syarat terpenuhi', () => {
    const s = dashboard();
    const root = resolveCanonChoice(s, 'yuno', 'awal', 0);
    expect(root.canonRelations.yuno).toMatchObject({ affinity: -1, trust: 2 });
    expect(canonLockReason(root, 'yuno')).toContain('tahun ini');

    const yuno = getCanonCharacter('yuno')!;
    const serius = yuno.dialog.find((n) => n.id === 'serius')!;
    const lockedChoice = serius.pilihan[0]!;
    expect(choiceLockReason(root, root.canonRelations.yuno!, lockedChoice)).toBe('Butuh Trust 3 dengan Yuno.');
    expect(resolveCanonChoice(root, 'yuno', 'serius', 0)).toBe(root);

    const unlocked: GameState = {
      ...root,
      canonRelations: { yuno: { ...root.canonRelations.yuno!, trust: 3 } },
    };
    expect(choiceLockReason(unlocked, unlocked.canonRelations.yuno!, lockedChoice)).toBeNull();
    const ok = resolveCanonChoice(unlocked, 'yuno', 'serius', 0);
    expect(ok.canonRelations.yuno).toMatchObject({ affinity: 2, trust: 5 });
  });

  it('hadiah barang dari pilihan diterapkan tanpa biaya Clover', () => {
    const s = dashboard();
    const hurt: GameState = {
      ...s,
      actions: { ...s.actions, clovers: 0, wounds: 1 },
      character: { ...s.character, stats: { ...s.character.stats, hp: 40 } },
    };
    const next = resolveCanonChoice(hurt, 'sister-lily', 'awal', 2);
    expect(next.actions.clovers).toBe(0);
    expect(next.actions.wounds).toBe(0);
    expect(next.character.stats.hp).toBe(next.character.stats.maxHp);
    expect(next.canonRelations['sister-lily']).toMatchObject({ affinity: 1, trust: 1 });
    expect(next.journal[next.journal.length - 1]!.teks).toContain('Ramuan Penyembuh');
  });

  it('nilai affinity/trust dibatasi -100..100', () => {
    const s = dashboard();
    const high: GameState = {
      ...s,
      canonRelations: { asta: { affinity: 99, trust: 100, met: true, alive: true } },
    };
    const next = resolveCanonChoice(high, 'asta', 'awal', 0);
    expect(next.canonRelations.asta?.affinity).toBe(CANON_AFFINITY_MAX);
    expect(next.canonRelations.asta?.trust).toBe(100);
  });
});

describe('Sikap, ringkasan efek, dan lanjutan dialog', () => {
  it('sikap mengikuti aturan suka/tidak suka sifat, asal, dan pasukan', () => {
    const s = dashboard();
    const asta = getCanonCharacter('asta')!;
    const info = canonAttitude(s, asta);
    expect(info.attitude).toBe('suka');
    expect(info.suka).toContain('sifat:brave');
    expect(canonGreeting(s, asta)).toBe(asta.sikap!.suka);

    const yuno = getCanonCharacter('yuno')!;
    expect(canonAttitude(s, yuno).attitude).toBe('netral');
    expect(canonGreeting(s, yuno)).toBe(yuno.sikap!.netral);

    const royalCalm = dashboard({ origin: 'royal', nature: 'calm' });
    const nash = getCanonCharacter('nash')!;
    const nashInfo = canonAttitude(royalCalm, nash);
    expect(nashInfo.attitude).toBe('tidak-suka');
    expect(nashInfo.tidakSuka).toEqual(expect.arrayContaining(['asal:royal', 'sifat:calm']));
    expect(canonGreeting(royalCalm, nash)).toBe(nash.sikap!.tidakSuka);
  });

  it('describeCanonEffects merangkum semua jenis efek', () => {
    const latihan = getCanonCharacter('asta')!.dialog.find((n) => n.id === 'latihan')!.pilihan[0]!.efek;
    const lines = describeCanonEffects(latihan);
    expect(lines).toContain('Affinity +3');
    expect(lines).toContain('Trust +2');
    expect(lines).toContain('Reputasi +1');
    expect(lines.some((l) => l.startsWith('Akses: Latihan Bersama Asta'))).toBe(true);
    expect(lines).toContain('Kronik: Latihan Bersama di Hage');
    expect(lines.some((l) => l.startsWith('Dunia: hageLatihanBersama'))).toBe(true);
  });

  it('dialog bisa dilanjutkan pada tahun yang sama tanpa AP', () => {
    const s = dashboard();
    const root = resolveCanonChoice(s, 'asta', 'awal', 0);
    expect(canonDialogEntry(root, 'asta')).toEqual({ nodeId: 'latihan', resumed: true });
    expect(canonResumeNodeId(root, 'asta')).toBe('latihan');
    const done = resolveCanonChoice(root, 'asta', 'latihan', 1);
    expect(canonResumeNodeId(done, 'asta')).toBeNull();
    expect(canonDialogEntry(done, 'asta')).toBeNull();
    // tahun berikutnya bisa ditemui lagi
    const nextYear: GameState = {
      ...done,
      actions: { ...done.actions, year: done.actions.year + 1, ap: 12 },
    };
    expect(canonLockReason(nextYear, 'asta')).toBeNull();
    expect(canonDialogEntry(nextYear, 'asta')).toEqual({ nodeId: 'awal', resumed: false });
  });
});

describe('Reducer & simpan v10', () => {
  it('CANON_RESPOND memanggil logika murni dan bertahan lewat save', () => {
    const s = dashboard();
    const next = gameReducer(s, { type: 'CANON_RESPOND', characterId: 'asta', nodeId: 'awal', choiceIndex: 1 });
    expect(next.canonRelations.asta).toMatchObject({ affinity: 1, trust: 1, met: true });
    expect(gameReducer(next, { type: 'CANON_RESPOND', characterId: 'asta', nodeId: 'awal', choiceIndex: 1 })).toBe(next);

    const parsed = parseSave(serializeState(next));
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.state.canonRelations).toEqual(next.canonRelations);
    }
  });
});
