import { EXAM_DATA, getAttribute } from '../data';
import { examScoreTier } from '../game/exam';
import { STAT_LABELS } from '../game/progression';
import { useGame } from '../state/GameContext';
import type { StatKey } from '../types/game';
import { Icon, type IconName } from '../components/Icon';
import { SceneBackground } from '../components/SceneBackground';

const STAT_ICON: Record<string, IconName> = {
  speed: 'footprints',
  magicPower: 'bolt',
  intelligence: 'bookOpen',
  defense: 'shield',
  strength: 'swords',
  luck: 'star',
  maxMana: 'sparkles',
  maxHp: 'heart',
  hp: 'heart',
  mana: 'sparkles',
  reputation: 'flag',
  yul: 'coin',
  exp: 'star',
};

const STAT_EXTRA: Partial<Record<StatKey, string>> = {
  speed: 'Kecepatan & keseimbangan',
  magicPower: 'Kekuatan sihir & kendali mana',
  intelligence: 'Strategi & pemahaman',
  defense: 'Ketahanan & ketenangan',
  strength: 'Tenaga fisik',
  luck: 'Keberuntungan',
};

/** Ujian Masuk bagian 1–4: empat ujian praktik berbasis statistik (masing-masing 15 poin). */
export function ExamScreen() {
  const { state, dispatch, play } = useGame();
  if (!state || state.phase !== 'exam') return null;
  const exam = state.exam;
  if (!exam) {
    return (
      <section className="panel p-4">
        <p className="text-sm text-rose">Data ujian tidak ditemukan. Muat ulang simpanan atau mulai game baru.</p>
      </section>
    );
  }

  const attr = getAttribute(state.character.attribute);
  const test = EXAM_DATA.tests[exam.step];
  const pending = exam.pending;
  const practiceTotal = exam.results.reduce((sum, r) => sum + r.score, 0);
  const totalTests = EXAM_DATA.tests.length;
  const isLastTest = exam.step >= totalTests - 1;

  return (
    <div className="relative overflow-hidden rounded-2xl">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-full">
        <SceneBackground variant="exam" accent={attr.color} />
      </div>

      <div className="relative z-10 space-y-4 p-3 sm:p-4">
        <div className="panel flex flex-wrap items-center gap-3 px-4 py-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-gold/40 bg-gold/10 text-gold">
            <Icon name={pending ? 'star' : 'target'} size={20} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="section-label">Ujian Masuk Magic Knights</p>
            <h1 className="font-display text-2xl leading-tight text-silver sm:text-3xl">
              {pending ? 'Hasil Ujian Praktik' : `Ujian Praktik ${Math.min(exam.step + 1, totalTests)}/${totalTests} — ${test?.name ?? ''}`}
            </h1>
          </div>
          <span className="chip"><Icon name="target" size={12} className="text-gold" /> Praktik {practiceTotal}/{totalTests * 15}</span>
          <span className="chip"><Icon name="swords" size={12} className="text-gold" /> Duel 40</span>
          <span className="chip">Maks. 100</span>
        </div>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_270px] lg:items-start">
          <div className="min-w-0">
            {pending ? (
              <section className="panel anim-rise p-4" aria-labelledby="exam-result-title">
                <p className="section-label">Penilaian Juri</p>
                <h2 id="exam-result-title" className="mt-0.5 font-display text-2xl leading-tight text-gold sm:text-3xl">{pending.name}</h2>
                <p className="mt-2 rounded-xl border border-amethyst/40 bg-night/50 px-3 py-2 text-xs italic text-steel">“{pending.chosenLabel}”</p>

                <div className="mt-4 flex flex-wrap items-center gap-4">
                  <div className="flex items-baseline gap-1">
                    <span className="font-display text-6xl leading-none text-gold text-shadow-gold">{pending.score}</span>
                    <span className="text-lg text-steel">/ {pending.maxScore}</span>
                  </div>
                  <div className="min-w-0">
                    <span className={`chip ${pending.score >= pending.maxScore - 2 ? '!border-gold/70 !bg-gold/15 !text-gold' : pending.score >= 10 ? '!border-[#7ff0bd]/50 !bg-[#7ff0bd]/10 !text-[#c5f0dc]' : ''}`}>
                      <Icon name="star" size={12} /> {examScoreTier(pending.score)}
                    </span>
                    <p className="mt-1 text-xs text-steel">Skor ujian praktik ini akan dijumlahkan dengan tiga ujian lain dan duel (40 poin).</p>
                  </div>
                </div>

                <p className="parchment mt-4 px-4 py-3 text-[15px] leading-relaxed text-[#e8f2ec]">{pending.text}</p>

                <div className="mt-4 flex justify-end">
                  <button
                    type="button"
                    className="btn-gold"
                    onClick={() => {
                      play('confirm');
                      dispatch({ type: 'EXAM_CONTINUE' });
                    }}
                  >
                    {isLastTest ? 'Lanjut ke Adegan Duel' : 'Ujian Praktik Berikutnya'} <Icon name="arrowRight" size={16} />
                  </button>
                </div>
              </section>
            ) : test ? (
              <section className="panel anim-rise p-4" aria-labelledby="exam-test-title">
                <p className="section-label">Bagian {exam.step + 1} dari {totalTests}</p>
                <h2 id="exam-test-title" className="mt-0.5 font-display text-2xl leading-tight text-gold sm:text-3xl">{test.name}</h2>
                <p className="mt-2 text-sm leading-relaxed text-silver/90">{test.description}</p>
                <p className="mt-3 rounded-xl border border-amethyst/40 bg-night/50 px-3 py-2 text-xs leading-relaxed text-steel">
                  {EXAM_DATA.intro} Nilai tiap ujian praktik maksimal {test.maxScore} poin, dipengaruhi statistik pilihanmu
                  dan strategi yang kamu ambil di cerita.
                </p>

                <p className="mb-2 mt-4 text-xs font-bold uppercase tracking-wider text-steel">Pilih pendekatanmu</p>
                <div className="space-y-2">
                  {test.options.map((option, index) => (
                    <button
                      key={option.id}
                      type="button"
                      className="choice-card group"
                      onClick={() => {
                        play('click');
                        dispatch({ type: 'EXAM_CHOOSE', optionId: option.id });
                      }}
                    >
                      <span className="flex items-start gap-3">
                        <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-gold/30 bg-gold/10 text-gold`}>
                          <Icon name={STAT_ICON[option.stat] ?? 'sparkles'} size={17} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-bold text-silver group-hover:text-white">
                              {String.fromCharCode(65 + index)}. {option.label}
                            </span>
                            <span className="chip !border-gold/40 !px-2 !py-0.5 !text-[10px] !text-gold">
                              {STAT_LABELS[option.stat]} {state.character.stats[option.stat]}
                            </span>
                          </span>
                          <span className="mt-1 block text-xs leading-relaxed text-steel">{option.description}</span>
                          {STAT_EXTRA[option.stat] && (
                            <span className="mt-0.5 block text-[10px] text-steel/80">Diuji lewat: {STAT_EXTRA[option.stat]}</span>
                          )}
                        </span>
                        <Icon name="chevronRight" size={18} className="mt-1 shrink-0 text-steel group-hover:text-gold" />
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            ) : (
              <section className="panel p-4">
                <p className="text-sm text-rose">Data ujian praktik tidak ditemukan.</p>
              </section>
            )}
          </div>

          {/* Panel samping: progres ujian */}
          <aside className="panel space-y-3 p-3 lg:sticky lg:top-16">
            <div>
              <p className="section-label mb-2">Rincian Ujian</p>
              <ul className="space-y-1.5">
                {EXAM_DATA.tests.map((t, i) => {
                  const done = exam.results[i];
                  const active = i === exam.step && !pending;
                  return (
                    <li
                      key={t.id}
                      className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs ${
                        done
                          ? 'border-[#7ff0bd]/40 bg-[#7ff0bd]/10 text-silver'
                          : active
                            ? 'border-gold/60 bg-gold/10 text-silver'
                            : 'border-amethyst/40 bg-night/40 text-steel'
                      }`}
                    >
                      {done ? (
                        <Icon name="check" size={14} className="shrink-0 text-[#7ff0bd]" />
                      ) : active ? (
                        <Icon name="play" size={13} className="shrink-0 text-gold" />
                      ) : (
                        <Icon name="lock" size={13} className="shrink-0 opacity-60" />
                      )}
                      <span className="min-w-0 flex-1 truncate">{t.name}</span>
                      <span className="shrink-0 tabular-nums font-semibold">{done ? `${done.score}/${t.maxScore}` : `maks ${t.maxScore}`}</span>
                    </li>
                  );
                })}
                <li className="flex items-center gap-2 rounded-lg border border-amethyst/40 bg-night/40 px-2.5 py-1.5 text-xs text-steel">
                  <Icon name="swords" size={13} className="shrink-0" />
                  <span className="min-w-0 flex-1">Duel 1v1 melawan Kael</span>
                  <span className="shrink-0 font-semibold">maks 40</span>
                </li>
              </ul>
            </div>
            <div className="rounded-xl border border-amethyst/40 bg-plum/40 px-3 py-2 text-[11px] leading-relaxed text-steel">
              <p className="font-bold uppercase tracking-wider text-gold">Cara nilai</p>
              <p className="mt-1">
                Empat ujian praktik masing-masing 15 poin (total 60). Duel bernilai 40 poin untuk kemenangan, atau porsi
                poin bila kalah/mundur. Total maksimal 100 poin.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
