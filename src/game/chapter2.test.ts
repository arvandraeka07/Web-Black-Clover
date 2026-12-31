import { describe, expect, it } from 'vitest';
import { CHAPTER1, CHAPTER2, CHAPTER3, CHAPTER4, CHAPTER5, CHAPTER6, CHAPTER7, CHAPTER8, CHAPTER9, CHAPTER10, CHAPTER11, getChapter } from '../data';
import type { CharacterInput, GameState } from '../types/game';
import { CHAPTER2_CLOVERS, CHAPTER2_DONE_FLAG, CHAPTER2_REWARD } from './chapter2';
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

/** State dasbor usia 16 dengan pasukan (Chapter 1 dianggap selesai). */
function dashWithSquad(squad: GameState['character']['squad'] = 'black-bulls'): GameState {
  const base = createNewGame(INPUT, 5, '2026-01-01T00:00:00.000Z');
  return {
    ...base,
    phase: 'dashboard',
    character: {
      ...base.character,
      age: 16,
      squad,
      stats: { ...base.character.stats, yul: 100, reputation: 10 },
    },
  };
}

/** Jalani Chapter 2 sampai selesai dengan pilihan per adegan. */
function playAll(start: GameState, picks: number[] = []): GameState {
  let s = gameReducer(start, { type: 'START_CHAPTER2' });
  let guard = 0;
  while (s.phase === 'story' && guard < 20) {
    const scene = CHAPTER2.scenes[s.story.sceneIndex];
    if (!scene) break;
    while (s.story.revealed < scene.blocks.length) s = gameReducer(s, { type: 'STORY_NEXT' });
    s = gameReducer(s, { type: 'STORY_CHOOSE', index: picks[s.story.sceneIndex] ?? 0 });
    s = gameReducer(s, { type: 'STORY_CONTINUE' });
    guard += 1;
  }
  return s;
}

