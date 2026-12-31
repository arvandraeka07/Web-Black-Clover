import { describe, expect, it } from 'vitest';
import { CHAPTER1, CHAPTER2, CHAPTER3, CHAPTER4, CHAPTER5, CHAPTER6, CHAPTER7, CHAPTER8, CHAPTER9, CHAPTER10, CHAPTER11, getChapter } from '../data';
import type { CharacterInput, GameState } from '../types/game';
import { CHAPTER2_DONE_FLAG } from './chapter2';
import { CHAPTER3_DONE_FLAG } from './chapter3';
import { CHAPTER4_DONE_FLAG } from './chapter4';
import { CHAPTER5_DONE_FLAG } from './chapter5';
import { CHAPTER6_DONE_FLAG } from './chapter6';
import { CHAPTER7_DONE_FLAG } from './chapter7';
import { CHAPTER8_DONE_FLAG } from './chapter8';
import { CHAPTER9_DONE_FLAG } from './chapter9';
import { CHAPTER10_DONE_FLAG } from './chapter10';
import { CHAPTER11_CLOVERS, CHAPTER11_DONE_FLAG, CHAPTER11_REWARD } from './chapter11';
import { createNewGame, gameReducer } from './reducer';
import { SAVE_VERSION, parseSave, serializeState } from './save';

const INPUT: CharacterInput = {
  name: 'Arka',
  gender: 'male',
  appearance: { hairColor: '#2b1846', skinColor: '#e8c39e', eyeColor: '#4a2b74', hairStyle: 'short' },
  nature: 'brave',
  origin: 'commoner',
  attribute: 'fire',
};

/** State dasbor usia 21 dengan pasukan dan Chapter 2–10 yang sudah selesai. */
function dashAfterChapter10(overrides: Partial<GameState['flags']> = {}): GameState {
  const base = createNewGame(INPUT, 5, '2026-01-01T00:00:00.000Z');
  return {
    ...base,
    phase: 'dashboard',
    flags: {
      ...base.flags,
      [CHAPTER2_DONE_FLAG]: true,
      [CHAPTER3_DONE_FLAG]: true,
      [CHAPTER4_DONE_FLAG]: true,
      [CHAPTER5_DONE_FLAG]: true,
      [CHAPTER6_DONE_FLAG]: true,
      [CHAPTER7_DONE_FLAG]: true,
      [CHAPTER8_DONE_FLAG]: true,
      [CHAPTER9_DONE_FLAG]: true,
      [CHAPTER10_DONE_FLAG]: true,
      ...overrides,
    },
    character: {
      ...base.character,
      age: 21,
      squad: 'black-bulls',
      stats: { ...base.character.stats, yul: 100, reputation: 10 },
    },
  };
}

/** Jalani Chapter 11 sampai selesai dengan pilihan per adegan. */
function playAll(start: GameState, picks: number[] = []): GameState {
  let s = gameReducer(start, { type: 'START_CHAPTER11' });
  let guard = 0;
  while (s.phase === 'story' && guard < 20) {
    const scene = CHAPTER11.scenes[s.story.sceneIndex];
    if (!scene) break;
    while (s.story.revealed < scene.blocks.length) s = gameReducer(s, { type: 'STORY_NEXT' });
    s = gameReducer(s, { type: 'STORY_CHOOSE', index: picks[s.story.sceneIndex] ?? 0 });
    s = gameReducer(s, { type: 'STORY_CONTINUE' });
    guard += 1;
  }
  return s;
}

