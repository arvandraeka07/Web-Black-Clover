import { describe, expect, it } from 'vitest';
import { CHAPTER1, CHAPTER2, CHAPTER3, CHAPTER4, CHAPTER5, CHAPTER6, CHAPTER7, CHAPTER8, CHAPTER9, CHAPTER10, CHAPTER11, getChapter } from '../data';
import type { CharacterInput, GameState } from '../types/game';
import { CHAPTER2_DONE_FLAG } from './chapter2';
import { CHAPTER3_DONE_FLAG } from './chapter3';
import { CHAPTER4_DONE_FLAG } from './chapter4';
import { CHAPTER5_DONE_FLAG } from './chapter5';
import { CHAPTER6_CLOVERS, CHAPTER6_DONE_FLAG, CHAPTER6_REWARD } from './chapter6';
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

/** State dasbor usia 19 dengan pasukan dan Chapter 2–5 yang sudah selesai. */
function dashAfterChapter5(overrides: Partial<GameState['flags']> = {}): GameState {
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
      ...overrides,
    },
    character: {
      ...base.character,
      age: 19,
      squad: 'black-bulls',
      stats: { ...base.character.stats, yul: 100, reputation: 10 },
    },
  };
}

/** Jalani Chapter 6 sampai selesai dengan pilihan per adegan. */
function playAll(start: GameState, picks: number[] = []): GameState {
  let s = gameReducer(start, { type: 'START_CHAPTER6' });
  let guard = 0;
  while (s.phase === 'story' && guard < 20) {
    const scene = CHAPTER6.scenes[s.story.sceneIndex];
    if (!scene) break;
    while (s.story.revealed < scene.blocks.length) s = gameReducer(s, { type: 'STORY_NEXT' });
    s = gameReducer(s, { type: 'STORY_CHOOSE', index: picks[s.story.sceneIndex] ?? 0 });
    s = gameReducer(s, { type: 'STORY_CONTINUE' });
    guard += 1;
  }
  return s;
}

