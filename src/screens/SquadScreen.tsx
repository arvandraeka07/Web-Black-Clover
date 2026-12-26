import { CHAPTER1, getSquad } from '../data';
import { toRoman } from '../game/roman';
import { useGame } from '../state/GameContext';
import { Icon } from '../components/Icon';
import { PixelSprite } from '../art/PixelSprite';
import { CaptainPortrait } from '../components/PixelIcon';
import { captainSlugFor, captainSprite } from '../art/assets';
import { NpcPortrait } from '../components/NpcPortrait';
import { SceneBackground } from '../components/SceneBackground';

/** Potret kapten: lembar kapten kanon -> kapten original beranimasi -> potret NPC lama. */
function CaptainAvatar({ name, squadId, size }: { name: string; squadId?: string; size: number }) {
  const slug = captainSlugFor(name);
  if (slug) {
    return (
      <span
        className="grid shrink-0 place-items-center overflow-hidden rounded-xl border-2 border-gold/50 bg-gradient-to-b from-[#143a30] to-[#0a1a15]"
        style={{ width: size + 16, height: size + 16 }}
      >
        <CaptainPortrait slug={slug} size={size} />
      </span>
    );
  }
  const sprite = squadId ? captainSprite(squadId, 'idle') : null;
  if (sprite) {
    return (
      <span
        className="grid shrink-0 place-items-center overflow-hidden rounded-xl border-2 border-gold/50 bg-gradient-to-b from-[#143a30] to-[#0a1a15]"
        style={{ width: size + 16, height: size + 16 }}
      >
        <PixelSprite sprite={sprite} scale={1} loop playKey={`kapten-${squadId}`} label={`Kapten ${name}`} />
      </span>
    );
  }
  return <NpcPortrait name={name} size={size} accent="#f2c96b" className="shrink-0 rounded-xl" />;
}

