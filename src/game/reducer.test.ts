import { describe, expect, it } from 'vitest';
import { CHAPTER1, CHILDHOOD_EVENTS, EXAM_DATA, getChildhoodEvent } from '../data';
import type { CharacterInput, GameState } from '../types/game';
import { allSkillIds } from './character';
import { availableChoiceIndices } from './events';
import { createNewGame, createPlaceholderState, gameReducer, type GameAction } from './reducer';
import { parseSave, serializeState } from './save';

const INPUT: CharacterInput = {
  name: 'Arka',
  gender: 'male',
  appearance: { hairColor: '#2b1846', skinColor: '#e8c39e', eyeColor: '#4a2b74', hairStyle: 'short' },
  nature: 'brave',
  origin: 'commoner',
  attribute: 'fire',
};

function apply(state: GameState, action: GameAction): GameState {
  return gameReducer(state, action);
}

/** Selesaikan seluruh masa kecil (usia 6-14) secara otomatis. */
function playChildhood(start: GameState): { state: GameState; agesSeen: number[] } {
  let state = start;
  const agesSeen: number[] = [];
  let guard = 0;
  while (state.phase === 'childhood' && guard < 80) {
    guard += 1;
    const c = state.childhood;
    if (c.step === 'event') {
      agesSeen.push(c.age);
      const event = getChildhoodEvent(c.eventId);
      expect(event).toBeTruthy();
      const options = availableChoiceIndices(event!, state.character, state.flags);
      expect(options.length).toBeGreaterThan(0);
      const next = apply(state, { type: 'CHILDHOOD_CHOOSE', index: options[0]! });
      expect(next).not.toBe(state);
      state = next;
    } else if (c.step === 'consequence') {
      state = apply(state, { type: 'CHILDHOOD_CONTINUE' });
    } else if (c.step === 'training') {
      const picks = ['fisik', 'sihir', 'belajar', 'warga', 'lincah', 'istirahat'].filter((id) => !c.trainingPicks.includes(id));
      state = apply(state, { type: 'CHILDHOOD_TRAIN', trainingId: picks[0]! });
    } else {
      state = apply(state, { type: 'CHILDHOOD_NEXT_YEAR' });
    }
  }
  return { state, agesSeen };
}

/** Lompati masa bayi (usia 0–5) sampai state berada di awal usia 6. */
function toChildhoodAge6(seed: number): GameState {
  let state = createNewGame(INPUT, seed);
  let guard = 0;
  while (state.phase === 'childhood' && state.childhood.age < 6 && guard < 40) {
    guard += 1;
    if (state.childhood.step === 'event') state = apply(state, { type: 'CHILDHOOD_CHOOSE', index: 0 });
    else if (state.childhood.step === 'consequence') state = apply(state, { type: 'CHILDHOOD_CONTINUE' });
    else state = apply(state, { type: 'CHILDHOOD_NEXT_YEAR' });
  }
  return state;
}

/** Baca adegan cerita sampai blok habis, pilih opsi pertama, lalu lanjutkan. */
function playStoryScene(state: GameState): { state: GameState; afterReveal: GameState } {
  let cur = state;
  const scene = CHAPTER1.scenes[cur.story.sceneIndex];
  expect(scene).toBeTruthy();
  let guard = 0;
  while (cur.story.revealed < scene!.blocks.length && guard < 20) {
    guard += 1;
    const next = apply(cur, { type: 'STORY_NEXT' });
    expect(next).not.toBe(cur);
    cur = next;
  }
  // STORY_NEXT tambahan tidak mengubah apa pun setelah semua blok tampil.
  expect(apply(cur, { type: 'STORY_NEXT' })).toBe(cur);
  const afterReveal = cur;
  if (scene!.choices.length > 0) {
    cur = apply(cur, { type: 'STORY_CHOOSE', index: 0 });
    expect(cur.story.chosenIndex).toBe(0);
    // pilihan kedua ditolak
    expect(apply(cur, { type: 'STORY_CHOOSE', index: 1 })).toBe(cur);
  }
  cur = apply(cur, { type: 'STORY_CONTINUE' });
  return { state: cur, afterReveal };
}

