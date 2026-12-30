import { useEffect, useState } from 'react';
import { CHAPTER1, CHAPTER2, CHAPTER3, CHAPTER4, CHAPTER5, CHAPTER6, CHAPTER7, CHAPTER8, CHAPTER9, CHAPTER10, CHAPTER11, getAttribute } from '../data';
import { formatEffectSummary } from '../game/progression';
import { toRoman } from '../game/roman';
import { useGame } from '../state/GameContext';
import type { StoryBlock } from '../types/game';
import { Icon } from '../components/Icon';
import { Modal } from '../components/Modal';
import { NpcPortrait } from '../components/NpcPortrait';
import { PixelAvatar } from '../components/PixelAvatar';
import { SceneBackground, type SceneVariant } from '../components/SceneBackground';

const SCENE_VARIANT: Record<string, SceneVariant> = {
  c1s1: 'tower',
  c1s2: 'exam',
  c1s3: 'exam',
  c1s4: 'arena',
  c1s5: 'squad',
  c2s1: 'hub',
  c2s2: 'village',
  c2s3: 'village',
  c2s4: 'arena',
  c2s5: 'hub',
  c3s1: 'hub',
  c3s2: 'tower',
  c3s3: 'home',
  c3s4: 'arena',
  c3s5: 'hub',
  c4s1: 'hub',
  c4s2: 'squad',
  c4s3: 'exam',
  c4s4: 'arena',
  c4s5: 'hub',
  c5s1: 'village',
  c5s2: 'tower',
  c5s3: 'exam',
  c5s4: 'arena',
  c5s5: 'hub',
  c6s1: 'village',
  c6s2: 'village',
  c6s3: 'arena',
  c6s4: 'arena',
  c6s5: 'hub',
  c7s1: 'hub',
  c7s2: 'arena',
  c7s3: 'squad',
  c7s4: 'arena',
  c7s5: 'hub',
  c8s1: 'hub',
  c8s2: 'arena',
  c8s3: 'village',
  c8s4: 'arena',
  c8s5: 'hub',
  c9s1: 'hub',
  c9s2: 'village',
  c9s3: 'arena',
  c9s4: 'arena',
  c9s5: 'hub',
  c10s1: 'hub',
  c10s2: 'tower',
  c10s3: 'arena',
  c10s4: 'tower',
  c10s5: 'hub',
  c11s1: 'hub',
  c11s2: 'tower',
  c11s3: 'arena',
  c11s4: 'arena',
  c11s5: 'village',
};

function chapterById(id: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11) {
  if (id === 11) return CHAPTER11;
  if (id === 10) return CHAPTER10;
  if (id === 9) return CHAPTER9;
  if (id === 8) return CHAPTER8;
  if (id === 7) return CHAPTER7;
  if (id === 6) return CHAPTER6;
  if (id === 5) return CHAPTER5;
  if (id === 4) return CHAPTER4;
  if (id === 3) return CHAPTER3;
  if (id === 2) return CHAPTER2;
  return CHAPTER1;
}

function blockSpeaker(block: StoryBlock, characterName: string): string {
  if (block.type === 'dialog') return block.speaker ?? '???';
  if (block.type === 'thought') return characterName;
  return 'Narasi';
}

function Typewriter({ text, instant, skipSignal }: { text: string; instant: boolean; skipSignal: number }) {
  const [count, setCount] = useState(instant ? text.length : 0);

  useEffect(() => {
    if (instant) {
      setCount(text.length);
      return;
    }
    setCount(0);
    const id = window.setInterval(() => {
      setCount((prev) => (prev >= text.length ? prev : Math.min(text.length, prev + 2)));
    }, 16);
    return () => window.clearInterval(id);
  }, [text, instant]);

  useEffect(() => {
    if (skipSignal > 0) setCount(text.length);
  }, [skipSignal, text]);

  return (
    <>
      {text.slice(0, count)}
      {count < text.length && <span className="ms-0.5 inline-block animate-flicker text-gold">▍</span>}
    </>
  );
}

