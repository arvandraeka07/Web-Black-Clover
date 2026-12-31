import { describe, expect, it } from 'vitest';
import type { CharacterInput, GameState } from '../types/game';
import { createNewGame } from './reducer';
import { SAVE_VERSION, createEnvelope, parseSave, serializeState, validateGameState } from './save';
import {
  AUTOSAVE_KEY,
  DEFAULT_SETTINGS,
  SLOT_COUNT,
  clearAutosave,
  createMemoryStorage,
  deleteSlot,
  listSlots,
  loadAutosave,
  loadSettings,
  peekAutosave,
  readSlot,
  saveAutosave,
  saveSettings,
  slotKey,
  writeSlot,
  type StorageLike,
} from './storage';

const INPUT: CharacterInput = {
  name: 'Arka',
  gender: 'male',
  appearance: { hairColor: '#2b1846', skinColor: '#e8c39e', eyeColor: '#4a2b74', hairStyle: 'short' },
  nature: 'brave',
  origin: 'commoner',
  attribute: 'fire',
};

function newState(seed = 42): GameState {
  return createNewGame(INPUT, seed, '2026-01-01T00:00:00.000Z');
}

describe('format simpan', () => {
  it('serialize & parse roundtrip mempertahankan state', () => {
    const state = newState();
    const text = serializeState(state, '2026-01-02T03:04:05.000Z');
    const parsed = parseSave(text);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.state).toEqual(state);
      expect(parsed.savedAt).toBe('2026-01-02T03:04:05.000Z');
    }
    const env = createEnvelope(state);
    expect(env.version).toBe(SAVE_VERSION);
    expect(env.state).toBe(state);
    expect(typeof env.savedAt).toBe('string');
  });

  it('validasi state baru lolos', () => {
    expect(validateGameState(newState())).toBeNull();
  });

  it('data rusak / kosong / bukan JSON tidak membuat crash', () => {
    for (const bad of [null, undefined, 0, '', '   ', '{', 'bukan json', '[]', '"teks"', 123, [1, 2, 3]]) {
      const res = parseSave(bad);
      expect(res.ok).toBe(false);
    }
  });

  it('simpan v1 dimigrasi ke versi terbaru dengan kalender aksi default + field denyut kehidupan', () => {
    const current = newState();
    const { actions: _drop, ...withoutActions } = current as GameState & { actions?: unknown };
    void _drop;
    const v1state = { ...withoutActions, version: 1 };
    const res = parseSave({ version: 1, savedAt: '2026-01-01T00:00:00.000Z', state: v1state });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.migratedFrom).toBe(1);
      expect(res.state.version).toBe(SAVE_VERSION);
      expect(res.state.actions).toMatchObject({ year: 1, month: 1, ap: 12, apMax: 12, recent: [], pendingEventId: null, clovers: 0 });
    }
  });

  it('simpan v1 fase dashboard bergaya Aria lolos migrasi', () => {
    const base = newState();
    const aria: GameState = {
      ...base,
      version: 1,
      phase: 'dashboard',
      character: {
        ...base.character,
        name: 'Aria',
        age: 15,
        level: 3,
        exp: 129,
        attrPoints: 6,
        skillPoints: 2,
        squad: 'black-bulls',
        rank: 'Junior Kelas 5',
        stats: {
          hp: 141, maxHp: 146, mana: 81, maxMana: 81, magicPower: 39, strength: 38,
          defense: 15, speed: 16, intelligence: 12, luck: 8, reputation: 25, yul: 175,
        },
      },
    };
    const { actions: _drop, ...ariaNoActions } = aria as GameState & { actions?: unknown };
    void _drop;
    const res = parseSave({ version: 1, savedAt: '2026-12-24T00:00:00.000Z', state: ariaNoActions });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.migratedFrom).toBe(1);
      expect(res.state.character.name).toBe('Aria');
      expect(res.state.character.age).toBe(15);
      expect(res.state.actions.ap).toBe(12);
    }
  });

  it('simpan v5 tanpa clearedMissions dimigrasi ke v6 dengan daftar kosong', () => {
    const base = newState();
    const v5 = JSON.parse(JSON.stringify(base)) as Record<string, unknown>;
    v5.version = 5;
    const actions = v5.actions as Record<string, unknown>;
    delete actions.clearedMissions;
    delete actions.apPurchases;
    const res = parseSave({ version: 5, savedAt: '2026-01-06T00:00:00.000Z', state: v5 });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.migratedFrom).toBe(5);
      expect(res.state.version).toBe(SAVE_VERSION);
      expect(res.state.actions.clearedMissions).toEqual([]);
      expect(res.state.actions.apPurchases).toBe(0);
    }
  });

  it('simpan v6 tanpa apPurchases dimigrasi ke v7 dengan penghitung 0 dan clearedMissions dipertahankan', () => {
    const base = newState();
    const v6 = JSON.parse(JSON.stringify(base)) as Record<string, unknown>;
    v6.version = 6;
    const actions = v6.actions as Record<string, unknown>;
    actions.clearedMissions = ['patroli-perbatasan', 'basmi-monster'];
    delete actions.apPurchases;
    const res = parseSave({ version: 6, savedAt: '2026-01-07T00:00:00.000Z', state: v6 });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.migratedFrom).toBe(6);
      expect(res.state.actions.apPurchases).toBe(0);
      expect(res.state.actions.clearedMissions).toEqual(['patroli-perbatasan', 'basmi-monster']);
    }
  });

  it('simpan v8 tanpa world dimigrasi ke versi terbaru dengan dunia dan relasi kanon default', () => {
    const base = newState();
    const v8 = JSON.parse(JSON.stringify(base)) as Record<string, unknown>;
    v8.version = 8;
    delete v8.world;
    delete v8.canonRelations;
    const actions = v8.actions as Record<string, unknown>;
    actions.wounds = 2;
    actions.gear = ['ramuan-obat'];
    const res = parseSave({ version: 8, savedAt: '2026-01-09T00:00:00.000Z', state: v8 });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.migratedFrom).toBe(8);
      expect(res.state.version).toBe(SAVE_VERSION);
      expect(SAVE_VERSION).toBe(34);
      expect(res.state.romance).toEqual({
        partnerId: null,
        partnerSince: null,
        marriedYear: null,
        courtship: {},
        children: [],
      });
      expect(res.state.journal[res.state.journal.length - 17]?.judul).toBe('Rebirth Keluarga Tersedia');
      expect(res.state.journal[res.state.journal.length - 16]?.judul).toBe('Properti Tersedia');
      expect(res.state.journal[res.state.journal.length - 15]?.judul).toBe('Chapter 2 Tersedia');
      expect(res.state.journal[res.state.journal.length - 14]?.judul).toBe('Chapter 3 Tersedia');
      expect(res.state.journal[res.state.journal.length - 13]?.judul).toBe('Chapter 4 Tersedia');
      expect(res.state.journal[res.state.journal.length - 12]?.judul).toBe('Chapter 5 Tersedia');
      expect(res.state.journal[res.state.journal.length - 11]?.judul).toBe('Chapter 6 Tersedia');
      expect(res.state.journal[res.state.journal.length - 10]?.judul).toBe('Chapter 7 Tersedia');
      expect(res.state.journal[res.state.journal.length - 9]?.judul).toBe('Chapter 8 Tersedia');
      expect(res.state.journal[res.state.journal.length - 8]?.judul).toBe('Chapter 9 Tersedia');
      expect(res.state.journal[res.state.journal.length - 7]?.judul).toBe('Chapter 10 Tersedia');
      expect(res.state.journal[res.state.journal.length - 6]?.judul).toBe('Chapter 11 Tersedia');
      expect(res.state.journal[res.state.journal.length - 5]?.judul).toBe('Rekan & Roh Iblis Tersedia');
      expect(res.state.journal[res.state.journal.length - 5]?.yang).toBe('Party');
      expect(res.state.story.chapter).toBe(1);
      expect(res.state.legacy.rebirths).toBe(0);
      expect(res.state.legacy.clanId).toBeNull();
      expect(res.state.legacy.raceId).toBeNull();
      expect(res.state.legacy.traits).toEqual([]);
      expect(res.state.actions.ownedEquipment).toEqual([]);
      expect(res.state.actions.equipment).toEqual({ weapon: null, zirah: null, sepatu: null, jimat: null });
      expect(res.state.actions.careerId).toBeNull();
      expect(res.state.actions.careerOvertimeYear).toBeNull();
      expect(res.state.actions.marketBought).toEqual({});
      expect(res.state.actions.properties).toEqual([]);
      expect(res.state.grimoire.jenis).toBe('biasa');
      expect(res.state.world).toEqual({
        locationId: 'hage',
        visitedLocations: ['hage'],
        chronicle: [],
        flags: {},
        factionStandings: {},
        firedWorldEvents: [],
        branchChoices: {},
      });
      expect(res.state.canonRelations).toEqual({});
      expect(res.state.actions.wounds).toBe(2);
      expect(res.state.actions.gear).toEqual(['ramuan-obat']);
    }
  });

  it('simpan v15 dimigrasi ke v16: karier & pasar default, nilai valid dipertahankan, data rusak ditolak', () => {
    const base = newState();
    const v15 = JSON.parse(JSON.stringify(base)) as Record<string, unknown>;
    v15.version = 15;
    const actions = v15.actions as Record<string, unknown>;
    delete actions.careerId;
    delete actions.careerOvertimeYear;
    delete actions.marketBought;
    const res = parseSave({ version: 15, savedAt: '2026-01-11T00:00:00.000Z', state: v15 });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.migratedFrom).toBe(15);
      expect(res.state.version).toBe(SAVE_VERSION);
      expect(res.state.actions.careerId).toBeNull();
      expect(res.state.actions.careerOvertimeYear).toBeNull();
      expect(res.state.actions.marketBought).toEqual({});
    }

    const working: GameState = {
      ...base,
      phase: 'dashboard',
      actions: {
        ...base.actions,
        careerId: 'guru',
        careerOvertimeYear: 2,
        marketBought: { 'roti-hangat': 2, 'kue-madu-hage': 1 },
      },
    };
    const kept = parseSave(serializeState(working, 'x'));
    expect(kept.ok).toBe(true);
    if (kept.ok) {
      expect(kept.state.actions.careerId).toBe('guru');
      expect(kept.state.actions.careerOvertimeYear).toBe(2);
      expect(kept.state.actions.marketBought).toEqual({ 'roti-hangat': 2, 'kue-madu-hage': 1 });
    }

    const bad = (patch: Record<string, unknown>) =>
      parseSave({
        version: SAVE_VERSION,
        savedAt: 'x',
        state: { ...base, actions: { ...base.actions, ...patch } },
      });
    expect(bad({ careerId: 5 }).ok).toBe(false);
    expect(bad({ careerOvertimeYear: 0 }).ok).toBe(false);
    expect(bad({ marketBought: [] }).ok).toBe(false);
    expect(bad({ marketBought: { 'roti-hangat': -1 } }).ok).toBe(false);
  });

  it('simpan v16 dimigrasi ke v17: keluarga kosong + catatan jurnal, data keluarga rusak ditolak', () => {
    const base = newState();
    const v16 = JSON.parse(JSON.stringify(base)) as Record<string, unknown>;
    v16.version = 16;
    delete v16.romance;
    const journalBefore = (v16.journal as unknown[]).length;
    const res = parseSave({ version: 16, savedAt: '2026-01-12T00:00:00.000Z', state: v16 });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.migratedFrom).toBe(16);
      expect(res.state.version).toBe(SAVE_VERSION);
      expect(res.state.romance).toEqual({
        partnerId: null,
        partnerSince: null,
        marriedYear: null,
        courtship: {},
        children: [],
      });
      const journal = res.state.journal;
      expect(journal).toHaveLength(journalBefore + 18);
      expect(journal[journal.length - 18]?.judul).toBe('Catatan Keluarga Baru');
      expect(journal[journal.length - 18]?.yang).toBe('Keluarga');
      expect(journal[journal.length - 17]?.judul).toBe('Rebirth Keluarga Tersedia');
      expect(journal[journal.length - 17]?.yang).toBe('Rebirth');
      expect(journal[journal.length - 16]?.judul).toBe('Properti Tersedia');
      expect(journal[journal.length - 16]?.yang).toBe('Properti');
      expect(journal[journal.length - 15]?.judul).toBe('Chapter 2 Tersedia');
      expect(journal[journal.length - 15]?.yang).toBe('Cerita');
      expect(journal[journal.length - 14]?.judul).toBe('Chapter 3 Tersedia');
      expect(journal[journal.length - 14]?.yang).toBe('Cerita');
      expect(journal[journal.length - 13]?.judul).toBe('Chapter 4 Tersedia');
      expect(journal[journal.length - 13]?.yang).toBe('Cerita');
      expect(journal[journal.length - 12]?.judul).toBe('Chapter 5 Tersedia');
      expect(journal[journal.length - 12]?.yang).toBe('Cerita');
      expect(journal[journal.length - 11]?.judul).toBe('Chapter 6 Tersedia');
      expect(journal[journal.length - 11]?.yang).toBe('Cerita');
      expect(journal[journal.length - 10]?.judul).toBe('Chapter 7 Tersedia');
      expect(journal[journal.length - 10]?.yang).toBe('Cerita');
      expect(journal[journal.length - 9]?.judul).toBe('Chapter 8 Tersedia');
      expect(journal[journal.length - 9]?.yang).toBe('Cerita');
      expect(journal[journal.length - 8]?.judul).toBe('Chapter 9 Tersedia');
      expect(journal[journal.length - 8]?.yang).toBe('Cerita');
      expect(journal[journal.length - 7]?.judul).toBe('Chapter 10 Tersedia');
      expect(journal[journal.length - 7]?.yang).toBe('Cerita');
      expect(journal[journal.length - 6]?.judul).toBe('Chapter 11 Tersedia');
      expect(journal[journal.length - 6]?.yang).toBe('Cerita');
      expect(journal[journal.length - 5]?.judul).toBe('Rekan & Roh Iblis Tersedia');
      expect(journal[journal.length - 5]?.yang).toBe('Party');
        }

    const child = {
      id: 'noelle-anak-1',
      name: 'Sena',
      bornYear: 3,
      bonus: { maxHp: 2, maxMana: 1, magicPower: 1, luck: 1 },
      warisan: 'Darah Silva',
      latihan: 1,
      latihanTahun: 3,
      sifat: 'Sifat brave dari Noelle',
    };
    const withFamily: GameState = {
      ...base,
      phase: 'dashboard',
      romance: {
        partnerId: 'noelle',
        partnerSince: 2,
        marriedYear: 2,
        courtship: { noelle: { affinity: 55, trust: 45, met: true, lastYear: 2 } },
        children: [child],
      },
    };
    const kept = parseSave(serializeState(withFamily, 'x'));
    expect(kept.ok).toBe(true);
    if (kept.ok) {
      expect(kept.state.romance).toEqual(withFamily.romance);
    }

    const bad = (romance: unknown) =>
      parseSave({ version: SAVE_VERSION, savedAt: 'x', state: { ...base, romance } });
    const okRomance = { partnerId: null, partnerSince: null, marriedYear: null, courtship: {}, children: [] };
    expect(bad(undefined).ok).toBe(false);
    expect(bad({ ...okRomance, partnerId: 5 }).ok).toBe(false);
    expect(bad({ ...okRomance, marriedYear: 0 }).ok).toBe(false);
    expect(bad({ ...okRomance, courtship: { x: { affinity: 101, trust: 0, met: true, lastYear: null } } }).ok).toBe(false);
    expect(bad({ ...okRomance, courtship: { x: { affinity: 10, trust: 0, met: 'ya', lastYear: null } } }).ok).toBe(false);
    expect(bad({ ...okRomance, children: 'anak' }).ok).toBe(false);
    expect(bad({ ...okRomance, children: [{ ...child, name: '   ' }] }).ok).toBe(false);
    expect(bad({ ...okRomance, children: [{ ...child, latihan: 9 }] }).ok).toBe(false);
    expect(bad({ ...okRomance, children: [{ ...child, bonus: { maxHp: -1, maxMana: 0, magicPower: 0, luck: 0 } }] }).ok).toBe(false);
    expect(bad({ ...okRomance, children: Array.from({ length: 6 }, (_, i) => ({ ...child, id: `anak-${i}` })) }).ok).toBe(false);
  });

  it('simpan v17 dimigrasi ke v18: warisan rebirth default + catatan jurnal, data rebirth rusak ditolak', () => {
    const base = newState();
    const v17 = JSON.parse(JSON.stringify(base)) as Record<string, unknown>;
    v17.version = 17;
    const legacy = v17.legacy as Record<string, unknown>;
    delete legacy.rebirths;
    delete legacy.clanId;
    delete legacy.raceId;
    delete legacy.traits;
    const journalBefore = (v17.journal as unknown[]).length;
    const res = parseSave({ version: 17, savedAt: '2026-01-13T00:00:00.000Z', state: v17 });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.migratedFrom).toBe(17);
      expect(res.state.version).toBe(SAVE_VERSION);
      expect(res.state.legacy.rebirths).toBe(0);
      expect(res.state.legacy.clanId).toBeNull();
      expect(res.state.legacy.raceId).toBeNull();
      expect(res.state.legacy.traits).toEqual([]);
      const journal = res.state.journal;
      expect(journal).toHaveLength(journalBefore + 17);
      expect(journal[journal.length - 17]?.judul).toBe('Rebirth Keluarga Tersedia');
      expect(journal[journal.length - 17]?.yang).toBe('Rebirth');
      expect(journal[journal.length - 16]?.judul).toBe('Properti Tersedia');
      expect(journal[journal.length - 16]?.yang).toBe('Properti');
      expect(journal[journal.length - 15]?.judul).toBe('Chapter 2 Tersedia');
      expect(journal[journal.length - 15]?.yang).toBe('Cerita');
      expect(journal[journal.length - 14]?.judul).toBe('Chapter 3 Tersedia');
      expect(journal[journal.length - 14]?.yang).toBe('Cerita');
      expect(journal[journal.length - 13]?.judul).toBe('Chapter 4 Tersedia');
      expect(journal[journal.length - 13]?.yang).toBe('Cerita');
      expect(journal[journal.length - 12]?.judul).toBe('Chapter 5 Tersedia');
      expect(journal[journal.length - 12]?.yang).toBe('Cerita');
      expect(journal[journal.length - 11]?.judul).toBe('Chapter 6 Tersedia');
      expect(journal[journal.length - 11]?.yang).toBe('Cerita');
      expect(journal[journal.length - 10]?.judul).toBe('Chapter 7 Tersedia');
      expect(journal[journal.length - 10]?.yang).toBe('Cerita');
      expect(journal[journal.length - 9]?.judul).toBe('Chapter 8 Tersedia');
      expect(journal[journal.length - 9]?.yang).toBe('Cerita');
      expect(journal[journal.length - 8]?.judul).toBe('Chapter 9 Tersedia');
      expect(journal[journal.length - 8]?.yang).toBe('Cerita');
      expect(journal[journal.length - 7]?.judul).toBe('Chapter 10 Tersedia');
      expect(journal[journal.length - 7]?.yang).toBe('Cerita');
      expect(journal[journal.length - 6]?.judul).toBe('Chapter 11 Tersedia');
      expect(journal[journal.length - 6]?.yang).toBe('Cerita');
      expect(journal[journal.length - 5]?.judul).toBe('Rekan & Roh Iblis Tersedia');
      expect(journal[journal.length - 5]?.yang).toBe('Party');
        }

    const withRebirth: GameState = {
      ...base,
      legacy: {
        ...base.legacy,
        lives: 2,
        rebirths: 2,
        clanId: 'verlaine',
        raceId: 'elf',
        traits: ['mata-mana', 'tubuh-baja'],
      },
    };
    const kept = parseSave(serializeState(withRebirth, 'x'));
    expect(kept.ok).toBe(true);
    if (kept.ok) {
      expect(kept.state.legacy.rebirths).toBe(2);
      expect(kept.state.legacy.clanId).toBe('verlaine');
      expect(kept.state.legacy.raceId).toBe('elf');
      expect(kept.state.legacy.traits).toEqual(['mata-mana', 'tubuh-baja']);
    }

    const bad = (patch: Record<string, unknown>) =>
      parseSave({ version: SAVE_VERSION, savedAt: 'x', state: { ...base, legacy: { ...base.legacy, ...patch } } });
    expect(bad({ rebirths: -1 }).ok).toBe(false);
    expect(bad({ rebirths: 1.5 }).ok).toBe(false);
    expect(bad({ rebirths: 'dua' }).ok).toBe(false);
    expect(bad({ clanId: 5 }).ok).toBe(false);
    expect(bad({ raceId: 7 }).ok).toBe(false);
    expect(bad({ traits: [1] }).ok).toBe(false);
    expect(bad({ traits: 'mata-mana' }).ok).toBe(false);
  });

  it('simpan v9 tanpa canonRelations dimigrasi ke versi terbaru dengan relasi kosong', () => {
    const base = newState();
    const v9 = JSON.parse(JSON.stringify(base)) as Record<string, unknown>;
    v9.version = 9;
    delete v9.canonRelations;
    const res = parseSave({ version: 9, savedAt: '2026-01-10T00:00:00.000Z', state: v9 });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.migratedFrom).toBe(9);
      expect(res.state.version).toBe(SAVE_VERSION);
      expect(res.state.canonRelations).toEqual({});
      expect(res.state.world.visitedLocations).toEqual([res.state.world.locationId]);
    }
  });

  it('simpan v9 dengan canonRelations valid dimuat apa adanya', () => {
    const base = newState();
    const canonRelations = {
      asta: {
        affinity: 12,
        trust: 5,
        met: true,
        alive: true,
        lastMonth: 2,
        answered: ['awal'],
        reached: ['awal', 'latihan'],
      },
    };
    const res = parseSave({ version: 9, savedAt: 'x', state: { ...base, canonRelations } });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.migratedFrom).toBe(9);
      expect(res.state.canonRelations).toEqual(canonRelations);
    }
  });

  it('simpan v11 tanpa pendingWorldEventId dimigrasi ke v12 dan tidak menghapus data lain', () => {
    const base = newState();
    const v11 = JSON.parse(JSON.stringify(base)) as Record<string, unknown>;
    v11.version = 11;
    const actions = v11.actions as Record<string, unknown>;
    delete actions.pendingWorldEventId;
    const res = parseSave({ version: 11, savedAt: '2026-01-12T00:00:00.000Z', state: v11 });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.migratedFrom).toBe(11);
      expect(res.state.version).toBe(SAVE_VERSION);
      expect(res.state.actions.pendingWorldEventId).toBeNull();
      expect(res.state.actions.pendingEventId).toBe(base.actions.pendingEventId);
      expect(res.state.world).toEqual(base.world);
    }
  });

  it('simpan v12 mempertahankan peristiwa dunia bercabang yang tertunda dan menolak nilai rusak', () => {
    const base = newState();
    const pending: GameState = {
      ...base,
      actions: { ...base.actions, pendingWorldEventId: 'pencarian-hutan-penyihir' },
    };
    const ok = parseSave(serializeState(pending));
    expect(ok.ok).toBe(true);
    if (ok.ok) expect(ok.state.actions.pendingWorldEventId).toBe('pencarian-hutan-penyihir');

    const bad = JSON.parse(JSON.stringify(base)) as Record<string, unknown>;
    (bad.actions as Record<string, unknown>).pendingWorldEventId = 42;
    const res = parseSave({ version: SAVE_VERSION, savedAt: 'x', state: bad });
    expect(res.ok).toBe(false);
  });

  it('simpan v12 tanpa epilogue dan warisan lama dimigrasi ke v13 dengan default terisi', () => {
    const base = newState();
    const v12 = JSON.parse(JSON.stringify(base)) as Record<string, unknown>;
    v12.version = 12;
    delete v12.epilogue;
    const legacy = v12.legacy as Record<string, unknown>;
    delete legacy.titles;
    delete legacy.heirlooms;
    delete legacy.inheritedYul;
    delete legacy.causeOfDeath;
    delete legacy.ageAtDeath;
    delete legacy.chronicleHighlights;
    legacy.lives = 2;
    legacy.names = ['Aria', 'Baku'];
    const res = parseSave({ version: 12, savedAt: '2026-01-13T00:00:00.000Z', state: v12 });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.migratedFrom).toBe(12);
      expect(res.state.version).toBe(SAVE_VERSION);
      expect(res.state.epilogue).toBeNull();
      expect(res.state.legacy).toMatchObject({
        lives: 2,
        names: ['Aria', 'Baku'],
        titles: [],
        heirlooms: [],
        inheritedYul: 0,
        causeOfDeath: '',
        ageAtDeath: 0,
        chronicleHighlights: [],
      });
    }
  });

  it('simpan v12 yang sudah di fase epilog mendapat ringkasan epilog dari datanya sendiri', () => {
    const base = newState();
    const v12 = JSON.parse(JSON.stringify(base)) as Record<string, unknown>;
    v12.version = 12;
    v12.phase = 'epilogue';
    delete v12.epilogue;
    const res = parseSave({ version: 12, savedAt: 'x', state: v12 });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.state.epilogue?.name).toBe(v12.character ? (v12.character as Record<string, unknown>).name : '');
      expect(res.state.epilogue?.cause).toBe('usia tua');
    }
  });

  it('ringkasan epilog valid bertahan dan data rusak ditolak (v13)', () => {
    const base = newState();
    const epilogue = {
      cause: 'gugur',
      causeLabel: 'Gugur dalam misi Hadapi Sarang Iblis melawan Iblis Reruntuhan pada usia 20 tahun.',
      age: 20,
      name: 'Arka',
      rank: 'Knight Elit',
      level: 18,
      squadName: 'Black Bulls',
      titles: ['Knight Elit'],
      achievements: ['Duel Ujian'],
      relations: [{ id: 'asta', name: 'Asta', affinity: 20, trust: 12 }],
      assets: { yul: 120, clovers: 8, gear: 1, inheritedYul: 12, heirlooms: ['Pedang Latihan'] },
      chronicleHighlights: ['Tahun 1 · Bulan 4 — Upacara Grimoire'],
    };
    const ok = parseSave({ version: SAVE_VERSION, savedAt: 'x', state: { ...base, phase: 'epilogue', epilogue } });
    expect(ok.ok).toBe(true);
    if (ok.ok) expect(ok.state.epilogue).toEqual(epilogue);

    const mutate = (fn: (e: Record<string, unknown>) => void): unknown => {
      const copy = JSON.parse(JSON.stringify({ ...base, phase: 'epilogue', epilogue })) as Record<string, unknown>;
      fn(copy.epilogue as Record<string, unknown>);
      return { version: SAVE_VERSION, savedAt: 'x', state: copy };
    };
    for (const bad of [
      mutate((e) => { e.cause = 'diculik'; }),
      mutate((e) => { e.age = 'dua puluh'; }),
      mutate((e) => { e.titles = 'Knight Elit'; }),
      mutate((e) => { e.relations = 'asta'; }),
      mutate((e) => { (e.assets as Record<string, unknown>).yul = -1; }),
      { ...base, epilogue: 'rusak' },
      { ...base, epilogue: undefined },
    ]) {
      expect(parseSave({ version: SAVE_VERSION, savedAt: 'x', state: bad }).ok).toBe(false);
    }
  });

  it('data relasi kanon rusak ditolak saat validasi', () => {
    const base = newState();
    const mutate = (fn: (r: Record<string, unknown>) => void): unknown => {
      const copy = JSON.parse(JSON.stringify(base)) as Record<string, unknown>;
      copy.canonRelations = {
        asta: { affinity: 12, trust: 5, met: true, alive: true, lastMonth: 2 },
      };
      fn((copy.canonRelations as Record<string, Record<string, unknown>>).asta!);
      return { version: SAVE_VERSION, savedAt: 'x', state: copy };
    };
    const valid = {
      ...base,
      canonRelations: { asta: { affinity: 12, trust: 5, met: true, alive: true, lastMonth: 2 } },
    };
    expect(parseSave({ version: SAVE_VERSION, savedAt: 'x', state: valid }).ok).toBe(true);

    const nonObjectRel: unknown = (() => {
      const copy = JSON.parse(JSON.stringify(base)) as Record<string, unknown>;
      copy.canonRelations = { asta: 'suka' };
      return { version: SAVE_VERSION, savedAt: 'x', state: copy };
    })();

    const bad: unknown[] = [
      (() => {
        const copy = JSON.parse(JSON.stringify(base)) as Record<string, unknown>;
        delete copy.canonRelations;
        return { version: SAVE_VERSION, savedAt: 'x', state: copy };
      })(),
      { version: SAVE_VERSION, savedAt: 'x', state: { ...base, canonRelations: [] } },
      { version: SAVE_VERSION, savedAt: 'x', state: { ...base, canonRelations: 'asta' } },
      nonObjectRel,
      mutate((r) => { r.affinity = 101; }),
      mutate((r) => { r.affinity = -101; }),
      mutate((r) => { r.affinity = 'tinggi'; }),
      mutate((r) => { r.trust = 150; }),
      mutate((r) => { r.trust = -150; }),
      mutate((r) => { r.met = 'ya'; }),
      mutate((r) => { r.alive = 1; }),
      mutate((r) => { r.lastMonth = 0; }),
      mutate((r) => { r.lastMonth = 1.5; }),
      mutate((r) => { r.lastMonth = 'satu'; }),
      mutate((r) => { r.answered = 'awal'; }),
      mutate((r) => { r.answered = ['awal', 2]; }),
      mutate((r) => { r.reached = {}; }),
    ];
    for (const c of bad) {
      expect(parseSave(c).ok).toBe(false);
    }
  });

  it('simpan v9 dengan dunia valid dimuat apa adanya', () => {
    const base = newState();
    const world = {
      locationId: 'hage',
      visitedLocations: ['hage'],
      chronicle: [
        {
          id: 'world-festival-panen-hage',
          tahun: 1,
          bulan: 3,
          judul: 'Festival Panen di Hage',
          teks: 'Warga desa merayakan panen.',
          jenis: 'terjadi' as const,
        },
      ],
      flags: { festivalPanenHage: true },
      factionStandings: { clover: 2 },
      firedWorldEvents: ['festival-panen-hage'],
      branchChoices: {},
    };
    const res = parseSave({ version: SAVE_VERSION, savedAt: 'x', state: { ...base, world } });
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.state.world).toEqual(world);
  });

  it('data dunia rusak ditolak saat validasi', () => {
    const base = newState();
    const mutate = (fn: (w: Record<string, unknown>) => void): unknown => {
      const copy = JSON.parse(JSON.stringify(base)) as GameState;
      fn(copy.world as unknown as Record<string, unknown>);
      return { version: SAVE_VERSION, savedAt: 'x', state: copy };
    };
    const bad: unknown[] = [
      (() => {
        const copy = JSON.parse(JSON.stringify(base)) as Record<string, unknown>;
        delete copy.world;
        return { version: SAVE_VERSION, savedAt: 'x', state: copy };
      })(),
      mutate((w) => {
        w.locationId = '';
      }),
      mutate((w) => {
        w.chronicle = 'bukan array';
      }),
      mutate((w) => {
        w.chronicle = [{ id: 'x', tahun: 1, bulan: 3, judul: 'Tanpa teks', jenis: 'kanon' }];
      }),
      mutate((w) => {
        w.chronicle = [{ id: 'x', tahun: 1, bulan: 13, judul: 'A', teks: 'B', jenis: 'kanon' }];
      }),
      mutate((w) => {
        w.chronicle = [{ id: 'x', tahun: 1, bulan: 3, judul: 'A', teks: 'B', jenis: 'ramalan' }];
      }),
      mutate((w) => {
        w.flags = { festivalPanenHage: 'ya' };
      }),
      mutate((w) => {
        w.factionStandings = { clover: 'tinggi' };
      }),
      mutate((w) => {
        w.firedWorldEvents = ['festival-panen-hage', 3];
      }),
    ];
    for (const c of bad) expect(parseSave(c).ok).toBe(false);
  });

  it('simpan v7 tanpa wounds dimigrasi ke v8 dengan luka 0', () => {
    const base = newState();
    const v7 = JSON.parse(JSON.stringify(base)) as Record<string, unknown>;
    v7.version = 7;
    const actions = v7.actions as Record<string, unknown>;
    actions.gear = ['latihan-berat'];
    delete actions.wounds;
    const res = parseSave({ version: 7, savedAt: '2026-01-08T00:00:00.000Z', state: v7 });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.migratedFrom).toBe(7);
      expect(res.state.version).toBe(SAVE_VERSION);
      expect(res.state.actions.wounds).toBe(0);
      expect(res.state.actions.gear).toEqual(['latihan-berat']);
    }
  });

  it('simpan dengan wounds valid dimuat apa adanya, wounds rusak ditolak', () => {
    const base = newState();
    const lukaDua: GameState = { ...base, actions: { ...base.actions, wounds: 2 } };
    const ok = parseSave({ version: SAVE_VERSION, savedAt: 'x', state: lukaDua });
    expect(ok.ok).toBe(true);
    if (ok.ok) expect(ok.state.actions.wounds).toBe(2);

    for (const bad of [-1, 1.5, 4, 'dua', null]) {
      const copy = JSON.parse(JSON.stringify(base)) as GameState;
      (copy.actions as unknown as Record<string, unknown>).wounds = bad;
      expect(parseSave({ version: SAVE_VERSION, savedAt: 'x', state: copy }).ok).toBe(false);
    }
  });

  it('apPurchases rusak ditolak saat validasi', () => {
    const base = newState();
    const mutate = (value: unknown): unknown => {
      const copy = JSON.parse(JSON.stringify(base)) as GameState;
      (copy.actions as unknown as Record<string, unknown>).apPurchases = value;
      return { version: SAVE_VERSION, savedAt: 'x', state: copy };
    };
    for (const bad of [-1, 1.5, 'dua', null]) {
      expect(parseSave(mutate(bad)).ok).toBe(false);
    }
    expect(parseSave(mutate(4)).ok).toBe(true);
  });

  it('simpan v4 tanpa field legacy dimigrasi ke v5 dengan warisan kosong', () => {
    const base = newState();
    const v4 = JSON.parse(JSON.stringify(base)) as Record<string, unknown>;
    v4.version = 4;
    delete v4.legacy;
    const res = parseSave({ version: 4, savedAt: '2026-01-05T00:00:00.000Z', state: v4 });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.migratedFrom).toBe(4);
      expect(res.state.version).toBe(SAVE_VERSION);
      expect(res.state.legacy).toEqual({
        lives: 0,
        bestRank: '',
        totalReputation: 0,
        names: [],
        titles: [],
        heirlooms: [],
        inheritedYul: 0,
        causeOfDeath: '',
        ageAtDeath: 0,
        chronicleHighlights: [],
        rebirths: 0,
        clanId: null,
        raceId: null,
        traits: [],
      });
    }
  });

  it('simpan v5 dengan warisan valid dimuat apa adanya', () => {
    const base = newState();
    const legacy = { lives: 3, bestRank: 'Knight Senior', totalReputation: 90, names: ['Aria', 'Baku'] };
    const res = parseSave({ version: SAVE_VERSION, savedAt: 'x', state: { ...base, legacy } });
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.state.legacy).toEqual(legacy);
  });

  it('data warisan rusak ditolak', () => {
    const base = newState();
    const mutate = (fn: (l: Record<string, unknown>) => void): unknown => {
      const copy = JSON.parse(JSON.stringify(base)) as GameState;
      fn(copy.legacy as unknown as Record<string, unknown>);
      return { version: SAVE_VERSION, savedAt: 'x', state: copy };
    };
    const bad: unknown[] = [
      mutate((l) => { l.lives = -1; }),
      mutate((l) => { l.lives = 1.5; }),
      mutate((l) => { l.lives = 'tiga'; }),
      mutate((l) => { l.bestRank = 7; }),
      mutate((l) => { l.totalReputation = -5; }),
      mutate((l) => { l.names = 'Aria'; }),
      mutate((l) => { l.names = ['Aria', 3]; }),
      (() => {
        const copy = JSON.parse(JSON.stringify(base)) as Record<string, unknown>;
        delete copy.legacy;
        return { version: SAVE_VERSION, savedAt: 'x', state: copy };
      })(),
    ];
    for (const c of bad) expect(parseSave(c).ok).toBe(false);
  });

  it('data actions rusak di simpan v2 ditolak', () => {
    const base = newState();
    const mutate = (fn: (a: Record<string, unknown>) => void): unknown => {
      const copy = JSON.parse(JSON.stringify(base)) as GameState;
      fn(copy.actions as unknown as Record<string, unknown>);
      return { version: SAVE_VERSION, savedAt: 'x', state: copy };
    };
    const bad: unknown[] = [
      mutate((a) => { a.month = 13; }),
      mutate((a) => { a.ap = 'x'; }),
      mutate((a) => { a.recent = 'bukan array'; }),
      mutate((a) => { a.ap = 13; }),
      mutate((a) => { a.month = 0; }),
      (() => {
        const copy = JSON.parse(JSON.stringify(base)) as Record<string, unknown>;
        delete copy.actions;
        return { version: SAVE_VERSION, savedAt: 'x', state: copy };
      })(),
    ];
    for (const c of bad) expect(parseSave(c).ok).toBe(false);
  });

  it('versi lebih baru atau tidak didukung ditolak dengan pesan', () => {
    const state = newState();
    const newer = JSON.stringify({ version: SAVE_VERSION + 1, savedAt: 'x', state });
    const r1 = parseSave(newer);
    expect(r1.ok).toBe(false);
    if (!r1.ok) expect(r1.error).toContain('lebih baru');

    const zero = JSON.stringify({ version: 0, savedAt: 'x', state });
    const r2 = parseSave(zero);
    expect(r2.ok).toBe(false);

    const noVersion = JSON.stringify({ savedAt: 'x', state });
    const r3 = parseSave(noVersion);
    expect(r3.ok).toBe(false);
    if (!r3.ok) expect(r3.error).toContain('Versi');
  });

  it('state dengan bentuk tidak valid ditolak', () => {
    const base = newState();
    const mutate = (fn: (s: GameState) => void): unknown => {
      const copy = JSON.parse(JSON.stringify(base)) as GameState;
      fn(copy);
      return { version: SAVE_VERSION, savedAt: 'x', state: copy };
    };
    const cases: unknown[] = [
      mutate((s) => {
        (s as unknown as Record<string, unknown>).phase = 'terbang';
      }),
      mutate((s) => {
        (s as unknown as Record<string, unknown>).flags = null;
      }),
      mutate((s) => {
        s.character.name = '';
      }),
      mutate((s) => {
        s.character.level = 0;
      }),
      mutate((s) => {
        s.character.level = 999;
      }),
      mutate((s) => {
        (s.character as unknown as Record<string, unknown>).attribute = 'anti-magic';
      }),
      mutate((s) => {
        (s.character.stats as unknown as Record<string, unknown>).magicPower = 'banyak';
      }),
      mutate((s) => {
        s.journal = [{ id: 'x' } as never];
      }),
      mutate((s) => {
        s.phase = 'exam';
        s.exam = null;
      }),
      mutate((s) => {
        s.phase = 'battle';
        s.battle = null;
      }),
      mutate((s) => {
        s.phase = 'squad';
        s.offers = [];
      }),
      mutate((s) => {
        s.story.sceneIndex = 'nol' as never;
      }),
    ];
    for (const c of cases) {
      const res = parseSave(c);
      expect(res.ok).toBe(false);
    }
  });

  it('fase battle dengan struktur rusak ditolak, yang valid diterima', () => {
    const s = newState();
    const valid: GameState = {
      ...s,
      phase: 'battle',
      battle: {
        context: 'exam-duel',
        enemyDefId: 'kael',
        player: {
          id: 'player', name: 'Arka', side: 'player', attribute: 'fire', level: 1, hp: 100, maxHp: 100, mana: 50, maxMana: 50,
          magicPower: 20, strength: 10, defense: 10, speed: 12, luck: 8, skillIds: [], ultimateId: null, ultimateUsed: false, defending: false,
        },
        enemy: {
          id: 'enemy', name: 'Kael', side: 'enemy', attribute: 'water', level: 1, hp: 96, maxHp: 96, mana: 46, maxMana: 46,
          magicPower: 18, strength: 10, defense: 8, speed: 10, luck: 6, skillIds: [], ultimateId: null, ultimateUsed: false, defending: false,
        },
        round: 1,
        queue: ['player', 'enemy'],
        status: 'ongoing',
        log: [],
        logCounter: 0,
        startedFirst: 'player',
        lastEvent: null,
      },
    };
    expect(parseSave(serializeState(valid)).ok).toBe(true);
    const broken = JSON.parse(serializeState(valid)) as { state: GameState };
    broken.state.battle!.player = null as never;
    expect(parseSave(broken).ok).toBe(false);
    const badStatus = JSON.parse(serializeState(valid)) as { state: GameState };
    (badStatus.state.battle as unknown as Record<string, unknown>).status = 'terbang';
    expect(parseSave(badStatus).ok).toBe(false);
  });
});

