import { TRAINING_OPTIONS, getChildhoodEvent, getTraining } from '../data';
import { availableChoiceIndices, getChoice } from '../game/events';
import { formatEffectSummary } from '../game/progression';
import { BABY_END_AGE, CHILDHOOD_END_AGE, TRAINING_PICKS_PER_YEAR } from '../game/reducer';
import { toRoman } from '../game/roman';
import { useGame } from '../state/GameContext';
import { Icon, type IconName } from '../components/Icon';
import { NpcPortrait } from '../components/NpcPortrait';
import { SceneBackground } from '../components/SceneBackground';
import { StatsPanel } from '../components/StatsPanel';

const TRAINING_ICON: Record<string, IconName> = {
  fisik: 'swords',
  sihir: 'sparkles',
  belajar: 'bookOpen',
  warga: 'heart',
  lincah: 'footprints',
  istirahat: 'shield',
};

const STEP_LABELS: { key: 'event' | 'consequence' | 'training' | 'year-end'; label: string }[] = [
  { key: 'event', label: 'Peristiwa' },
  { key: 'consequence', label: 'Konsekuensi' },
  { key: 'training', label: 'Latihan' },
  { key: 'year-end', label: 'Akhir Tahun' },
];

/** Masa bayi 0–5 (peristiwa bayi per tahun, tanpa latihan) lalu masa kecil 6–14 (peristiwa + dua latihan per tahun). */
export function ChildhoodScreen() {
  const { state, dispatch, play } = useGame();
  if (!state || state.phase !== 'childhood') return null;
  const { character, childhood } = state;
  const event = getChildhoodEvent(childhood.eventId);
  const available = event ? availableChoiceIndices(event, character, state.flags) : [];
  const chosen = event ? getChoice(event, childhood.chosenIndex) : undefined;
  const result = event && chosen ? formatEffectSummary(chosen.efekStat) : [];
  const remaining = Math.max(0, TRAINING_PICKS_PER_YEAR - childhood.trainingPicks.length);
  // Tahap 9: masa bayi (usia 0–5) tanpa tahap latihan tahunan.
  const isBaby = childhood.age <= BABY_END_AGE;
  const steps = isBaby ? STEP_LABELS.filter((s) => s.key !== 'training') : STEP_LABELS;
  const stepIndex = steps.findIndex((s) => s.key === childhood.step);

  return (
    <div className="relative">
      <div className="pointer-events-none absolute inset-x-0 -top-4 -z-10 h-[420px] overflow-hidden rounded-3xl">
        <SceneBackground variant="village" accent="#7ff0bd" />
      </div>

      <div className="space-y-4 px-0.5">
        {/* Judul babak */}
        <div className="panel flex flex-wrap items-center gap-3 px-4 py-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-gold/40 bg-gold/10 font-display text-lg text-gold">
            {toRoman(childhood.age)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="section-label">{isBaby ? 'Masa Bayi · Desa Hage' : 'Masa Kecil · Desa Hage'}</p>
            <h1 className="font-display text-2xl leading-tight text-silver sm:text-3xl">
              Usia {childhood.age} Tahun{childhood.age === 0 ? ' · Bayi' : ''}
            </h1>
          </div>
          <ol className="flex w-full flex-wrap items-center gap-1.5 sm:w-auto" aria-label="Tahap tahun ini">
            {steps.map((step, i) => (
              <li
                key={step.key}
                aria-current={i === stepIndex ? 'step' : undefined}
                className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                  i === stepIndex
                    ? 'border-gold/70 bg-gold/15 text-gold'
                    : i < stepIndex
                      ? 'border-[#7ff0bd]/40 bg-[#7ff0bd]/10 text-[#c5f0dc]'
                      : 'border-amethyst/40 bg-night/40 text-steel'
                }`}
              >
                {i + 1}. {step.label}
              </li>
            ))}
          </ol>
        </div>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start">
          <div className="min-w-0 space-y-4">
            {/* ---------- PERISTIWA ---------- */}
            {childhood.step === 'event' && event && (
              <section className="panel anim-rise overflow-hidden" aria-labelledby="event-title">
                <div className="flex items-start gap-3 border-b border-amethyst/40 bg-gradient-to-r from-grape/50 via-transparent to-transparent px-4 py-3.5">
                  <NpcPortrait name={event.judul} size={64} accent="#7ff0bd" className="shrink-0 rounded-2xl" />
                  <div className="min-w-0">
                    <p className="section-label">Peristiwa Tahun Ini</p>
                    <h2 id="event-title" className="font-display text-2xl leading-tight text-gold sm:text-3xl">{event.judul}</h2>
                  </div>
                </div>
                <div className="px-4 py-4">
                  <p className="parchment px-4 py-3 text-[15px] leading-relaxed text-[#e8f2ec]">{event.teks}</p>
                  <p className="mb-2 mt-4 text-xs font-bold uppercase tracking-wider text-steel">Apa yang kamu lakukan?</p>
                  <div className="space-y-2">
                    {event.pilihan.map((choice, index) => {
                      const enabled = available.includes(index);
                      const effects = formatEffectSummary(choice.efekStat);
                      return (
                        <button
                          key={index}
                          type="button"
                          className="choice-card group"
                          disabled={!enabled}
                          onClick={() => {
                            play('confirm');
                            dispatch({ type: 'CHILDHOOD_CHOOSE', index });
                          }}
                        >
                          <span className="flex items-start gap-3">
                            <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg border border-amethyst/60 bg-night/60 text-[11px] font-bold text-gold">
                              {String.fromCharCode(65 + index)}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block text-sm font-semibold leading-snug text-silver group-hover:text-white">{choice.teks}</span>
                              <span className="mt-1.5 flex flex-wrap gap-1.5">
                                {effects.map((line) => (
                                  <span key={line} className="chip !px-2 !py-0.5 !text-[10px]">{line}</span>
                                ))}
                                {!enabled && (
                                  <span className="chip !px-2 !py-0.5 !text-[10px] !text-rose">
                                    <Icon name="lock" size={11} /> Syarat belum terpenuhi
                                  </span>
                                )}
                              </span>
                            </span>
                            {enabled && <Icon name="chevronRight" size={18} className="mt-0.5 shrink-0 text-steel group-hover:text-gold" />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </section>
            )}

            {childhood.step === 'event' && !event && (
              <section className="panel p-4">
                <p className="text-sm text-rose">Data peristiwa tidak ditemukan. Muat ulang simpanan atau mulai game baru.</p>
              </section>
            )}

            {/* ---------- KONSEKUENSI ---------- */}
            {childhood.step === 'consequence' && (
              <section className="panel anim-rise p-4" aria-labelledby="cons-title">
                <p className="section-label">Konsekuensi Pilihan</p>
                <h2 id="cons-title" className="mt-0.5 font-display text-2xl leading-tight text-gold sm:text-3xl">{event?.judul ?? 'Hasil'}</h2>
                {chosen && (
                  <>
                    <p className="mt-3 rounded-xl border border-amethyst/40 bg-night/50 px-3 py-2 text-xs italic text-steel">
                      “{chosen.teks}”
                    </p>
                    <p className="parchment mt-3 px-4 py-3 text-[15px] leading-relaxed text-[#e8f2ec]">{chosen.hasil}</p>
                    {result.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {result.map((line) => (
                          <span key={line} className="chip !border-[#7ff0bd]/40 !bg-[#7ff0bd]/10 !text-[#c5f0dc]">
                            <Icon name="sparkles" size={11} /> {line}
                          </span>
                        ))}
                      </div>
                    )}
                  </>
                )}
                <div className="mt-4 flex justify-end">
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => {
                      play('click');
                      dispatch({ type: 'CHILDHOOD_CONTINUE' });
                    }}
                  >
                    Lanjut ke Latihan <Icon name="arrowRight" size={16} />
                  </button>
                </div>
              </section>
            )}

            {/* ---------- LATIHAN ---------- */}
            {childhood.step === 'training' && (
              <section className="panel anim-rise p-4" aria-labelledby="train-title">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="section-label">Latihan Tahunan</p>
                    <h2 id="train-title" className="font-display text-2xl leading-tight text-gold sm:text-3xl">
                      Pilih {remaining} latihan lagi
                    </h2>
                  </div>
                  <span className="chip"><Icon name="bolt" size={13} className="text-gold" /> {childhood.trainingPicks.length}/{TRAINING_PICKS_PER_YEAR} dipilih</span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-steel">
                  Pilih dua latihan berbeda setiap tahun. Latihan memberi statistik dan EXP; asal Rakyat Biasa mendapat
                  bonus EXP latihan +10%.
                </p>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {TRAINING_OPTIONS.map((training) => {
                    const picked = childhood.trainingPicks.includes(training.id);
                    const effects = formatEffectSummary(training.effects, 1 + (state.character.origin === 'commoner' ? 0.1 : 0));
                    return (
                      <button
                        key={training.id}
                        type="button"
                        className="choice-card group !p-3.5"
                        disabled={picked}
                        onClick={() => {
                          play('confirm');
                          dispatch({ type: 'CHILDHOOD_TRAIN', trainingId: training.id });
                        }}
                      >
                        <span className="flex items-start gap-3">
                          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-gold/30 bg-gold/10 text-gold">
                            <Icon name={TRAINING_ICON[training.id] ?? 'sparkles'} size={17} />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center justify-between gap-2">
                              <span className="text-sm font-bold text-silver group-hover:text-white">{training.name}</span>
                              {picked && <span className="chip !border-[#7ff0bd]/40 !bg-[#7ff0bd]/10 !px-2 !py-0.5 !text-[10px] !text-[#c5f0dc]">Sudah dipilih</span>}
                            </span>
                            <span className="mt-0.5 block text-xs leading-relaxed text-steel">{training.description}</span>
                            <span className="mt-1.5 flex flex-wrap gap-1">
                              {effects.map((line) => (
                                <span key={line} className="chip !px-2 !py-0.5 !text-[10px]">{line}</span>
                              ))}
                            </span>
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
                {childhood.trainingPicks.length > 0 && (
                  <div className="mt-3 rounded-xl border border-amethyst/40 bg-night/50 px-3 py-2">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-steel">Sudah dipilih tahun ini</p>
                    <p className="mt-1 text-sm text-silver">
                      {childhood.trainingPicks.map((id) => getTraining(id)?.name ?? id).join(' · ')}
                    </p>
                  </div>
                )}
              </section>
            )}

            {/* ---------- AKHIR TAHUN ---------- */}
            {childhood.step === 'year-end' && (
              <section className="panel anim-rise p-4" aria-labelledby="year-title">
                <p className="section-label">Akhir Tahun</p>
                <h2 id="year-title" className="font-display text-2xl leading-tight text-gold sm:text-3xl">
                  Usia {childhood.age} selesai
                </h2>
                <div className="mt-3 space-y-1.5">
                  {childhood.yearSummary.length === 0 ? (
                    <p className="text-sm text-steel">Tidak ada perubahan tercatat tahun ini.</p>
                  ) : (
                    <ul className="space-y-1.5">
                      {childhood.yearSummary.map((line, i) => (
                        <li key={i} className="flex items-start gap-2 rounded-lg border border-amethyst/40 bg-night/50 px-3 py-1.5 text-sm text-silver">
                          <Icon name="check" size={15} className="mt-0.5 shrink-0 text-[#7ff0bd]" />
                          {line}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <p className="mt-3 text-xs leading-relaxed text-steel">
                  {childhood.age < CHILDHOOD_END_AGE
                    ? 'Tahun berikutnya membawa peristiwa baru dan dua kesempatan latihan lagi.'
                    : 'Tahun terakhirmu sebagai anak-anak telah usai. Besok pagi, kamu berangkat ke Menara Grimoire untuk upacara grimoire di usia lima belas.'}
                </p>
                <div className="mt-4 flex justify-end">
                  <button
                    type="button"
                    className="btn-gold"
                    onClick={() => {
                      play('confirm');
                      dispatch({ type: 'CHILDHOOD_NEXT_YEAR' });
                    }}
                  >
                    {childhood.age < CHILDHOOD_END_AGE ? 'Tahun Berikutnya' : 'Menuju Usia 15'} <Icon name="arrowRight" size={16} />
                  </button>
                </div>
              </section>
            )}
          </div>

          {/* Panel samping */}
          <aside className="space-y-3 lg:sticky lg:top-16">
            <section className="panel p-3">
              <p className="section-label mb-2">Statistik Saat Ini</p>
              <StatsPanel stats={character.stats} compact />
              <div className="mt-2 grid grid-cols-2 gap-1.5 text-[11px]">
                <span className="chip justify-center">Level {character.level}</span>
                <span className="chip justify-center">EXP {character.exp}</span>
              </div>
            </section>
            <section className="panel p-3">
              <p className="section-label mb-2">Milestone Berikutnya</p>
              <ol className="space-y-2">
                {[
                  { label: 'Usia 15 · Upacara Grimoire', done: false },
                  { label: 'Chapter 1 · Awal Takdir', done: false },
                  { label: 'Ujian Masuk Magic Knights', done: false },
                  { label: 'Memilih Pasukan', done: false },
                ].map((m, i) => (
                  <li key={i} className="flex items-center gap-2 text-xs text-steel">
                    <span className="grid h-5 w-5 place-items-center rounded-full border border-amethyst/60 bg-night/60 text-[10px] text-gold">
                      {i + 1}
                    </span>
                    {m.label}
                  </li>
                ))}
              </ol>
              <p className="mt-2 text-[11px] leading-relaxed text-steel">
                Tahun Romawi: <span className="font-semibold text-gold">{toRoman(childhood.age)}</span> · Sisa latihan:{' '}
                <span className="font-semibold text-silver">{remaining}</span>
              </p>
            </section>
          </aside>
        </div>
      </div>
    </div>
  );
}