/** Fase pasukan: adegan c1s5, ringkasan nilai ujian, tawaran pasukan, lalu bergabung. */
export function SquadScreen() {
  const { state, dispatch, play } = useGame();
  if (!state || state.phase !== 'squad') return null;
  const scene = CHAPTER1.scenes[state.story.sceneIndex] ?? CHAPTER1.scenes[CHAPTER1.scenes.length - 1]!;
  const blocks = scene.blocks;
  const revealed = Math.min(state.story.revealed, blocks.length);
  const revealedBlocks = blocks.slice(0, revealed);
  const current = revealedBlocks[revealedBlocks.length - 1];
  const allRevealed = revealed >= blocks.length;
  const chosenIndex = state.story.chosenIndex;
  const chosenSquad = state.character.squad ? getSquad(state.character.squad) : undefined;
  const exam = state.exam;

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
      {/* Adegan pengumuman */}
      <section className="relative overflow-hidden rounded-2xl border border-amethyst/50" aria-label={`Adegan: ${scene.title}`}>
        <div className="relative min-h-[250px] sm:min-h-[300px]">
          <SceneBackground variant="squad" accent="#f2c96b" />
          <div className="absolute inset-0 flex flex-col">
            <div className="flex flex-wrap items-center gap-2 px-4 pt-3">
              <span className="chip !border-gold/50 !bg-night/70 !text-gold"><Icon name="clover" size={12} /> Adegan 5 dari 5</span>
              <span className="chip !bg-night/70">Chapter 1 · {scene.title}</span>
              <span className="chip !bg-night/70">Usia {toRoman(state.character.age)}</span>
            </div>
            <div className="flex flex-1 items-end justify-center gap-4 px-4 pb-1 pt-3 sm:justify-end sm:pe-10">
              {current?.type === 'dialog' && current.speaker && (
                <div key={revealed} className="anim-rise flex flex-col items-center">
                  <NpcPortrait name={current.speaker} size={104} accent="#f2c96b" className="drop-shadow-[0_18px_24px_rgba(0,0,0,0.7)]" />
                  <span className="mt-1 rounded-full border border-gold/50 bg-night/85 px-3 py-0.5 text-xs font-bold text-gold">{current.speaker}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="relative z-10 -mt-2 px-3 pb-3 sm:px-5 sm:pb-5">
          {current ? (
            <div className="vn-box p-4 sm:p-5">
              <div className="mb-2 flex items-center gap-2">
                <span className={`rounded-md px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${current.type === 'dialog' ? 'bg-gradient-to-r from-magenta to-rose text-white' : 'bg-gold/20 text-gold'}`}>
                  {current.type === 'dialog' ? (current.speaker ?? '???') : 'Narasi'}
                </span>
                <span className="text-[11px] tabular-nums text-steel">{revealed} / {blocks.length}</span>
              </div>
              <p className="text-[15px] leading-relaxed text-silver sm:text-base">{current.text}</p>
              {!allRevealed && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] text-steel">Lanjut untuk baris berikutnya.</span>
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
          ) : (
            <div className="vn-box p-4">
              <p className="mb-3 text-sm text-silver">Pengumuman pasukan dimulai.</p>
              <button type="button" className="btn-primary" onClick={next}>
                Mulai <Icon name="arrowRight" size={16} />
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Ringkasan ujian + tawaran */}
      {allRevealed && chosenIndex === null && (
        <>
          {exam && (
            <section className="panel anim-rise p-4" aria-labelledby="exam-summary-title">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="section-label">Rapor Ujian Masuk</p>
                  <h2 id="exam-summary-title" className="font-display text-2xl leading-tight text-gold">Nilai Akhir</h2>
                </div>
                <div className="flex items-baseline gap-1">
                  <span className="font-display text-5xl leading-none text-gold text-shadow-gold">{exam.total ?? 0}</span>
                  <span className="text-steel">/ 100</span>
                </div>
              </div>
              <dl className="mt-3 grid gap-1.5 sm:grid-cols-2">
                {exam.results.map((r) => (
                  <div key={r.testId} className="stat-tile flex items-center justify-between gap-2">
                    <dt className="min-w-0 truncate text-xs text-steel">{r.name}</dt>
                    <dd className="shrink-0 text-sm font-semibold tabular-nums text-silver">{r.score}/{r.maxScore}</dd>
                  </div>
                ))}
                {exam.duel && (
                  <div className="stat-tile flex items-center justify-between gap-2 !border-gold/40 sm:col-span-2">
                    <dt className="flex min-w-0 items-center gap-1.5 text-xs text-steel">
                      <Icon name="swords" size={13} className="shrink-0 text-gold" />
                      <span className="truncate">
                        Duel melawan Kael — {exam.duel.won ? 'menang' : exam.duel.fled ? 'mundur' : 'kalah'} dalam {exam.duel.rounds} ronde
                      </span>
                    </dt>
                    <dd className="shrink-0 text-sm font-semibold tabular-nums text-gold">{exam.duel.score}/{exam.duel.maxScore}</dd>
                  </div>
                )}
              </dl>
              <p className="mt-2 text-[11px] leading-relaxed text-steel">
                Nilai akhir, asal keluarga, sifat, statistik, dan pilihan ceritamu menentukan pasukan mana yang mengangkat
                tangan. Black Bulls selalu menjadi pilihan terakhir.
              </p>
            </section>
          )}

          <section className="panel anim-rise p-4" aria-labelledby="offers-title">
            <p className="section-label">Tawaran Pasukan</p>
            <h2 id="offers-title" className="font-display text-2xl leading-tight text-gold sm:text-3xl">Pilih Pasukanmu</h2>
            <p className="mt-1 text-xs leading-relaxed text-steel">
              {state.offers.length} pasukan mengangkat tangan untukmu. Pilihan ini menentukan pasukan, bonus pasukan, dan
              identitasmu selama berkarier.
            </p>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
              {state.offers.map((squadId, index) => {
                const squad = getSquad(squadId);
                if (!squad) return null;
                return (
                  <button
                    key={squadId}
                    type="button"
                    className="choice-card group !p-3.5"
                    onClick={() => {
                      play('confirm');
                      dispatch({ type: 'SQUAD_CHOOSE', index });
                    }}
                  >
                    <span className="flex items-start gap-3">
                      <CaptainAvatar name={squad.captain} squadId={squadId} size={56} />
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="text-base font-bold text-silver group-hover:text-white">{squad.name}</span>
                          {squadId === 'black-bulls' && (
                            <span className="chip !border-magenta/60 !bg-magenta/15 !px-2 !py-0 !text-[10px] !text-rose">Selalu tersedia</span>
                          )}
                        </span>
                        <span className="mt-0.5 block text-[11px] text-gold">Kapten {squad.captain}</span>
                        <span className="mt-1.5 block text-xs leading-relaxed text-steel">{squad.description}</span>
                        <span className="mt-1.5 flex flex-wrap gap-1">
                          <span className="chip !px-2 !py-0.5 !text-[10px]"><Icon name="star" size={10} /> {squad.style}</span>
                          <span className="chip !px-2 !py-0.5 !text-[10px]"><Icon name="sparkles" size={10} /> {squad.bonus}</span>
                        </span>
                        <span className="mt-1.5 flex items-start gap-1 text-[10px] leading-relaxed text-steel/85">
                          <Icon name="info" size={11} className="mt-0.5 shrink-0" /> {squad.offerRule}
                        </span>
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        </>
      )}

      {/* Konfirmasi bergabung */}
      {chosenSquad && (
        <section className="panel-gold anim-rise p-5 text-center" aria-labelledby="joined-title">
          <p className="section-label">Kamu resmi bergabung</p>
          <h2 id="joined-title" className="mt-1 font-display text-3xl leading-tight text-gold text-shadow-gold sm:text-4xl">{chosenSquad.name}</h2>
          <div className="mt-3 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
            <CaptainAvatar name={chosenSquad.captain} squadId={chosenSquad.id} size={70} />
            <div className="max-w-md text-left">
              <p className="text-sm font-semibold text-silver">Kapten {chosenSquad.captain}</p>
              <p className="mt-0.5 text-xs leading-relaxed text-steel">{chosenSquad.description}</p>
              <p className="mt-1 text-xs text-[#c5f0dc]">Ciri pasukan: {chosenSquad.bonus}</p>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap justify-center gap-1.5">
            <span className="chip"><Icon name="star" size={12} className="text-gold" /> Pangkat baru: {state.character.rank}</span>
            <span className="chip"><Icon name="flag" size={12} className="text-gold" /> Reputasi +2</span>
            <span className="chip"><Icon name="parchment" size={12} className="text-gold" /> Tercatat di Jurnal Takdir</span>
          </div>
          <button
            type="button"
            className="btn-gold mt-5 !px-6 !py-3"
            onClick={() => {
              play('confirm');
              dispatch({ type: 'SQUAD_CONTINUE' });
            }}
          >
            Lanjut ke Dasbor <Icon name="arrowRight" size={17} />
          </button>
        </section>
      )}
    </div>
  );
}