describe('penyimpanan lokal & slot', () => {
  it('autosave: simpan, muat, intip, hapus', () => {
    const storage = createMemoryStorage();
    expect(loadAutosave(storage).ok).toBe(false);
    expect(peekAutosave(storage)).toBeNull();

    const state = newState();
    expect(saveAutosave(storage, state, '2026-01-03T00:00:00.000Z')).toBe(true);
    expect(storage.getItem(AUTOSAVE_KEY)).not.toBeNull();
    const loaded = loadAutosave(storage);
    expect(loaded.ok).toBe(true);
    if (loaded.ok) expect(loaded.state).toEqual(state);
    const peek = peekAutosave(storage);
    expect(peek?.name).toBe('Arka');
    expect(peek?.age).toBe(0);
    expect(peek?.phase).toBe('childhood');
    expect(peek?.savedAt).toBe('2026-01-03T00:00:00.000Z');

    clearAutosave(storage);
    expect(loadAutosave(storage).ok).toBe(false);
    expect(peekAutosave(storage)).toBeNull();
  });

  it('autosave rusak tidak melempar error', () => {
    const storage = createMemoryStorage({ [AUTOSAVE_KEY]: '{rusak' });
    expect(loadAutosave(storage).ok).toBe(false);
    expect(peekAutosave(storage)).toBeNull();
  });

  it('3 slot manual: tulis, baca, daftar, hapus', () => {
    const storage = createMemoryStorage();
    expect(SLOT_COUNT).toBe(3);
    expect(listSlots(storage)).toEqual([
      { index: 1, exists: false },
      { index: 2, exists: false },
      { index: 3, exists: false },
    ]);
    expect(readSlot(storage, 1)).toBeNull();
    expect(writeSlot(storage, 0, newState())).toBe(false);
    expect(writeSlot(storage, 4, newState())).toBe(false);

    const s1 = newState(1);
    const s2 = newState(2);
    expect(writeSlot(storage, 1, s1, '2026-02-01T00:00:00.000Z')).toBe(true);
    expect(writeSlot(storage, 2, s2)).toBe(true);
    expect(storage.getItem(slotKey(1))).not.toBeNull();

    const loaded = readSlot(storage, 1);
    expect(loaded?.ok).toBe(true);
    if (loaded && loaded.ok) expect(loaded.state.seed).toBe(1);

    const slots = listSlots(storage);
    expect(slots[0]?.name).toBe('Arka');
    expect(slots[0]?.savedAt).toBe('2026-02-01T00:00:00.000Z');
    expect(slots[1]?.exists).toBe(true);
    expect(slots[2]?.exists).toBe(false);

    deleteSlot(storage, 1);
    expect(readSlot(storage, 1)).toBeNull();
    expect(listSlots(storage)[0]?.exists).toBe(false);
  });

  it('slot berisi data rusak ditandai ada tetapi tidak terbaca', () => {
    const storage = createMemoryStorage({ [slotKey(2)]: 'rusak total' });
    const slots = listSlots(storage);
    expect(slots[1]?.exists).toBe(true);
    expect(slots[1]?.name).toBeUndefined();
    const res = readSlot(storage, 2);
    expect(res?.ok).toBe(false);
  });

  it('storage tidak tersedia atau melempar error ditangani aman', () => {
    expect(loadAutosave(null).ok).toBe(false);
    expect(peekAutosave(null)).toBeNull();
    expect(saveAutosave(null, newState())).toBe(false);
    expect(writeSlot(null, 1, newState())).toBe(false);
    expect(readSlot(null, 1)?.ok).toBe(false);
    expect(listSlots(null)).toHaveLength(3);
    expect(loadSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(saveSettings(null, DEFAULT_SETTINGS)).toBe(false);

    const throwing: StorageLike = {
      getItem: () => {
        throw new Error('diblokir');
      },
      setItem: () => {
        throw new Error('penuh');
      },
      removeItem: () => {
        throw new Error('diblokir');
      },
    };
    expect(() => loadAutosave(throwing)).not.toThrow();
    expect(() => saveAutosave(throwing, newState())).not.toThrow();
    expect(saveAutosave(throwing, newState())).toBe(false);
    expect(() => clearAutosave(throwing)).not.toThrow();
    expect(() => listSlots(throwing)).not.toThrow();
    expect(listSlots(throwing)[0]?.exists).toBe(false);
    expect(() => deleteSlot(throwing, 1)).not.toThrow();
    expect(() => loadSettings(throwing)).not.toThrow();
    expect(loadSettings(throwing)).toEqual(DEFAULT_SETTINGS);
    expect(() => saveSettings(throwing, DEFAULT_SETTINGS)).not.toThrow();
  });
});

describe('pengaturan', () => {
  it('default, roundtrip, dan data rusak', () => {
    const storage = createMemoryStorage();
    expect(loadSettings(storage)).toEqual({ sound: true, music: true, reduceAnimations: false, showHints: true, deathRisk: 'legacy' });
    const custom = { sound: false, music: false, reduceAnimations: true, showHints: false, deathRisk: 'safe' as const };
    expect(saveSettings(storage, custom)).toBe(true);
    expect(loadSettings(storage)).toEqual(custom);

    const corrupt = createMemoryStorage({ 'bcktk:settings': '{rusak' });
    expect(loadSettings(corrupt)).toEqual(DEFAULT_SETTINGS);
    const partial = createMemoryStorage({ 'bcktk:settings': JSON.stringify({ sound: false }) });
    expect(loadSettings(partial)).toEqual({ sound: false, music: true, reduceAnimations: false, showHints: true, deathRisk: 'legacy' });
    // v13: nilai deathRisk asing jatuh ke 'legacy' (bawaan).
    const weird = createMemoryStorage({ 'bcktk:settings': JSON.stringify({ deathRisk: 'nekat' }) });
    expect(loadSettings(weird).deathRisk).toBe('legacy');
  });
});