function playExam(state: GameState): GameState {
  let cur = state;
  for (let i = 0; i < EXAM_DATA.tests.length; i++) {
    const test = EXAM_DATA.tests[i]!;
    expect(cur.phase).toBe('exam');
    expect(cur.exam?.step).toBe(i);
    cur = apply(cur, { type: 'EXAM_CHOOSE', optionId: test.options[0]!.id });
    expect(cur.exam?.pending).not.toBeNull();
    expect(cur.exam?.pending?.score).toBeGreaterThanOrEqual(0);
    expect(cur.exam?.pending?.score).toBeLessThanOrEqual(15);
    // tidak bisa memilih lagi sebelum lanjut
    expect(apply(cur, { type: 'EXAM_CHOOSE', optionId: test.options[1]!.id })).toBe(cur);
    cur = apply(cur, { type: 'EXAM_CONTINUE' });
  }
  return cur;
}

function playBattle(state: GameState): { state: GameState; actions: number } {
  let cur = state;
  let actions = 0;
  let guard = 0;
  while (cur.battle && cur.battle.status === 'ongoing' && guard < 120) {
    guard += 1;
    expect(cur.battle.queue[0]).toBe('player');
    const next = apply(cur, { type: 'BATTLE_ACTION', action: { type: 'basic' } });
    expect(next).not.toBe(cur);
    actions += 1;
    cur = next;
  }
  expect(cur.battle?.status).not.toBe('ongoing');
  return { state: cur, actions };
}