describe('Tahap 30 — Chapter 6: Hutan Penyihir (v24)', () => {
  it('data Chapter 6 valid: id unik, blok dikenal, tiap adegan punya pilihan berefek dan trigon benar', () => {
    expect(CHAPTER6.id).toBe(6);
    expect(CHAPTER6.title).toBe('Hutan Penyihir');
    expect(CHAPTER6.scenes).toHaveLength(5);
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
    for (const scene of CHAPTER6.scenes) {
      expect(sceneIds.has(scene.id)).toBe(false);
      sceneIds.add(scene.id);
      expect(scene.id.startsWith('c6s')).toBe(true);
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
        expect(choice.id.startsWith('c6s')).toBe(true);
        expect(choice.teks.length).toBeGreaterThan(5);
        expect(choice.hasil.length).toBeGreaterThan(10);
        expect(choice.flag).toBeTruthy();
        expect(String(choice.flag).startsWith('c6_')).toBe(true);
        const effects = Object.values(choice.efekStat ?? {});
        expect(effects.length).toBeGreaterThan(0);
        for (const v of effects) expect(typeof v === 'number' && v > 0).toBe(true);
      }
    }
    // Total pilihan: 15 flag unik c6_*.
    expect(choiceIds.size).toBe(15);
    expect(CHAPTER6.scenes.map((s) => s.onComplete)).toEqual(['next', 'next', 'next', 'next', 'dashboard']);
  });

  it('START_CHAPTER6 butuh Chapter 5 selesai, dasbor, pasukan, dan tidak bisa diulang setelah selesai', () => {
    // Chapter 5 belum selesai: ditolak.
    const noChapter5 = dashAfterChapter5({ [CHAPTER5_DONE_FLAG]: false });
    expect(gameReducer(noChapter5, { type: 'START_CHAPTER6' })).toBe(noChapter5);

    // Tanpa pasukan: ditolak.
    const noSquadBase = dashAfterChapter5();
    const noSquad: GameState = { ...noSquadBase, character: { ...noSquadBase.character, squad: null } };
    expect(gameReducer(noSquad, { type: 'START_CHAPTER6' })).toBe(noSquad);

    // Fase salah: ditolak.
    const wrongPhase: GameState = { ...dashAfterChapter5(), phase: 'childhood' };
    expect(gameReducer(wrongPhase, { type: 'START_CHAPTER6' })).toBe(wrongPhase);

    const ready = dashAfterChapter5();
    const started = gameReducer(ready, { type: 'START_CHAPTER6' });
    expect(started.phase).toBe('story');
    expect(started.story).toEqual({ chapter: 6, sceneIndex: 0, revealed: 1, chosenIndex: null });
    expect(started.journal[started.journal.length - 1]!.judul).toBe('Ekspedisi Hutan Penyihir Dimulai');
    expect(started.journal[started.journal.length - 1]!.yang).toBe('Misi');

    // Chapter 5 tidak bisa dimulai ulang setelah selesai.
    expect(gameReducer(ready, { type: 'START_CHAPTER5' })).toBe(ready);

    const done = playAll(ready);
    expect(done.flags[CHAPTER6_DONE_FLAG]).toBe(true);
    expect(gameReducer(done, { type: 'START_CHAPTER6' })).toBe(done);
  });

  it('pilihan adegan Chapter 6 menerapkan stat, flag, dan jurnal Keputusan', () => {
    const ready = dashAfterChapter5();
    let s = gameReducer(ready, { type: 'START_CHAPTER6' });
    const scene0 = CHAPTER6.scenes[0]!;
    const before = s.character.stats;

    // Belum semua blok terbaca: memilih ditolak.
    expect(gameReducer(s, { type: 'STORY_CHOOSE', index: 0 })).toBe(s);
    while (s.story.revealed < scene0.blocks.length) s = gameReducer(s, { type: 'STORY_NEXT' });
    expect(gameReducer(s, { type: 'STORY_NEXT' })).toBe(s);

    s = gameReducer(s, { type: 'STORY_CHOOSE', index: 0 });
    expect(s.story.chosenIndex).toBe(0);
    expect(s.story.chapter).toBe(6);
    expect(s.character.stats.intelligence).toBe(Math.min(200, before.intelligence + 2));
    expect(s.flags.c6_route).toBe(true);
    const entry = s.journal[s.journal.length - 1]!;
    expect(entry.yang).toBe('Keputusan');
    expect(entry.judul).toBe(scene0.title);
    expect(entry.teks).toContain('peta tua');

    // Memilih dua kali ditolak.
    expect(gameReducer(s, { type: 'STORY_CHOOSE', index: 1 })).toBe(s);

    const continuing = gameReducer(s, { type: 'STORY_CONTINUE' });
    expect(continuing.story).toEqual({ chapter: 6, sceneIndex: 1, revealed: 1, chosenIndex: null });

    // Indeks pilihan asing saat memilih ditolak.
    const scene1 = CHAPTER6.scenes[1]!;
    let s1 = continuing;
    while (s1.story.revealed < scene1.blocks.length) s1 = gameReducer(s1, { type: 'STORY_NEXT' });
    expect(gameReducer(s1, { type: 'STORY_CHOOSE', index: 99 })).toBe(s1);
    expect(gameReducer(s1, { type: 'STORY_CHOOSE', index: -1 })).toBe(s1);
  });

  it('menyelesaikan adegan terakhir kembali ke dasbor dengan hadiah, flag, Clover, misi, dan jurnal sekali saja', () => {
    const ready = dashAfterChapter5();
    const done = playAll(ready, [1, 0, 0, 2, 1]);
    expect(done.phase).toBe('dashboard');
    expect(done.flags[CHAPTER6_DONE_FLAG]).toBe(true);
    expect(done.character.stats.yul).toBe(100 + (CHAPTER6_REWARD.yul ?? 0));
    // Reputasi +1 (c6s1-b), +2 (c6s2-a), +2 (c6s3-a), +1 (c6s4-c), +2 (c6s5-b), lalu hadiah +14.
    expect(done.character.stats.reputation).toBe(10 + 8 + (CHAPTER6_REWARD.reputation ?? 0));
    expect(done.actions.clovers).toBe(ready.actions.clovers + CHAPTER6_CLOVERS);
    expect(done.actions.missionsDone).toBe(ready.actions.missionsDone + 1);

    for (const flag of ['c6_gift', 'c6_audience', 'c6_citizens', 'c6_bonds', 'c6_promise']) {
      expect(done.flags[flag]).toBe(true);
    }
    // Flag Chapter 2–5 tetap ada dan tidak ada flag pilihan Chapter 6 lain yang ikut terpasang.
    expect(done.flags[CHAPTER2_DONE_FLAG]).toBe(true);
    expect(done.flags[CHAPTER3_DONE_FLAG]).toBe(true);
    expect(done.flags[CHAPTER4_DONE_FLAG]).toBe(true);
    expect(done.flags[CHAPTER5_DONE_FLAG]).toBe(true);
    expect(done.flags.c6_route).toBeUndefined();

    const last = done.journal[done.journal.length - 1]!;
    expect(last.yang).toBe('Pencapaian');
    expect(last.judul).toBe('Hutan Penyihir Ditembus');
    expect(last.teks).toContain('Fana');
    expect(last.teks).toContain('Reputasi +14');
    expect(done.journal.filter((j) => j.judul === 'Hutan Penyihir Ditembus')).toHaveLength(1);

    // Tombol lanjut setelah selesai tidak memberi hadiah dua kali.
    const again = gameReducer(done, { type: 'STORY_CONTINUE' });
    expect(again).toBe(done);
  });

  it('Chapter 1–5 tetap berjalan seperti semula', () => {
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
    const chapter2Base = dashAfterChapter5({
      [CHAPTER2_DONE_FLAG]: false,
      [CHAPTER3_DONE_FLAG]: false,
      [CHAPTER4_DONE_FLAG]: false,
      [CHAPTER5_DONE_FLAG]: false,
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
    expect(c2.flags[CHAPTER4_DONE_FLAG]).toBeFalsy();

    // Chapter 3 masih bisa dimulai setelah Chapter 2 selesai.
    const chapter3Base = dashAfterChapter5({ [CHAPTER3_DONE_FLAG]: false, [CHAPTER4_DONE_FLAG]: false, [CHAPTER5_DONE_FLAG]: false });
    const c3 = gameReducer(chapter3Base, { type: 'START_CHAPTER3' });
    expect(c3.phase).toBe('story');
    expect(c3.story.chapter).toBe(3);

    // Chapter 4 masih bisa dimulai setelah Chapter 3 selesai.
    const chapter4Base = dashAfterChapter5({ [CHAPTER4_DONE_FLAG]: false, [CHAPTER5_DONE_FLAG]: false });
    const c4 = gameReducer(chapter4Base, { type: 'START_CHAPTER4' });
    expect(c4.phase).toBe('story');
    expect(c4.story.chapter).toBe(4);

    // Chapter 5 masih bisa dimulai setelah Chapter 4 selesai.
    const chapter5Base = dashAfterChapter5({ [CHAPTER5_DONE_FLAG]: false });
    const c5 = gameReducer(chapter5Base, { type: 'START_CHAPTER5' });
    expect(c5.phase).toBe('story');
    expect(c5.story.chapter).toBe(5);
  });

  it('simpan v23 dimigrasi ke versi terbaru: story dipertahankan + catatan Chapter 6 Tersedia, chapter 6 valid', () => {
    const base = dashAfterChapter5();
    const v23 = JSON.parse(JSON.stringify(base)) as Record<string, unknown>;
    v23.version = 23;
    (v23.story as Record<string, unknown>).chapter = 5;
    const journalBefore = (v23.journal as unknown[]).length;
    const res = parseSave({ version: 23, savedAt: '2026-02-06T00:00:00.000Z', state: v23 });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.migratedFrom).toBe(23);
      expect(res.state.version).toBe(SAVE_VERSION);
      expect(res.state.story.chapter).toBe(5);
      expect(res.state.journal).toHaveLength(journalBefore + 11);
      expect(res.state.journal[res.state.journal.length - 5]!.judul).toBe('Rekan & Roh Iblis Tersedia');
      expect(res.state.journal[res.state.journal.length - 5]!.yang).toBe('Party');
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

    // State chapter 6 (fase story atau sudah selesai) lolos roundtrip.
    const mid = gameReducer(base, { type: 'START_CHAPTER6' });
    const parsedMid = parseSave(serializeState(mid, 'x'));
    expect(parsedMid.ok).toBe(true);
    if (parsedMid.ok) {
      expect(parsedMid.state.phase).toBe('story');
      expect(parsedMid.state.story.chapter).toBe(6);
    }
    const done = playAll(base);
    const parsedDone = parseSave(serializeState(done, 'x'));
    expect(parsedDone.ok).toBe(true);
    if (parsedDone.ok) expect(parsedDone.state.flags[CHAPTER6_DONE_FLAG]).toBe(true);

    // Data chapter rusak ditolak; chapter 1–6 valid.
    const bad = (storyPatch: unknown) =>
      parseSave({ version: SAVE_VERSION, savedAt: 'x', state: { ...base, story: storyPatch } });
    const goodStory = { chapter: 6, sceneIndex: 0, revealed: 0, chosenIndex: null };
    expect(bad(goodStory).ok).toBe(true);
    expect(bad({ ...goodStory, chapter: 1 }).ok).toBe(true);
    expect(bad({ ...goodStory, chapter: 2 }).ok).toBe(true);
    expect(bad({ ...goodStory, chapter: 3 }).ok).toBe(true);
    expect(bad({ ...goodStory, chapter: 4 }).ok).toBe(true);
    expect(bad({ ...goodStory, chapter: 5 }).ok).toBe(true);
    expect(bad({ ...goodStory, chapter: 7 }).ok).toBe(true);
    expect(bad({ ...goodStory, chapter: 8 }).ok).toBe(true);
    expect(bad({ ...goodStory, chapter: 9 }).ok).toBe(true);
    expect(bad({ ...goodStory, chapter: 10 }).ok).toBe(true);
    expect(bad({ ...goodStory, chapter: 11 }).ok).toBe(true);
    expect(bad({ ...goodStory, chapter: 12 }).ok).toBe(false);
    expect(bad({ ...goodStory, chapter: 0 }).ok).toBe(false);
    expect(bad({ ...goodStory, chapter: '6' }).ok).toBe(false);
  });
});