/** Tampilan visual novel untuk Chapter 1–10: latar, potret pembicara, kotak dialog, pilihan. */
export function StoryScreen() {
  const { state, dispatch, settings, play } = useGame();
  const [showHistory, setShowHistory] = useState(false);
  const [fastText, setFastText] = useState(false);
  const [skipSignal, setSkipSignal] = useState(0);

  const revealed = state?.story.revealed ?? 0;
  const sceneIndex = state?.story.sceneIndex ?? 0;
  useEffect(() => {
    setSkipSignal(0);
  }, [revealed, sceneIndex]);

  if (!state || state.phase !== 'story') return null;
  const chapter = chapterById(state.story.chapter);
  const scene = chapter.scenes[state.story.sceneIndex];
  if (!scene) {
    return (
      <section className="panel p-4">
        <p className="text-sm text-rose">Adegan cerita tidak ditemukan. Muat ulang simpanan atau mulai game baru.</p>
      </section>
    );
  }

  const character = state.character;
  const attr = getAttribute(character.attribute);
  const blocks = scene.blocks;
  const revealedBlocks = blocks.slice(0, Math.min(revealed, blocks.length));
  const current = revealedBlocks[revealedBlocks.length - 1];
  const allRevealed = revealed >= blocks.length;
  const chosen = state.story.chosenIndex !== null ? scene.choices[state.story.chosenIndex] : undefined;
  const instant = fastText || settings.reduceAnimations;
  const variant = SCENE_VARIANT[scene.id] ?? 'hub';

  const continueLabel =
    chapter.id !== 1
      ? scene.onComplete === 'dashboard'
        ? 'Kembali ke Dasbor'
        : 'Lanjut'
      : scene.onComplete === 'grimoire'
        ? 'Menuju Upacara Grimoire'
        : scene.onComplete === 'exam'
          ? 'Menuju Ujian Masuk'
          : scene.onComplete === 'battle'
            ? 'Menuju Arena Duel'
            : 'Lanjut';

  const next = () => {
    play('click');
    dispatch({ type: 'STORY_NEXT' });
  };
  const skipAll = () => {
    play('click');
    for (let i = revealed; i < blocks.length; i++) dispatch({ type: 'STORY_NEXT' });
  };

  return (
    <div className="space-y-3">
      {/* Panggung visual novel */}
      <section className="relative overflow-hidden rounded-2xl border border-amethyst/50" aria-label={`Adegan: ${scene.title}`}>
        <div className="relative min-h-[300px] sm:min-h-[350px]">
          <SceneBackground variant={variant} accent={attr.color} />
          <div className="absolute inset-0 flex flex-col">
            {/* Bilah judul adegan */}
            <div className="flex flex-wrap items-center gap-2 px-4 pt-3">
              <span className="chip !border-gold/50 !bg-night/70 !text-gold">
                <Icon name="clover" size={12} /> Adegan {sceneIndex + 1} dari {chapter.scenes.length}
              </span>
              <span className="chip !bg-night/70">Chapter {chapter.id} · {scene.title}</span>
              <span className="chip !bg-night/70">Tahun {toRoman(character.age)}</span>
              <span className="ms-auto flex gap-1.5">
                <button
                  type="button"
                  className="btn-soft !bg-night/70 !px-2.5 !py-1.5 !text-[11px]"
                  onClick={() => setFastText((v) => !v)}
                  aria-pressed={fastText}
                >
                  <Icon name="bolt" size={13} /> {fastText ? 'Teks instan: aktif' : 'Percepat teks'}
                </button>
                <button
                  type="button"
                  className="btn-soft !bg-night/70 !px-2.5 !py-1.5 !text-[11px]"
                  onClick={() => setShowHistory(true)}
                >
                  <Icon name="parchment" size={13} /> Riwayat
                </button>
              </span>
            </div>

            {/* Karakter di panggung */}
            <div className="flex flex-1 items-end justify-center gap-6 px-4 pb-1 pt-3 sm:justify-end sm:pe-10">
              {current?.type === 'dialog' && current.speaker && (
                <div key={`npc-${revealed}`} className="anim-rise flex flex-col items-center">
                  <NpcPortrait name={current.speaker} size={112} accent="#f2c96b" className="drop-shadow-[0_18px_24px_rgba(0,0,0,0.7)]" />
                  <span className="mt-1 rounded-full border border-gold/50 bg-night/85 px-3 py-0.5 text-xs font-bold text-gold">
                    {current.speaker}
                  </span>
                </div>
              )}
              {current?.type === 'thought' && (
                <div key={`me-${revealed}`} className="anim-rise flex flex-col items-center">
                  <PixelAvatar appearance={character.appearance} gender={character.gender} size={112} accent={attr.color} attribute={character.attribute} className="drop-shadow-[0_10px_0_rgba(0,0,0,0.4)]" />
                  <span className="mt-1 rounded-full border px-3 py-0.5 text-xs font-bold" style={{ borderColor: attr.color, color: attr.color, backgroundColor: 'rgba(8,18,16,0.85)' }}>
                    {character.name}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Kotak dialog */}
        <div className="relative z-10 -mt-2 px-3 pb-3 sm:px-5 sm:pb-5">
          {!current ? (
            <div className="vn-box p-4">
              <p className="text-sm text-silver">Siap membaca adegan ini?</p>
              <button type="button" className="btn-primary mt-3" onClick={next}>
                Mulai membaca <Icon name="arrowRight" size={16} />
              </button>
            </div>
          ) : (
            <div className="vn-box block w-full p-4 text-left sm:p-5">
              <div className="mb-2 flex items-center gap-2">
                <span
                  className={`rounded-md px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${
                    current.type === 'dialog'
                      ? 'bg-gradient-to-r from-magenta to-rose text-white'
                      : current.type === 'thought'
                        ? 'bg-grape text-silver'
                        : 'bg-gold/20 text-gold'
                  }`}
                >
                  {blockSpeaker(current, character.name)}
                </span>
                <span className="text-[11px] tabular-nums text-steel">
                  {Math.min(revealed, blocks.length)} / {blocks.length}
                </span>
              </div>
              <p
                className={`min-h-[3.5rem] cursor-pointer text-[15px] leading-relaxed sm:text-base ${current.type === 'thought' ? 'italic text-silver/90' : 'text-silver'}`}
                onClick={() => setSkipSignal((n) => n + 1)}
                title="Klik untuk menampilkan seluruh teks"
              >
                <Typewriter key={`${sceneIndex}-${revealed}`} text={current.text} instant={instant} skipSignal={skipSignal} />
              </p>
              {!allRevealed && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] text-steel">Klik teks untuk menyelesaikan tulisan · Lanjut untuk baris berikutnya</span>
                  <span className="flex gap-2">
                    <button type="button" className="btn-soft !px-3 !py-1.5 !text-xs" onClick={skipAll}>
                      Lewati adegan <Icon name="chevronRight" size={14} />
                    </button>
                    <button type="button" className="btn-primary !px-4 !py-1.5 !text-xs" onClick={next}>
                      Lanjut <Icon name="arrowRight" size={14} />
                    </button>
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Pilihan / hasil pilihan */}
      {current && allRevealed && scene.choices.length > 0 && !chosen && (
        <section className="panel anim-rise p-4" aria-labelledby="choice-title">
          <p id="choice-title" className="section-label mb-2">Apa yang kamu lakukan?</p>
          <div className="space-y-2">
            {scene.choices.map((choice, index) => {
              const effects = formatEffectSummary(choice.efekStat);
              return (
                <button
                  key={choice.id}
                  type="button"
                  className="choice-card group"
                  onClick={() => {
                    play('confirm');
                    dispatch({ type: 'STORY_CHOOSE', index });
                  }}
                >
                  <span className="flex items-start gap-3">
                    <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg border border-amethyst/60 bg-night/60 text-[11px] font-bold text-gold">
                      {String.fromCharCode(65 + index)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold leading-snug text-silver group-hover:text-white">{choice.teks}</span>
                      {effects.length > 0 && (
                        <span className="mt-1.5 flex flex-wrap gap-1.5">
                          {effects.map((line) => (
                            <span key={line} className="chip !px-2 !py-0.5 !text-[10px]">{line}</span>
                          ))}
                        </span>
                      )}
                    </span>
                    <Icon name="chevronRight" size={18} className="mt-0.5 shrink-0 text-steel group-hover:text-gold" />
                  </span>
                </button>
              );
            })}
          </div>
          <p className="mt-3 text-[11px] text-steel">
            {chapter.id === 1
              ? 'Setiap pilihan punya konsekuensi statistik, hubungan, atau flag cerita yang memengaruhi ujian dan tawaran pasukan.'
              : chapter.id === 2
                ? 'Setiap pilihan punya konsekuensi statistik dan catatan cerita yang memengaruhi takdirmu.'
                : chapter.id === 3
                  ? 'Setiap pilihan punya konsekuensi statistik dan catatan cerita yang memengaruhi harta serta nama pasukanmu.'
                  : chapter.id === 4
                    ? 'Setiap pilihan punya konsekuensi statistik dan catatan cerita yang memengaruhi nama pasukanmu di ibu kota.'
                    : 'Setiap pilihan punya konsekuensi statistik dan catatan cerita yang memengaruhi batu sihir serta keselamatan pasukanmu.'}
          </p>
        </section>
      )}

      {current && allRevealed && (chosen || scene.choices.length === 0) && (
        <section className="panel anim-rise p-4" aria-labelledby="result-title">
          <p id="result-title" className="section-label mb-2">{chosen ? 'Konsekuensi' : 'Penutup'}</p>
          {chosen ? (
            <>
              <p className="rounded-xl border border-amethyst/40 bg-night/50 px-3 py-2 text-xs italic text-steel">“{chosen.teks}”</p>
              <p className="parchment mt-3 px-4 py-3 text-[15px] leading-relaxed text-[#e8f2ec]">{chosen.hasil}</p>
              {formatEffectSummary(chosen.efekStat).length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {formatEffectSummary(chosen.efekStat).map((line) => (
                    <span key={line} className="chip !border-[#7ff0bd]/40 !bg-[#7ff0bd]/10 !text-[#c5f0dc]">
                      <Icon name="sparkles" size={11} /> {line}
                    </span>
                  ))}
                </div>
              )}
            </>
          ) : (
            <p className="parchment px-4 py-3 text-[15px] leading-relaxed text-[#e8f2ec]">
              {chapter.id === 2
                ? 'Misi Pertama telah tuntas. Tekan tombol di bawah untuk kembali ke dasbor dan menerima hadiah.'
                : chapter.id === 3
                  ? 'Eksplorasi Dungeon telah tuntas. Tekan tombol di bawah untuk kembali ke dasbor dan menerima hadiah.'
                  : chapter.id === 4
                    ? 'Serangan Ibu Kota telah digagalkan. Tekan tombol di bawah untuk kembali ke dasbor dan menerima hadiah.'
                    : chapter.id === 5
                      ? 'Kuil Bawah Laut telah tersegel. Tekan tombol di bawah untuk kembali ke dasbor dan menerima hadiah.'
                      : 'Adegan ini selesai.'}
            </p>
          )}
          <div className="mt-4 flex justify-end">
            <button
              type="button"
              className="btn-gold"
              onClick={() => {
                play('confirm');
                dispatch({ type: 'STORY_CONTINUE' });
              }}
            >
              {continueLabel} <Icon name="arrowRight" size={16} />
            </button>
          </div>
        </section>
      )}

      {/* Riwayat dialog */}
      {showHistory && (
        <Modal title="Riwayat Dialog" subtitle={`${scene.title} · ${revealedBlocks.length} baris terbaca`} icon="parchment" onClose={() => setShowHistory(false)} size="md">
          {revealedBlocks.length === 0 ? (
            <p className="text-sm text-steel">Belum ada dialog yang terbaca.</p>
          ) : (
            <ol className="space-y-2">
              {revealedBlocks.map((block, i) => (
                <li key={i} className="panel-soft px-3 py-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-gold">{blockSpeaker(block, character.name)}</p>
                  <p className={`mt-0.5 text-sm leading-relaxed ${block.type === 'thought' ? 'italic text-silver/85' : 'text-silver'}`}>{block.text}</p>
                </li>
              ))}
            </ol>
          )}
        </Modal>
      )}
    </div>
  );
}