describe('reducer: alur penuh Tahap 1', () => {
  it('createNewGame menolak input tidak valid', () => {
    expect(() => createNewGame({ ...INPUT, name: 'A' }, 1)).toThrow();
    expect(() => createNewGame({ ...INPUT, attribute: 'anti-magic' }, 1)).toThrow();
  });

  it('NEW_GAME membuat state awal masa bayi usia 0 dengan jurnal pertama', () => {
    const placeholder = createPlaceholderState();
    expect(placeholder.phase).toBe('create');
    const bad = gameReducer(placeholder, { type: 'NEW_GAME', input: { ...INPUT, name: '' }, seed: 5 });
    expect(bad).toBe(placeholder);

    const s = createNewGame(INPUT, 123, '2026-01-01T00:00:00.000Z');
    expect(s.phase).toBe('childhood');
    expect(s.character.age).toBe(0);
    expect(s.turn).toBe(1);
    expect(s.seed).toBe(123);
    expect(s.character.name).toBe('Arka');
    expect(s.grimoire.attribute).toBe('fire');
    expect(s.childhood.eventId).toBe('bayi-0');
    expect(getChildhoodEvent(s.childhood.eventId)).toBeTruthy();
    expect(s.childhood.step).toBe('event');
    expect(s.journal).toHaveLength(1);
    expect(s.journal[0]?.judul).toBe('Takdir Dimulai');
    expect(s.journal[0]?.usia).toBe(0);
    // placeholder tidak pernah disimpan: fase create bukan state permainan
    expect(serializeState(placeholder)).not.toContain('"phase":"childhood"');
  });

  it('seed sama menghasilkan permainan identik; seed beda dapat mengundi garis keturunan berbeda', () => {
    const a = createNewGame(INPUT, 777, '2026-01-01T00:00:00.000Z');
    const b = createNewGame(INPUT, 777, '2026-01-01T00:00:00.000Z');
    expect(a).toEqual(b);
    const seeds = new Set<string>();
    for (let seed = 1; seed <= 25; seed++) {
      seeds.add(createNewGame(INPUT, seed).character.lineage.id);
    }
    expect(seeds.size).toBeGreaterThan(1);
  });

  it('masa bayi (usia 0–5): 1 peristiwa per tahun, tanpa latihan, tanpa undian', () => {
    let state = createNewGame(INPUT, 42);
    const firstEvent = getChildhoodEvent(state.childhood.eventId)!;
    expect(firstEvent.id).toBe('bayi-0');

    // Pilihan peristiwa bayi
    const next = apply(state, { type: 'CHILDHOOD_CHOOSE', index: 0 });
    expect(next.childhood.step).toBe('consequence');
    expect(next.childhood.chosenIndex).toBe(0);
    expect(next.childhood.yearSummary.length).toBeGreaterThan(0);
    expect(next.eventHistory[firstEvent.id]).toBe(1);
    expect(next.journal.length).toBeGreaterThan(state.journal.length);
    // tidak bisa memilih dua kali
    expect(apply(next, { type: 'CHILDHOOD_CHOOSE', index: 1 })).toBe(next);

    // Bayi tidak menjalani latihan tahunan: konsekuensi langsung ke akhir tahun.
    state = apply(next, { type: 'CHILDHOOD_CONTINUE' });
    expect(state.childhood.step).toBe('year-end');
    expect(apply(state, { type: 'CHILDHOOD_TRAIN', trainingId: 'fisik' })).toBe(state);

    const nextYear = apply(state, { type: 'CHILDHOOD_NEXT_YEAR' });
    expect(nextYear.childhood.age).toBe(1);
    expect(nextYear.character.age).toBe(1);
    expect(nextYear.turn).toBe(2);
    expect(nextYear.childhood.step).toBe('event');
    expect(nextYear.childhood.eventId).toBe('bayi-1');
    expect(nextYear.childhood.trainingPicks).toEqual([]);

    // Usia 5 berakhir -> usia 6 mulai diundi dari peristiwa masa kecil (bukan bayi).
    let s = nextYear;
    for (let age = 1; age < 5; age++) {
      s = apply(apply(apply(s, { type: 'CHILDHOOD_CHOOSE', index: 0 }), { type: 'CHILDHOOD_CONTINUE' }), {
        type: 'CHILDHOOD_NEXT_YEAR',
      });
    }
    expect(s.childhood.age).toBe(5);
    expect(s.childhood.eventId).toBe('bayi-5');
    s = apply(apply(apply(s, { type: 'CHILDHOOD_CHOOSE', index: 0 }), { type: 'CHILDHOOD_CONTINUE' }), {
      type: 'CHILDHOOD_NEXT_YEAR',
    });
    expect(s.childhood.age).toBe(6);
    expect(s.childhood.eventId.startsWith('bayi-')).toBe(false);
    expect(getChildhoodEvent(s.childhood.eventId)).toBeTruthy();
  });

  it('masa kecil (usia 6–14): 1 tahun = 1 event + 2 latihan; usia 15 selesai', () => {
    let state = toChildhoodAge6(42);
    expect(state.childhood.age).toBe(6);

    // Pilihan event
    const next = apply(state, { type: 'CHILDHOOD_CHOOSE', index: 0 });
    expect(next.childhood.step).toBe('consequence');
    expect(next.childhood.chosenIndex).toBe(0);
    state = apply(next, { type: 'CHILDHOOD_CONTINUE' });
    expect(state.childhood.step).toBe('training');

    state = apply(state, { type: 'CHILDHOOD_TRAIN', trainingId: 'fisik' });
    expect(state.childhood.step).toBe('training');
    expect(state.childhood.trainingPicks).toEqual(['fisik']);
    // tidak bisa memilih latihan sama dua kali
    expect(apply(state, { type: 'CHILDHOOD_TRAIN', trainingId: 'fisik' })).toBe(state);
    // latihan tidak dikenal diabaikan
    expect(apply(state, { type: 'CHILDHOOD_TRAIN', trainingId: 'naga' })).toBe(state);

    state = apply(state, { type: 'CHILDHOOD_TRAIN', trainingId: 'sihir' });
    expect(state.childhood.step).toBe('year-end');
    expect(state.childhood.trainingPicks).toEqual(['fisik', 'sihir']);
    // latihan ketiga ditolak
    expect(apply(state, { type: 'CHILDHOOD_TRAIN', trainingId: 'belajar' })).toBe(state);

    const nextYear = apply(state, { type: 'CHILDHOOD_NEXT_YEAR' });
    expect(nextYear.childhood.age).toBe(7);
    expect(nextYear.character.age).toBe(7);
    expect(nextYear.turn).toBe(state.turn + 1);
    expect(nextYear.childhood.step).toBe('event');
    expect(nextYear.childhood.yearSummary).toEqual([]);
    expect(nextYear.childhood.trainingPicks).toEqual([]);
    expect(nextYear.childhood.eventId).toBeTruthy();
  });

  it('masa bayi + masa kecil penuh: usia 0..14, event bervariasi, dan cooldown dihormati', () => {
    const { state, agesSeen } = playChildhood(createNewGame(INPUT, 2024));
    expect(agesSeen).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]);
    expect(state.phase).toBe('story');
    expect(state.character.age).toBe(15);
    expect(state.character.level).toBeGreaterThanOrEqual(1);
    expect(Object.keys(state.eventHistory).length).toBeGreaterThanOrEqual(12);
    expect(Object.keys(state.eventHistory).length).toBeLessThanOrEqual(15);
    expect(CHILDHOOD_EVENTS.length).toBeGreaterThanOrEqual(10);
    // Usia 15 tidak lagi memproses aksi masa kecil
    expect(apply(state, { type: 'CHILDHOOD_NEXT_YEAR' })).toBe(state);
    expect(apply(state, { type: 'CHILDHOOD_CONTINUE' })).toBe(state);
  });

  it('alur penuh: buat karakter -> usia 15 -> grimoire -> ujian -> duel -> pasukan -> dasbor', () => {
    let state = createNewGame(INPUT, 99, '2026-01-01T00:00:00.000Z');
    state = playChildhood(state).state;
    expect(state.phase).toBe('story');

    // c1s1 -> grimoire
    state = playStoryScene(state).state;
    expect(state.phase).toBe('grimoire');
    expect(state.flags.grimoireOpened).toBeUndefined();
    // belum buka grimoire: tidak bisa lanjut
    expect(apply(state, { type: 'GRIMOIRE_CONTINUE' })).toBe(state);
    state = apply(state, { type: 'GRIMOIRE_OPEN' });
    expect(state.flags.grimoireOpened).toBe(true);
    expect(Object.keys(state.character.skillMastery).sort()).toEqual(allSkillIds('fire').sort());
    expect(apply(state, { type: 'GRIMOIRE_OPEN' })).toBe(state);
    expect(state.journal.some((j) => j.judul === 'Upacara Grimoire')).toBe(true);
    state = apply(state, { type: 'GRIMOIRE_CONTINUE' });
    expect(state.phase).toBe('story');
    expect(state.story.sceneIndex).toBe(1);

    // c1s2 -> c1s3 -> exam
    state = playStoryScene(state).state;
    expect(state.phase).toBe('story');
    expect(state.story.sceneIndex).toBe(2);
    expect(state.story.revealed).toBe(1);

    state = playStoryScene(state).state;
    expect(state.phase).toBe('exam');
    expect(state.exam?.step).toBe(0);
    expect(state.exam?.results).toEqual([]);
    expect(state.story.sceneIndex).toBe(3);

    // aksi ujian sebelum memilih tidak berpengaruh
    expect(apply(state, { type: 'EXAM_CONTINUE' })).toBe(state);

    state = playExam(state);
    expect(state.phase).toBe('story');
    expect(state.exam?.results).toHaveLength(4);
    expect(state.exam?.step).toBe(4);
    expect(state.exam?.pending).toBeNull();
    expect(state.story.sceneIndex).toBe(3);
    expect(state.story.revealed).toBe(1);
    const practiceTotal = (state.exam?.results ?? []).reduce((sum, r) => sum + r.score, 0);
    expect(practiceTotal).toBeGreaterThanOrEqual(0);
    expect(practiceTotal).toBeLessThanOrEqual(60);

    // c1s4 -> battle
    state = playStoryScene(state).state;
    expect(state.phase).toBe('battle');
    expect(state.battle?.enemy.name).toBe('Kael');
    expect(state.battle?.enemy.level).toBe(state.character.level);
    expect(state.battle?.status).toBe('ongoing');
    expect(state.battle?.player.name).toBe('Arka');

    // BATTLE_FINISH ditolak saat duel masih berjalan
    expect(apply(state, { type: 'BATTLE_FINISH' })).toBe(state);
    const battleRes = playBattle(state);
    state = battleRes.state;
    expect(battleRes.actions).toBeGreaterThan(0);
    expect(['won', 'lost', 'fled']).toContain(state.battle?.status);
    // aksi setelah duel selesai ditolak
    expect(apply(state, { type: 'BATTLE_ACTION', action: { type: 'basic' } })).toBe(state);

    state = apply(state, { type: 'BATTLE_FINISH' });
    expect(state.phase).toBe('squad');
    expect(state.battle).toBeNull();
    expect(state.exam?.duel).not.toBeNull();
    expect(state.exam?.total).toBeGreaterThanOrEqual(0);
    expect(state.exam?.total).toBeLessThanOrEqual(100);
    expect(state.exam?.total).toBe(practiceTotal + (state.exam?.duel?.score ?? 0));
    expect(state.offers.length).toBeGreaterThanOrEqual(2);
    expect(state.offers.length).toBeLessThanOrEqual(4);
    expect(state.offers).toContain('black-bulls');
    expect(state.story.sceneIndex).toBe(4);
    expect(state.story.revealed).toBe(1);
    expect(state.journal.some((j) => j.judul === 'Duel Ujian')).toBe(true);

    // c1s5: baca sampai habis
    const scene5 = CHAPTER1.scenes[4]!;
    let guard = 0;
    while (state.story.revealed < scene5.blocks.length && guard < 10) {
      guard += 1;
      state = apply(state, { type: 'STORY_NEXT' });
    }
    expect(state.story.revealed).toBe(scene5.blocks.length);
    // belum memilih pasukan: SQUAD_CONTINUE ditolak
    expect(apply(state, { type: 'SQUAD_CONTINUE' })).toBe(state);
    // indeks tidak valid ditolak
    expect(apply(state, { type: 'SQUAD_CHOOSE', index: 99 })).toBe(state);

    const repBefore = state.character.stats.reputation;
    const offered = state.offers[0]!;
    state = apply(state, { type: 'SQUAD_CHOOSE', index: 0 });
    expect(state.character.squad).toBe(offered);
    expect(state.character.rank).toBe('Junior Kelas 5');
    expect(state.character.stats.reputation).toBe(Math.min(200, repBefore + 2));
    expect(state.flags[`bergabung_${offered}`]).toBe(true);
    expect(state.story.chosenIndex).toBe(0);
    expect(state.journal.some((j) => j.judul.startsWith('Bergabung dengan'))).toBe(true);
    // memilih dua kali ditolak
    expect(apply(state, { type: 'SQUAD_CHOOSE', index: 1 })).toBe(state);

    state = apply(state, { type: 'SQUAD_CONTINUE' });
    expect(state.phase).toBe('dashboard');

    // Dasbor: alokasi poin atribut
    const withPoints: GameState = { ...state, character: { ...state.character, attrPoints: 2 } };
    const before = withPoints.character.stats;
    const allocated = apply(withPoints, { type: 'ALLOCATE_STAT', stat: 'maxHp' });
    expect(allocated.character.stats.maxHp).toBe(before.maxHp + 8);
    expect(allocated.character.stats.hp).toBe(before.hp + 8);
    expect(allocated.character.attrPoints).toBe(1);
    const noPointState: GameState = { ...state, character: { ...state.character, attrPoints: 0 } };
    const noPoints = apply(noPointState, { type: 'ALLOCATE_STAT', stat: 'magicPower' });
    expect(noPoints).toBe(noPointState);
    // aksi fase lama tidak berpengaruh di dasbor
    expect(apply(state, { type: 'STORY_NEXT' })).toBe(state);
    expect(apply(state, { type: 'CHILDHOOD_CHOOSE', index: 0 })).toBe(state);
    expect(apply(state, { type: 'EXAM_CHOOSE', optionId: 'x' })).toBe(state);
  });

  it('menyimpan di tengah permainan lalu memuat & melanjutkan memberi hasil identik', () => {
    // Jalur A: langsung
    const direct = playChildhood(createNewGame(INPUT, 555, '2026-01-01T00:00:00.000Z')).state;
    const directEnd = playStoryScene(direct).state;

    // Jalur B: simpan di tengah masa kecil, parse, LOAD_STATE, lanjutkan
    let mid = createNewGame(INPUT, 555, '2026-01-01T00:00:00.000Z');
    mid = apply(mid, { type: 'CHILDHOOD_CHOOSE', index: 0 });
    mid = apply(mid, { type: 'CHILDHOOD_CONTINUE' });
    mid = apply(mid, { type: 'CHILDHOOD_TRAIN', trainingId: 'fisik' });
    const saved = serializeState(mid, '2026-01-01T01:00:00.000Z');
    const parsed = parseSave(saved);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    const loaded = apply(createPlaceholderState(), { type: 'LOAD_STATE', state: parsed.state });
    expect(loaded).toEqual(mid);

    const resumed = playChildhood(loaded).state;
    expect(resumed).toEqual(direct);
    const resumedEnd = playStoryScene(resumed).state;
    expect(resumedEnd).toEqual(directEnd);

    // Simpan di tengah duel, muat, lanjutkan sampai selesai tetap sama
    let battleState = resumedEnd;
    battleState = apply(battleState, { type: 'GRIMOIRE_OPEN' });
    battleState = apply(battleState, { type: 'GRIMOIRE_CONTINUE' });
    battleState = playStoryScene(battleState).state;
    battleState = playStoryScene(battleState).state;
    battleState = playExam(battleState);
    battleState = playStoryScene(battleState).state;
    battleState = apply(battleState, { type: 'BATTLE_ACTION', action: { type: 'basic' } });
    const battleSaved = parseSave(serializeState(battleState));
    expect(battleSaved.ok).toBe(true);
    if (!battleSaved.ok) return;
    const continued = playBattle(battleSaved.state).state;
    const directBattle = playBattle(battleState).state;
    expect(continued).toEqual(directBattle);
  });
});