describe('Tahap 35 — Chapter 11: Takdir Terakhir (v29)', () => {
  it('data Chapter 11 valid: id unik, blok dikenal, tiap adegan punya pilihan berefek dan trigon benar', () => {
    expect(CHAPTER11.id).toBe(11);
    expect(CHAPTER11.title).toBe('Takdir Terakhir');
    expect(CHAPTER11.scenes).toHaveLength(5);
    expect(getChapter(1)).toBe(CHAPTER1);
    expect(getChapter(2)).toBe(CHAPTER2);
    expect(getChapter(3)).toBe(CHAPTER3);
    expect(getChapter(4)).toBe(CHAPTER4);
    expect(getChapter(5)).toBe(CHAPTER5);
    expect(getChapter(6)).toBe(CHAPTER6);
    expect(getChapter(7)).toBe(CHAPTER7);
    expect(getChapter(8)).toBe(CHAPTER8);
    expect(getChapter(9)).toBe(CHAPTER9);
    expect(getChapter(10)).toBe(CHAPTER10);
    expect(getChapter(11)).toBe(CHAPTER11);
    expect(getChapter(12)).toBeUndefined();
    const sceneIds = new Set<string>();
    const choiceIds = new Set<string>();
    for (const scene of CHAPTER11.scenes) {
      expect(sceneIds.has(scene.id)).toBe(false);
      sceneIds.add(scene.id);
      expect(scene.id.startsWith('c11s')).toBe(true);
      expect(scene.title.length).toBeGreaterThan(3);
      expect(scene.blocks.length).toBeGreaterThanOrEqual(3);
      for (const block of scene.blocks) {
        expect(['narration', 'dialog', 'thought']).toContain(block.type);
        expect(block.text.length).toBeGreaterThan(10);
        if (block.type === 'dialog') expect((block.speaker ?? '').length).toBeGreaterThan(1);
      }
      expect(scene.choices.length).toBeGreaterThanOrEqual(3);
      for (const choice of scene.choices) {
        expect(choiceIds.has(choice.id)).toBe(false);
        choiceIds.add(choice.id);
        expect(choice.id.startsWith('c11s')).toBe(true);
        expect(choice.teks.length).toBeGreaterThan(5);
        expect(choice.hasil.length).toBeGreaterThan(10);
        expect(choice.flag).toBeTruthy();
        expect(String(choice.flag).startsWith('c11_')).toBe(true);
        const effects = Object.values(choice.efekStat ?? {});
        expect(effects.length).toBeGreaterThan(0);
        for (const v of effects) expect(typeof v === 'number' && v > 0).toBe(true);
      }
      expect(scene.onComplete).toBe(scene.id === 'c11s5' ? 'dashboard' : 'next');
    }
    // Total pilihan: 15 flag unik c11_*.
    expect(choiceIds.size).toBe(15);
    expect(CHAPTER11.scenes.map((s) => s.onComplete)).toEqual(['next', 'next', 'next', 'next', 'dashboard']);
  });

  it('START_CHAPTER11 butuh Chapter 10 selesai, dasbor, pasukan, dan tidak bisa diulang setelah selesai', () => {
    // Chapter 10 belum selesai: ditolak.
    const noChapter10 = dashAfterChapter10({ [CHAPTER10_DONE_FLAG]: false });
    expect(gameReducer(noChapter10, { type: 'START_CHAPTER11' })).toBe(noChapter10);

    // Tanpa pasukan: ditolak.
    const noSquadBase = dashAfterChapter10();
    const noSquad: GameState = { ...noSquadBase, character: { ...noSquadBase.character, squad: null } };
    expect(gameReducer(noSquad, { type: 'START_CHAPTER11' })).toBe(noSquad);

    // Fase salah: ditolak.
    const wrongPhase: GameState = { ...dashAfterChapter10(), phase: 'childhood' };
    expect(gameReducer(wrongPhase, { type: 'START_CHAPTER11' })).toBe(wrongPhase);

    const ready = dashAfterChapter10();
    const started = gameReducer(ready, { type: 'START_CHAPTER11' });
    expect(started.phase).toBe('story');
    expect(started.story).toEqual({ chapter: 11, sceneIndex: 0, revealed: 1, chosenIndex: null });
    expect(started.journal[started.journal.length - 1]!.judul).toBe('Menuju Takdir Terakhir');
    expect(started.journal[started.journal.length - 1]!.yang).toBe('Misi');

    // Chapter 10 tidak bisa dimulai ulang setelah selesai.
    expect(gameReducer(ready, { type: 'START_CHAPTER10' })).toBe(ready);

    const done = playAll(ready);
    expect(done.flags[CHAPTER11_DONE_FLAG]).toBe(true);
    expect(gameReducer(done, { type: 'START_CHAPTER11' })).toBe(done);
  });

  it('pilihan adegan Chapter 11 menerapkan stat, flag, dan jurnal Keputusan', () => {
    const ready = dashAfterChapter10();
    let s = gameReducer(ready, { type: 'START_CHAPTER11' });
    const scene0 = CHAPTER11.scenes[0]!;
    const before = s.character.stats;

    // Belum semua blok terbaca: memilih ditolak.
    expect(gameReducer(s, { type: 'STORY_CHOOSE', index: 0 })).toBe(s);
    while (s.story.revealed < scene0.blocks.length) s = gameReducer(s, { type: 'STORY_NEXT' });
    expect(gameReducer(s, { type: 'STORY_NEXT' })).toBe(s);

    s = gameReducer(s, { type: 'STORY_CHOOSE', index: 2 });
    expect(s.story.chosenIndex).toBe(2);
    expect(s.story.chapter).toBe(11);
    expect(s.character.stats.strength).toBe(Math.min(200, before.strength + 2));
    expect(s.flags.c11_train).toBe(true);
    const decisions = s.journal.filter((j) => j.yang === 'Keputusan');
    const entry = decisions[decisions.length - 1]!;
    expect(entry.judul).toBe(scene0.title);
    expect(entry.teks).toContain('Melatih teknik baru bersama rekan pasukan');

    // Memilih dua kali ditolak.
    expect(gameReducer(s, { type: 'STORY_CHOOSE', index: 1 })).toBe(s);

    const continuing = gameReducer(s, { type: 'STORY_CONTINUE' });
    expect(continuing.story).toEqual({ chapter: 11, sceneIndex: 1, revealed: 1, chosenIndex: null });

    // Indeks pilihan asing saat memilih ditolak.
    const scene1 = CHAPTER11.scenes[1]!;
    let s1 = continuing;
    while (s1.story.revealed < scene1.blocks.length) s1 = gameReducer(s1, { type: 'STORY_NEXT' });
    expect(gameReducer(s1, { type: 'STORY_CHOOSE', index: 99 })).toBe(s1);
    expect(gameReducer(s1, { type: 'STORY_CHOOSE', index: -1 })).toBe(s1);
  });

  it('menyelesaikan adegan terakhir kembali ke dasbor dengan hadiah, flag, Clover, misi, dan jurnal sekali saja', () => {
    const ready = dashAfterChapter10();
    const done = playAll(ready, [1, 0, 0, 2, 1]);
    expect(done.phase).toBe('dashboard');
    expect(done.flags[CHAPTER11_DONE_FLAG]).toBe(true);
    expect(done.character.stats.yul).toBe(100 + (CHAPTER11_REWARD.yul ?? 0));
    // Reputasi +1 (c11s1-b), lalu hadiah +24.
    expect(done.character.stats.reputation).toBe(10 + 1 + (CHAPTER11_REWARD.reputation ?? 0));
    expect(done.actions.clovers).toBe(ready.actions.clovers + CHAPTER11_CLOVERS);
    expect(done.actions.missionsDone).toBe(ready.actions.missionsDone + 1);

    for (const flag of ['c11_council', 'c11_tunnel', 'c11_defy', 'c11_cut', 'c11_seal']) {
      expect(done.flags[flag]).toBe(true);
    }
    // Flag Chapter 2–10 tetap ada dan tidak ada flag pilihan Chapter 11 lain yang ikut terpasang.
    expect(done.flags[CHAPTER2_DONE_FLAG]).toBe(true);
    expect(done.flags[CHAPTER3_DONE_FLAG]).toBe(true);
    expect(done.flags[CHAPTER4_DONE_FLAG]).toBe(true);
    expect(done.flags[CHAPTER5_DONE_FLAG]).toBe(true);
    expect(done.flags[CHAPTER6_DONE_FLAG]).toBe(true);
    expect(done.flags[CHAPTER7_DONE_FLAG]).toBe(true);
    expect(done.flags[CHAPTER8_DONE_FLAG]).toBe(true);
    expect(done.flags[CHAPTER9_DONE_FLAG]).toBe(true);
    expect(done.flags[CHAPTER10_DONE_FLAG]).toBe(true);
    expect(done.flags.c11_clue).toBeUndefined();

    const doneEntry = done.journal.filter((j) => j.judul === 'Takdir Terakhir Dituntaskan');
    expect(doneEntry).toHaveLength(1);
    expect(doneEntry[0]!.yang).toBe('Pencapaian');
    expect(doneEntry[0]!.teks).toContain('Lucius Zogratis');
    expect(doneEntry[0]!.teks).toContain('Reputasi +24');

    // Tombol lanjut setelah selesai tidak memberi hadiah dua kali.
    const again = gameReducer(done, { type: 'STORY_CONTINUE' });
    expect(again).toBe(done);
  });

  it('Chapter 1–10 tetap berjalan seperti semula', () => {
    // Chapter 1: pilihan pertama lanjut ke fase grimoire.
    const base = createNewGame(INPUT, 5, '2026-01-01T00:00:00.000Z');
    let c1: GameState = {
      ...base,
      phase: 'story',
      story: { chapter: 1, sceneIndex: 0, revealed: 1, chosenIndex: null },
      character: { ...base.character, age: 15 },
    };
    const scene1 = CHAPTER1.scenes[0]!;
    while (c1.story.revealed < scene1.blocks.length) c1 = gameReducer(c1, { type: 'STORY_NEXT' });
    c1 = gameReducer(c1, { type: 'STORY_CHOOSE', index: 0 });
    c1 = gameReducer(c1, { type: 'STORY_CONTINUE' });
    expect(c1.story.chapter).toBe(1);
    expect(c1.phase).toBe('grimoire');

    // Chapter 2 masih bisa dimulai dari dasbor dengan pasukan, lalu selesai dengan flag chapter2Done.
    const chapter2Base = dashAfterChapter10({
      [CHAPTER2_DONE_FLAG]: false,
      [CHAPTER3_DONE_FLAG]: false,
      [CHAPTER4_DONE_FLAG]: false,
      [CHAPTER5_DONE_FLAG]: false,
      [CHAPTER6_DONE_FLAG]: false,
      [CHAPTER7_DONE_FLAG]: false,
      [CHAPTER8_DONE_FLAG]: false,
      [CHAPTER9_DONE_FLAG]: false,
      [CHAPTER10_DONE_FLAG]: false,
    });
    let c2 = gameReducer(chapter2Base, { type: 'START_CHAPTER2' });
    expect(c2.story.chapter).toBe(2);
    let guard = 0;
    while (c2.phase === 'story' && guard < 20) {
      const scene = CHAPTER2.scenes[c2.story.sceneIndex];
      if (!scene) break;
      while (c2.story.revealed < scene.blocks.length) c2 = gameReducer(c2, { type: 'STORY_NEXT' });
      c2 = gameReducer(c2, { type: 'STORY_CHOOSE', index: 0 });
      c2 = gameReducer(c2, { type: 'STORY_CONTINUE' });
      guard += 1;
    }
    expect(c2.phase).toBe('dashboard');
    expect(c2.flags[CHAPTER2_DONE_FLAG]).toBe(true);
    expect(c2.flags[CHAPTER3_DONE_FLAG]).toBeFalsy();

    // Chapter 3–10 masih bisa dimulai berurutan setelah chapter sebelumnya selesai.
    const chapter3Base = dashAfterChapter10({
      [CHAPTER3_DONE_FLAG]: false,
      [CHAPTER4_DONE_FLAG]: false,
      [CHAPTER5_DONE_FLAG]: false,
      [CHAPTER6_DONE_FLAG]: false,
      [CHAPTER7_DONE_FLAG]: false,
      [CHAPTER8_DONE_FLAG]: false,
      [CHAPTER9_DONE_FLAG]: false,
      [CHAPTER10_DONE_FLAG]: false,
    });
    const c3 = gameReducer(chapter3Base, { type: 'START_CHAPTER3' });
    expect(c3.phase).toBe('story');
    expect(c3.story.chapter).toBe(3);

    const chapter4Base = dashAfterChapter10({
      [CHAPTER4_DONE_FLAG]: false,
      [CHAPTER5_DONE_FLAG]: false,
      [CHAPTER6_DONE_FLAG]: false,
      [CHAPTER7_DONE_FLAG]: false,
      [CHAPTER8_DONE_FLAG]: false,
      [CHAPTER9_DONE_FLAG]: false,
      [CHAPTER10_DONE_FLAG]: false,
    });
    const c4 = gameReducer(chapter4Base, { type: 'START_CHAPTER4' });
    expect(c4.phase).toBe('story');
    expect(c4.story.chapter).toBe(4);

    const chapter5Base = dashAfterChapter10({
      [CHAPTER5_DONE_FLAG]: false,
      [CHAPTER6_DONE_FLAG]: false,
      [CHAPTER7_DONE_FLAG]: false,
      [CHAPTER8_DONE_FLAG]: false,
      [CHAPTER9_DONE_FLAG]: false,
      [CHAPTER10_DONE_FLAG]: false,
    });
    const c5 = gameReducer(chapter5Base, { type: 'START_CHAPTER5' });
    expect(c5.phase).toBe('story');
    expect(c5.story.chapter).toBe(5);

    const chapter6Base = dashAfterChapter10({
      [CHAPTER6_DONE_FLAG]: false,
      [CHAPTER7_DONE_FLAG]: false,
      [CHAPTER8_DONE_FLAG]: false,
      [CHAPTER9_DONE_FLAG]: false,
      [CHAPTER10_DONE_FLAG]: false,
    });
    const c6 = gameReducer(chapter6Base, { type: 'START_CHAPTER6' });
    expect(c6.phase).toBe('story');
    expect(c6.story.chapter).toBe(6);

    const chapter7Base = dashAfterChapter10({
      [CHAPTER7_DONE_FLAG]: false,
      [CHAPTER8_DONE_FLAG]: false,
      [CHAPTER9_DONE_FLAG]: false,
      [CHAPTER10_DONE_FLAG]: false,
    });
    const c7 = gameReducer(chapter7Base, { type: 'START_CHAPTER7' });
    expect(c7.phase).toBe('story');
    expect(c7.story.chapter).toBe(7);

    const chapter8Base = dashAfterChapter10({ [CHAPTER8_DONE_FLAG]: false, [CHAPTER9_DONE_FLAG]: false, [CHAPTER10_DONE_FLAG]: false });
    const c8 = gameReducer(chapter8Base, { type: 'START_CHAPTER8' });
    expect(c8.phase).toBe('story');
    expect(c8.story.chapter).toBe(8);

    const chapter9Base = dashAfterChapter10({ [CHAPTER9_DONE_FLAG]: false, [CHAPTER10_DONE_FLAG]: false });
    const c9 = gameReducer(chapter9Base, { type: 'START_CHAPTER9' });
    expect(c9.phase).toBe('story');
    expect(c9.story.chapter).toBe(9);

    const chapter10Base = dashAfterChapter10({ [CHAPTER10_DONE_FLAG]: false });
    const c10 = gameReducer(chapter10Base, { type: 'START_CHAPTER10' });
    expect(c10.phase).toBe('story');
    expect(c10.story.chapter).toBe(10);
  });

  it('simpan v28 dimigrasi ke versi terbaru: story dipertahankan + catatan Chapter 11 Tersedia, chapter 11 valid', () => {
    const base = dashAfterChapter10();
    const v28 = JSON.parse(JSON.stringify(base)) as Record<string, unknown>;
    v28.version = 28;
    (v28.story as Record<string, unknown>).chapter = 10;
    const journalBefore = (v28.journal as unknown[]).length;
    const res = parseSave({ version: 28, savedAt: '2026-02-11T00:00:00.000Z', state: v28 });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.migratedFrom).toBe(28);
      expect(res.state.version).toBe(SAVE_VERSION);
      expect(res.state.story.chapter).toBe(10);
      expect(res.state.journal).toHaveLength(journalBefore + 6);
      expect(res.state.journal[res.state.journal.length - 5]!.judul).toBe('Rekan & Roh Iblis Tersedia');
      expect(res.state.journal[res.state.journal.length - 5]!.yang).toBe('Party');
      const last = res.state.journal[res.state.journal.length - 6]!;
      expect(last.judul).toBe('Chapter 11 Tersedia');
      expect(last.yang).toBe('Cerita');
    }

    // State chapter 11 (fase story atau sudah selesai) lolos roundtrip.
    const mid = gameReducer(base, { type: 'START_CHAPTER11' });
    const parsedMid = parseSave(serializeState(mid, 'x'));
    expect(parsedMid.ok).toBe(true);
    if (parsedMid.ok) {
      expect(parsedMid.state.phase).toBe('story');
      expect(parsedMid.state.story.chapter).toBe(11);
    }
    const done = playAll(base);
    const parsedDone = parseSave(serializeState(done, 'x'));
    expect(parsedDone.ok).toBe(true);
    if (parsedDone.ok) expect(parsedDone.state.flags[CHAPTER11_DONE_FLAG]).toBe(true);

    // Data chapter rusak ditolak; chapter 1–11 valid.
    const bad = (storyPatch: unknown) =>
      parseSave({ version: SAVE_VERSION, savedAt: 'x', state: { ...base, story: storyPatch } });
    const goodStory = { chapter: 11, sceneIndex: 0, revealed: 0, chosenIndex: null };
    expect(bad(goodStory).ok).toBe(true);
    expect(bad({ ...goodStory, chapter: 1 }).ok).toBe(true);
    expect(bad({ ...goodStory, chapter: 2 }).ok).toBe(true);
    expect(bad({ ...goodStory, chapter: 3 }).ok).toBe(true);
    expect(bad({ ...goodStory, chapter: 4 }).ok).toBe(true);
    expect(bad({ ...goodStory, chapter: 5 }).ok).toBe(true);
    expect(bad({ ...goodStory, chapter: 6 }).ok).toBe(true);
    expect(bad({ ...goodStory, chapter: 7 }).ok).toBe(true);
    expect(bad({ ...goodStory, chapter: 8 }).ok).toBe(true);
    expect(bad({ ...goodStory, chapter: 9 }).ok).toBe(true);
    expect(bad({ ...goodStory, chapter: 10 }).ok).toBe(true);
    expect(bad({ ...goodStory, chapter: 12 }).ok).toBe(false);
    expect(bad({ ...goodStory, chapter: 0 }).ok).toBe(false);
    expect(bad({ ...goodStory, chapter: '11' }).ok).toBe(false);
  });
});