describe('Tahap 26 — Chapter 2: Misi Pertama (v20)', () => {
  it('data Chapter 2 valid: id unik, blok dikenal, tiap adegan punya pilihan berefek dan trigon benar', () => {
    expect(CHAPTER2.id).toBe(2);
    expect(CHAPTER2.title).toBe('Misi Pertama');
    expect(CHAPTER2.scenes).toHaveLength(5);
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
    for (const scene of CHAPTER2.scenes) {
      expect(sceneIds.has(scene.id)).toBe(false);
      sceneIds.add(scene.id);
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
        expect(choice.teks.length).toBeGreaterThan(5);
        expect(choice.hasil.length).toBeGreaterThan(10);
        expect(choice.flag).toBeTruthy();
        const effects = Object.values(choice.efekStat ?? {});
        expect(effects.length).toBeGreaterThan(0);
        for (const v of effects) expect(typeof v === 'number' && v > 0).toBe(true);
      }
    }
    expect(CHAPTER2.scenes.map((s) => s.onComplete)).toEqual(['next', 'next', 'next', 'next', 'dashboard']);
  });

  it('START_CHAPTER2 hanya dari dasbor, butuh pasukan, dan tidak bisa diulang setelah selesai', () => {
    const noSquad = dashWithSquad(null);
    expect(gameReducer(noSquad, { type: 'START_CHAPTER2' })).toBe(noSquad);

    const wrongPhase: GameState = { ...dashWithSquad(), phase: 'childhood' };
    expect(gameReducer(wrongPhase, { type: 'START_CHAPTER2' })).toBe(wrongPhase);

    const ready = dashWithSquad();
    const started = gameReducer(ready, { type: 'START_CHAPTER2' });
    expect(started.phase).toBe('story');
    expect(started.story).toEqual({ chapter: 2, sceneIndex: 0, revealed: 1, chosenIndex: null });
    expect(started.journal[started.journal.length - 1]!.judul).toBe('Misi Pertama Dimulai');
    expect(started.journal[started.journal.length - 1]!.yang).toBe('Misi');

    const done = playAll(ready);
    expect(done.flags[CHAPTER2_DONE_FLAG]).toBe(true);
    expect(gameReducer(done, { type: 'START_CHAPTER2' })).toBe(done);
  });

  it('pilihan adegan menerapkan stat, flag, dan jurnal Keputusan', () => {
    const ready = dashWithSquad();
    let s = gameReducer(ready, { type: 'START_CHAPTER2' });
    const scene0 = CHAPTER2.scenes[0]!;
    const before = s.character.stats;

    // Belum semua blok terbaca: memilih ditolak.
    expect(gameReducer(s, { type: 'STORY_CHOOSE', index: 0 })).toBe(s);
    while (s.story.revealed < scene0.blocks.length) s = gameReducer(s, { type: 'STORY_NEXT' });
    expect(gameReducer(s, { type: 'STORY_NEXT' })).toBe(s);

    s = gameReducer(s, { type: 'STORY_CHOOSE', index: 0 });
    expect(s.story.chosenIndex).toBe(0);
    expect(s.character.stats.intelligence).toBe(Math.min(200, before.intelligence + 1));
    expect(s.flags.c2_plan).toBe(true);
    const entry = s.journal[s.journal.length - 1]!;
    expect(entry.yang).toBe('Keputusan');
    expect(entry.judul).toBe(scene0.title);
    expect(entry.teks).toContain('rencana');

    // Memilih dua kali atau indeks asing ditolak.
    expect(gameReducer(s, { type: 'STORY_CHOOSE', index: 1 })).toBe(s);

    const continuing = gameReducer(s, { type: 'STORY_CONTINUE' });
    expect(continuing.story.sceneIndex).toBe(1);
    expect(continuing.story.revealed).toBe(1);
    expect(continuing.story.chosenIndex).toBeNull();
    expect(continuing.story.chapter).toBe(2);

    // Indeks pilihan asing saat memilih ditolak.
    const scene1 = CHAPTER2.scenes[1]!;
    let s1 = continuing;
    while (s1.story.revealed < scene1.blocks.length) s1 = gameReducer(s1, { type: 'STORY_NEXT' });
    expect(gameReducer(s1, { type: 'STORY_CHOOSE', index: 99 })).toBe(s1);
  });

  it('menyelesaikan adegan terakhir kembali ke dasbor dengan hadiah, flag, Clover, misi, dan jurnal sekali saja', () => {
    const ready = dashWithSquad();
    const done = playAll(ready, [0, 1, 2, 1, 2]);
    expect(done.phase).toBe('dashboard');
    expect(done.flags[CHAPTER2_DONE_FLAG]).toBe(true);
    expect(done.character.stats.yul).toBe(100 + (CHAPTER2_REWARD.yul ?? 0));
    expect(done.character.stats.reputation).toBe(10 + (CHAPTER2_REWARD.reputation ?? 0));
    expect(done.actions.clovers).toBe(ready.actions.clovers + CHAPTER2_CLOVERS);
    expect(done.actions.missionsDone).toBe(ready.actions.missionsDone + 1);

    // Semua pilihan terpilih meninggalkan flag masing-masing.
    for (const flag of ['c2_plan', 'c2_hold', 'c2_stand', 'c2_precise', 'c2_research']) {
      expect(done.flags[flag]).toBe(true);
    }
    const last = done.journal[done.journal.length - 1]!;
    expect(last.yang).toBe('Pencapaian');
    expect(last.judul).toBe('Misi Pertama Selesai');
    expect(last.teks).toContain('desa perbatasan');
    expect(last.teks).toContain('Reputasi +6');
    expect(done.journal.filter((j) => j.judul === 'Misi Pertama Selesai')).toHaveLength(1);

    // Tombol lanjut setelah selesai tidak memberi hadiah dua kali.
    const again = gameReducer(done, { type: 'STORY_CONTINUE' });
    expect(again).toBe(done);
  });

  it('Chapter 1 tetap berjalan seperti semula (chapter 1 dipertahankan)', () => {
    const base = createNewGame(INPUT, 5, '2026-01-01T00:00:00.000Z');
    const story: GameState = {
      ...base,
      phase: 'story',
      story: { chapter: 1, sceneIndex: 0, revealed: 1, chosenIndex: null },
      character: { ...base.character, age: 15 },
    };
    let s = story;
    const scene = CHAPTER1.scenes[0]!;
    while (s.story.revealed < scene.blocks.length) s = gameReducer(s, { type: 'STORY_NEXT' });
    s = gameReducer(s, { type: 'STORY_CHOOSE', index: 0 });
    s = gameReducer(s, { type: 'STORY_CONTINUE' });
    expect(s.story.chapter).toBe(1);
    expect(s.phase).toBe('grimoire');
    expect(s.story.sceneIndex).toBe(1);
  });

  it('simpan v19 dimigrasi ke versi terbaru: story.chapter = 1 + catatan jurnal, state chapter 2 valid', () => {
    const base = dashWithSquad();
    const v19 = JSON.parse(JSON.stringify(base)) as Record<string, unknown>;
    v19.version = 19;
    const story = v19.story as Record<string, unknown>;
    delete story.chapter;
    const journalBefore = (v19.journal as unknown[]).length;
    const res = parseSave({ version: 19, savedAt: '2026-02-02T00:00:00.000Z', state: v19 });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.migratedFrom).toBe(19);
      expect(res.state.version).toBe(SAVE_VERSION);
      expect(res.state.story.chapter).toBe(1);
      expect(res.state.journal).toHaveLength(journalBefore + 15);
      expect(res.state.journal[res.state.journal.length - 5]!.judul).toBe('Rekan & Roh Iblis Tersedia');
      expect(res.state.journal[res.state.journal.length - 5]!.yang).toBe('Party');
      const sixthLast = res.state.journal[res.state.journal.length - 15]!;
      expect(sixthLast.judul).toBe('Chapter 2 Tersedia');
      expect(sixthLast.yang).toBe('Cerita');
      const fifthLast = res.state.journal[res.state.journal.length - 14]!;
      expect(fifthLast.judul).toBe('Chapter 3 Tersedia');
      expect(fifthLast.yang).toBe('Cerita');
      const fourthLast = res.state.journal[res.state.journal.length - 13]!;
      expect(fourthLast.judul).toBe('Chapter 4 Tersedia');
      expect(fourthLast.yang).toBe('Cerita');
      const thirdLast = res.state.journal[res.state.journal.length - 12]!;
      expect(thirdLast.judul).toBe('Chapter 5 Tersedia');
      expect(thirdLast.yang).toBe('Cerita');
      const secondLast = res.state.journal[res.state.journal.length - 11]!;
      expect(secondLast.judul).toBe('Chapter 6 Tersedia');
      expect(secondLast.yang).toBe('Cerita');
      const seventhLast = res.state.journal[res.state.journal.length - 10]!;
      expect(seventhLast.judul).toBe('Chapter 7 Tersedia');
      expect(seventhLast.yang).toBe('Cerita');
      const eighthLast = res.state.journal[res.state.journal.length - 9]!;
      expect(eighthLast.judul).toBe('Chapter 8 Tersedia');
      expect(eighthLast.yang).toBe('Cerita');
      const ninthLast = res.state.journal[res.state.journal.length - 8]!;
      expect(ninthLast.judul).toBe('Chapter 9 Tersedia');
      expect(ninthLast.yang).toBe('Cerita');
      const tenthLast = res.state.journal[res.state.journal.length - 7]!;
      expect(tenthLast.judul).toBe('Chapter 10 Tersedia');
      expect(tenthLast.yang).toBe('Cerita');
      const last = res.state.journal[res.state.journal.length - 6]!;
expect(last.judul).toBe('Chapter 11 Tersedia');
expect(last.yang).toBe('Cerita');
    }

    // State chapter 2 (fase story atau sudah selesai) lolos roundtrip.
    const mid = gameReducer(base, { type: 'START_CHAPTER2' });
    const parsedMid = parseSave(serializeState(mid, 'x'));
    expect(parsedMid.ok).toBe(true);
    if (parsedMid.ok) {
      expect(parsedMid.state.phase).toBe('story');
      expect(parsedMid.state.story.chapter).toBe(2);
    }
    const done = playAll(base);
    const parsedDone = parseSave(serializeState(done, 'x'));
    expect(parsedDone.ok).toBe(true);
    if (parsedDone.ok) expect(parsedDone.state.flags[CHAPTER2_DONE_FLAG]).toBe(true);

    // Data chapter rusak ditolak.
    const bad = (storyPatch: unknown) =>
      parseSave({
        version: SAVE_VERSION,
        savedAt: 'x',
        state: { ...base, story: storyPatch },
      });
    const goodStory = { chapter: 1, sceneIndex: 0, revealed: 0, chosenIndex: null };
    expect(bad({ ...goodStory, chapter: 5 }).ok).toBe(true);
    expect(bad({ ...goodStory, chapter: 6 }).ok).toBe(true);
    expect(bad({ ...goodStory, chapter: 7 }).ok).toBe(true);
    expect(bad({ ...goodStory, chapter: 8 }).ok).toBe(true);
    expect(bad({ ...goodStory, chapter: 9 }).ok).toBe(true);
    expect(bad({ ...goodStory, chapter: 10 }).ok).toBe(true);
    expect(bad({ ...goodStory, chapter: 11 }).ok).toBe(true);
    expect(bad({ ...goodStory, chapter: 12 }).ok).toBe(false);
    expect(bad({ ...goodStory, chapter: '2' }).ok).toBe(false);
    expect(bad({ sceneIndex: 0, revealed: 0, chosenIndex: null }).ok).toBe(false);
    expect(bad(goodStory).ok).toBe(true);
  });
});
