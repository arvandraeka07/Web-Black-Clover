import { useState } from 'react';
import { ATTRIBUTES, ATTRIBUTE_WEIGHT_TOTAL, getAttribute } from '../data';
import { useGame } from '../state/GameContext';
import { CodexModal } from '../components/CodexModal';
import { Icon, attributeGradientStyle } from '../components/Icon';
import { GrimoireArt, GrimoireKingdomArt } from '../components/PixelIcon';
import { PixelSprite } from '../art/PixelSprite';
import { grimoireJenisKey, grimoireJenisSprite, grimoireKingdomSprite } from '../art/assets';
import { grimoireJenisInfo } from '../game/grimoire';
import { PixelImage } from '../components/PixelIcon';
import { Logo } from '../components/Logo';
import { RarityChip } from '../components/RarityChip';
import { SceneBackground } from '../components/SceneBackground';

function attrPct(weight: number): string {
  const value = (weight / ATTRIBUTE_WEIGHT_TOTAL) * 100;
  return `${value.toLocaleString('id-ID', { maximumFractionDigits: 1 })}%`;
}

/** Upacara Grimoire di Menara Grimoire: buku tertutup, lalu terbuka dengan animasi. */
export function GrimoireScreen() {
  const { state, dispatch, play } = useGame();
  const [codexOpen, setCodexOpen] = useState(false);
  if (!state || state.phase !== 'grimoire') return null;
  const attr = getAttribute(state.character.attribute);
  const opened = Boolean(state.flags.grimoireOpened);
  const g = state.grimoire;
  const raritySlug = g.whatIf ? 'mitos' : 'umum';
  const melayangSprite = grimoireKingdomSprite('clover', 'melayang');
  const bukaSprite = grimoireKingdomSprite('clover', 'buka');
  const jenisInfo = grimoireJenisInfo(g.jenis);
  const jenisKey = g.jenis ? grimoireJenisKey(g.jenis) : null;
  const specialJenis = Boolean(g.jenis && g.jenis !== 'biasa');
  const jenisTerbukaKey = specialJenis ? grimoireJenisKey(g.jenis ?? '', 'terbuka') : null;
  const openAnimSprite = (specialJenis ? grimoireJenisSprite(g.jenis ?? '', 'buka') : null) ?? bukaSprite;
  const jenisMelayangSprite = specialJenis ? grimoireJenisSprite(g.jenis ?? '', 'melayang') : null;

  return (
    <div className="relative overflow-hidden rounded-2xl">
      <div className="pointer-events-none absolute inset-0">
        <SceneBackground variant="tower" accent={attr.color} />
      </div>
      <div className="relative z-10 px-4 py-8 sm:py-10">
        <div className="mx-auto max-w-3xl text-center">
          <p className="section-label">Chapter 1 · Menara Grimoire</p>
          <h1 className="mt-1 font-display text-3xl leading-tight text-silver sm:text-5xl">
            Upacara <span className="text-gold text-shadow-gold">Grimoire</span>
          </h1>

          {!opened ? (
            <>
              <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-silver/90">
                Usia lima belas. Di aula Menara Grimoire, ratusan kitab sihir melayang memenuhi udara. Sebuah buku
                bergerak turun ke arahmu, sampulnya berdenyut pelan seperti jantung yang baru bangun.
              </p>

              <div className="relative mx-auto mt-8 w-fit">
                <span className="absolute -inset-10 rounded-full opacity-40 blur-3xl" style={{ backgroundColor: attr.color }} aria-hidden="true" />
                <span className="absolute -inset-4 animate-pulseRing rounded-3xl border-2" style={{ borderColor: attr.color }} aria-hidden="true" />
                <div className="relative h-64 w-48 overflow-hidden rounded-l-2xl rounded-r-md border-2 border-gold/60 shadow-[0_28px_60px_-18px_rgba(0,0,0,0.95)]" style={{ background: 'linear-gradient(135deg, #1d4a3e 0%, #102622 55%, #081210 100%)' }}>
                  <div className="absolute inset-y-0 left-0 w-5 bg-gradient-to-r from-black/70 to-transparent" />
                  <div className="absolute inset-3 rounded-xl border border-gold/35" />
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2">
                    {melayangSprite ? (
                      <PixelSprite sprite={melayangSprite} scale={3} loop playKey="melayang" label="Grimoire melayang" />
                    ) : (
                      <GrimoireKingdomArt
                        kingdom="clover"
                        rarity={raritySlug}
                        size={118}
                        className="drop-shadow-[0_6px_10px_rgba(0,0,0,0.5)]"
                        fallback={<Logo size={86} />}
                      />
                    )}
                    <span className="font-display text-lg text-gold">Grimoire</span>
                    <span className="text-[10px] uppercase tracking-[0.28em] text-steel">Takdir menanti</span>
                  </div>
                  <span className="shimmer-sweep absolute inset-0 opacity-60" aria-hidden="true" />
                </div>
              </div>

              <div className="mt-8 flex flex-col items-center gap-2">
                <button
                  type="button"
                  className="btn-gold !px-6 !py-3 !text-base"
                  onClick={() => {
                    play('grimoire');
                    dispatch({ type: 'GRIMOIRE_OPEN' });
                  }}
                >
                  <Icon name="bookOpen" size={20} /> Buka Grimoire
                </button>
                <button type="button" className="btn-soft !px-4 !py-2 !text-xs" onClick={() => setCodexOpen(true)}>
                  <Icon name="clover" size={14} /> Lihat Peluang Atribut Grimoire ({ATTRIBUTES.length})
                </button>
                <p className="text-[11px] text-steel">Jumlah daun (3 atau 4) sudah ditentukan sejak takdir dimulai.</p>
              </div>
            </>
          ) : (
            <div className="anim-rise mt-6">
              <div className="mx-auto flex max-w-2xl flex-col items-center gap-5 sm:flex-row sm:items-stretch sm:text-left">
                {/* Buku terbuka */}
                <div className="relative shrink-0 animate-pageOpen" style={{ transformOrigin: 'left center' }}>
                  <div
                    className="relative grid h-64 w-52 place-items-center overflow-hidden rounded-xl border-2 border-gold/70 p-4 shadow-goldglow"
                    style={attributeGradientStyle(attr.color)}
                  >
                    {jenisTerbukaKey ? (
                      <PixelImage
                        assetKey={jenisTerbukaKey}
                        size={170}
                        alt=""
                        className="pointer-events-none absolute inset-0 m-auto opacity-80"
                        style={{ objectFit: 'contain' }}
                      />
                    ) : (
                      <GrimoireKingdomArt
                        kingdom="clover"
                        rarity={raritySlug}
                        variant="open"
                        size={170}
                        className="pointer-events-none absolute inset-0 m-auto opacity-80"
                      />
                    )}
                    <div className="absolute inset-2 rounded-lg border border-white/25" />
                    <div className="relative flex flex-col items-center gap-2 text-white">
                      {openAnimSprite && (
                        <PixelSprite sprite={openAnimSprite} scale={1} loop={false} playKey={`buka-${g.jenis ?? 'clover'}`} label="Grimoire terbuka" />
                      )}
                      <GrimoireArt attribute={state.character.attribute} size={80} className="drop-shadow-[0_6px_10px_rgba(0,0,0,0.45)]" />
                      <span className="font-display text-2xl leading-none text-shadow-gold">{g.name}</span>
                      <span className="rounded-full border border-white/30 bg-black/25 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.2em]">
                        {attr.name}
                      </span>
                      <span className="mt-1 flex items-center gap-1 text-sm font-bold">
                        {Array.from({ length: g.leafCount }).map((_, i) => (
                          <Icon key={i} name="clover" size={16} className={g.whatIf ? 'text-white' : 'text-gold'} />
                        ))}
                        {g.leafCount} daun
                      </span>
                    </div>
                    <span className="shimmer-sweep absolute inset-0 opacity-70" aria-hidden="true" />
                  </div>
                </div>

                {/* Detail */}
                <div className="min-w-0 flex-1 panel p-4">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="chip"><Icon name="clock" size={12} className="text-gold" /> Usia {g.grantedAtAge}</span>
                    <span className={`chip ${g.whatIf ? '!border-gold/70 !bg-gold/15 !text-gold' : ''}`}>
                      <Icon name="clover" size={12} /> Tiga Daun · 99%
                    </span>
                    {g.whatIf && (
                      <span className="chip !border-magenta/70 !bg-magenta/15 !text-rose">
                        <Icon name="sparkles" size={12} /> What If · 1%
                      </span>
                    )}
                    {specialJenis && (
                      <span className="chip !border-magenta/70 !bg-magenta/15 !text-rose">
                        {jenisKey ? <PixelImage assetKey={jenisKey} size={16} alt="" /> : <Icon name="sparkles" size={12} />}
                        {jenisInfo.label}
                      </span>
                    )}
                    <RarityChip rarity={attr.rarity} />
                    {attr.canon && (
                      <span className="rounded-full border border-amethyst/60 bg-night/60 px-1.5 py-0 text-[9px] font-bold uppercase tracking-wider text-steel">
                        Kanon
                      </span>
                    )}
                  </div>
                  <h2 className="mt-2 font-display text-3xl leading-none text-gold">{g.name}</h2>
                  <p className="mt-1 text-sm font-semibold text-silver">Atribut {attr.name} — {attr.style}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <span className="chip"><Icon name="clover" size={12} /> {attr.grimoireName}</span>
                    <span className="chip !border-gold/40 !text-gold">Peluang atribut {attrPct(attr.weight)}</span>
                    <span className="chip">Kekuatan ×{attr.powerMultiplier.toFixed(2)}</span>
                  </div>
                  <p className="mt-2 text-[11px] leading-relaxed text-[#c5f0dc]"><span className="font-semibold">Kuat: </span>{attr.strengths}</p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-rose"><span className="font-semibold">Lemah: </span>{attr.weaknesses}</p>
                  {g.whatIf ? (
                    <p className="mt-3 rounded-xl border border-gold/40 bg-gold/10 px-3 py-2 text-xs leading-relaxed text-[#fbeab8]">
                      <strong>What If:</strong> satu dari seratus penyihir menerima grimoire empat daun. Buku ini memilihmu
                      — keberuntungan langka yang belum tentu mudah dijalani. (Tidak ada bintang lima atau anti-sihir di
                      sini; itu milik Asta.)
                    </p>
                  ) : (
                    <p className="mt-3 rounded-xl border border-amethyst/40 bg-night/50 px-3 py-2 text-xs leading-relaxed text-steel">
                      Grimoire tiga daun adalah milik 99% penyihir Kerajaan Clover. Di dalamnya, mantra atributmu mulai
                      tertulis satu per satu.
                    </p>
                  )}
                  {specialJenis && (
                    <p className="mt-2 rounded-xl border border-magenta/40 bg-night/50 px-3 py-2 text-xs leading-relaxed text-silver/90">
                      {jenisMelayangSprite && (
                        <span className="float-right ms-2 inline-block">
                          <PixelSprite sprite={jenisMelayangSprite} scale={1} loop playKey={`jenis-${g.jenis}`} label={`${jenisInfo.label} melayang`} />
                        </span>
                      )}
                      <strong className="text-gold">{jenisInfo.label}:</strong> {jenisInfo.deskripsi}{' '}
                      <span className="font-semibold text-rose">{jenisInfo.efek}</span>
                    </p>
                  )}
                  <div className="mt-3 grid grid-cols-2 gap-1.5 text-[11px]">
                    <span className="chip justify-center"><Icon name="sparkles" size={12} /> {attr.skills[0]?.name}</span>
                    <span className="chip justify-center"><Icon name="sparkles" size={12} /> {attr.skills[1]?.name}</span>
                    <span className="chip justify-center"><Icon name="bolt" size={12} className="text-gold" /> {attr.ultimate.name}</span>
                    <span className="chip justify-center">Lv 3 Ultimate</span>
                  </div>
                </div>
              </div>

              <div className="mx-auto mt-6 flex max-w-2xl flex-wrap items-center justify-center gap-2 sm:justify-start">
                <button
                  type="button"
                  className="btn-primary w-full !py-3 sm:w-auto"
                  onClick={() => {
                    play('confirm');
                    dispatch({ type: 'GRIMOIRE_CONTINUE' });
                  }}
                >
                  Lanjutkan Cerita <Icon name="arrowRight" size={17} />
                </button>
                <button type="button" className="btn-soft !px-4 !py-2 !text-xs" onClick={() => setCodexOpen(true)}>
                  <Icon name="clover" size={14} /> Lihat Semua Grimoire ({ATTRIBUTES.length})
                </button>
                <p className="w-full text-[11px] text-steel">Progres tersimpan otomatis. Grimoire bisa diperiksa lagi lewat menu Grimoire &amp; Skills di dasbor.</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {codexOpen && <CodexModal initialTab="grimoire" onClose={() => setCodexOpen(false)} />}
    </div>
  );
}
