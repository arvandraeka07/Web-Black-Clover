import { getAttribute, getLineage, getOrigin, getSquad } from '../data';
import { OLD_AGE_LIMIT, buildEpilogueSummary, legacyBonusLabel } from '../game/legacy';
import { rebirthCount, rebirthLabel } from '../game/rebirth';
import { rankIndex } from '../game/ranks';
import { toRoman } from '../game/roman';
import { useGame } from '../state/GameContext';
import { Icon } from '../components/Icon';
import { PixelPortrait } from '../art/PixelPortrait';

const CAUSE_ICON = {
  'usia tua': 'hourglass',
  pensiun: 'flag',
  gugur: 'skull',
} as const;

/** Layar penutup kehidupan: ringkasan hidup mendiang dan pilihan meneruskan warisan ke generasi berikutnya. */
export function EpilogueScreen() {
  const { state, dispatch, play, exitToHome } = useGame();
  if (!state) return null;
  const c = state.character;
  const attr = getAttribute(c.attribute);
  const origin = getOrigin(c.origin);
  const squad = c.squad ? getSquad(c.squad) : undefined;
  const lineage = getLineage(c.lineage.id);
  const legacy = state.legacy;
  const epilogue = state.epilogue ?? buildEpilogueSummary(state, 'pensiun');
  const tier = rankIndex(legacy.bestRank) + 1;
  const lives = Math.max(1, legacy.lives);
  const recent = [...state.journal].reverse().filter((j) => j.yang !== 'Warisan').slice(0, 5);
  const died = epilogue.cause === 'gugur';

  const proceed = () => {
    play('confirm');
    dispatch({ type: 'INHERIT_LIFE' });
  };

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4 px-1 pb-10">
      <section className="relative overflow-hidden rounded-[10px] border-2 border-gold/50 bg-gradient-to-b from-[#1d4a3e] via-[#102622] to-[#081210] p-5 text-center">
        <p className="section-label !text-gold">Epilog · Kehidupan ke-{toRoman(lives)}</p>
        <h1 className="mt-1 font-display text-4xl leading-none text-gold text-shadow-gold sm:text-5xl">
          {died ? `Mengenang ${c.name}` : `Warisan ${c.name}`}
        </h1>
        <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5">
          <span className={`chip ${died ? '!border-blood/70 !bg-blood/20 !text-rose' : '!border-gold/60 !bg-gold/10 !text-gold'}`}>
            <Icon name={CAUSE_ICON[epilogue.cause]} size={12} />
            {epilogue.cause === 'usia tua' ? 'Usia Tua' : epilogue.cause === 'pensiun' ? 'Pensiun' : 'Gugur'}
          </span>
          <span className="chip !border-amethyst !bg-night/70 !text-silver">Usia {epilogue.age} tahun</span>
          <span className="chip !border-amethyst !bg-night/70 !text-silver">{epilogue.rank}</span>
        </div>
        <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-[#cfe0d9]">{epilogue.causeLabel}</p>
        {squad && (
          <p className="mt-1 text-xs text-steel">
            {epilogue.name} · {attr.name} ({origin?.name ?? c.origin}) · {squad.name}
          </p>
        )}
        <div className="mx-auto mt-4 w-[92px] drop-shadow-[0_14px_18px_rgba(0,0,0,0.65)]">
          <PixelPortrait appearance={c.appearance} attribute={c.attribute} gender={c.gender} label={`Potret ${c.name}`} />
        </div>
      </section>

      <section className="panel p-4" aria-labelledby="epi-ringkasan">
        <h2 id="epi-ringkasan" className="section-label mb-2">Ringkasan Hidup</h2>
        <dl className="grid gap-1.5 sm:grid-cols-2">
          {[
            ['Atribut', `${attr.name} (${origin?.name ?? c.origin})`],
            ['Garis Keturunan', lineage?.name ?? '-'],
            ['Level', `${c.level}`],
            ['Reputasi', `${c.stats.reputation}`],
            ['Misi Selesai', `${state.actions.missionsDone ?? 0}`],
            ['Clover', `${state.actions.clovers}`],
          ].map(([k, v]) => (
            <div key={k} className="stat-tile flex items-center justify-between gap-2">
              <dt className="text-xs text-steel">{k}</dt>
              <dd className="shrink-0 text-sm font-semibold text-silver">{v}</dd>
            </div>
          ))}
        </dl>
        {epilogue.titles.length > 0 && (
          <div className="mt-3">
            <p className="section-label mb-1.5">Gelar</p>
            <div className="flex flex-wrap gap-1">
              {epilogue.titles.map((t) => (
                <span key={t} className="chip !border-gold/50 !bg-gold/10 !text-gold">
                  <Icon name="crown" size={11} /> {t}
                </span>
              ))}
            </div>
          </div>
        )}
      </section>

      <div className="grid gap-4 sm:grid-cols-2">
        <section className="panel p-4" aria-labelledby="epi-pencapaian">
          <h2 id="epi-pencapaian" className="section-label mb-2">Pencapaian</h2>
          {epilogue.achievements.length === 0 ? (
            <p className="text-[11px] leading-relaxed text-steel">Belum ada pencapaian besar yang tercatat.</p>
          ) : (
            <ul className="space-y-1 text-[11px] leading-relaxed text-steel">
              {epilogue.achievements.map((a) => (
                <li key={a} className="flex items-start gap-1.5">
                  <Icon name="star" size={11} className="mt-0.5 shrink-0 text-gold" /> {a}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="panel p-4" aria-labelledby="epi-relasi">
          <h2 id="epi-relasi" className="section-label mb-2">Relasi Penting</h2>
          {epilogue.relations.length === 0 ? (
            <p className="text-[11px] leading-relaxed text-steel">Tidak ada ikatan erat dengan karakter kanon yang tercatat.</p>
          ) : (
            <ul className="space-y-1.5">
              {epilogue.relations.map((r) => (
                <li key={r.id} className="stat-tile flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-silver">{r.name}</span>
                  <span className="shrink-0 text-[10px] text-steel">
                    Ikatan {r.affinity} · Percaya {r.trust}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <section className="panel p-4" aria-labelledby="epi-aset">
          <h2 id="epi-aset" className="section-label mb-2">Aset yang Ditinggalkan</h2>
          <dl className="space-y-1">
            {[
              ['Yul', `${epilogue.assets.yul}`],
              ['Clover', `${epilogue.assets.clovers}`],
              ['Perlengkapan', `${epilogue.assets.gear} item`],
              ['Diteruskan ke penerus', `${epilogue.assets.inheritedYul} Yul`],
            ].map(([k, v]) => (
              <div key={k} className="stat-tile flex items-center justify-between gap-2">
                <dt className="text-xs text-steel">{k}</dt>
                <dd className="shrink-0 text-sm font-semibold text-silver">{v}</dd>
              </div>
            ))}
          </dl>
          {epilogue.assets.heirlooms.length > 0 && (
            <p className="mt-2 text-[11px] leading-relaxed text-steel">
              Pusaka keluarga: <span className="text-gold">{epilogue.assets.heirlooms.join(' · ')}</span>
            </p>
          )}
        </section>

        <section className="panel p-4" aria-labelledby="epi-sejarah">
          <h2 id="epi-sejarah" className="section-label mb-2">Catatan Sejarah</h2>
          {epilogue.chronicleHighlights.length === 0 ? (
            <p className="text-[11px] leading-relaxed text-steel">Kronik Kerajaan belum mencatat peristiwa besar di era ini.</p>
          ) : (
            <ul className="space-y-1 text-[11px] leading-relaxed text-steel">
              {epilogue.chronicleHighlights.map((h) => (
                <li key={h} className="flex items-start gap-1.5">
                  <Icon name="parchment" size={11} className="mt-0.5 shrink-0 text-gold" /> {h}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="panel-gold p-4" aria-labelledby="epi-warisan">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h2 id="epi-warisan" className="section-label !text-gold">Warisan untuk Generasi Berikutnya</h2>
          <span className="chip !border-gold/50 !text-gold">
            <Icon name="crown" size={12} /> Tingkat pangkat {tier}/9
          </span>
        </div>
        <p className="mt-2 text-sm font-semibold text-gold">{legacyBonusLabel(legacy)}</p>
        <p className="mt-1 text-[11px] leading-relaxed text-steel">
          Yang diwariskan: nama keluarga & garis keturunan, sebagian aset ({legacy.inheritedYul ?? 0} Yul
          {legacy.heirlooms && legacy.heirlooms.length > 0 ? `, pusaka ${legacy.heirlooms.join(', ')}` : ''}), reputasi &
          gelar keluarga, serta catatan sejarah. Yang tidak diwariskan: level, HP, mana, skill, kekuatan, relasi personal,
          pangkat, akses, dan item pribadi.
        </p>
        <p className="mt-1 text-[11px] leading-relaxed text-steel">
          Bonus per generasi (+6 HP, +3 Mana, +1 Magic, +1 Luck) berlaku hingga {legacy.lives} kehidupan, ditambah bonus
          pangkat tertinggi yang pernah dicapai. Total reputasi lintas generasi: {legacy.totalReputation}.
        </p>
        {legacy.titles && legacy.titles.length > 0 && (
          <p className="mt-2 text-[11px] text-steel">
            Gelar keluarga: <span className="text-silver">{legacy.titles.join(' · ')}</span>
          </p>
        )}
        {rebirthCount(legacy) > 0 && (
          <p className="mt-1 text-[11px] text-steel">
            Rebirth ({rebirthCount(legacy)}×): <span className="text-gold">{rebirthLabel(legacy)}</span>
          </p>
        )}
        {legacy.names.length > 0 && (
          <p className="mt-1 text-[11px] text-steel">
            Jejak generasi: <span className="text-silver">{legacy.names.join(' · ')}</span>
          </p>
        )}
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <button type="button" className="btn-gold !px-4 !py-2.5 !text-sm" onClick={proceed}>
            <Icon name="sparkles" size={15} /> Mulai Kehidupan Berikutnya (Rebirth)
          </button>
          <button
            type="button"
            className="btn-soft !px-4 !py-2.5 !text-sm"
            onClick={() => {
              play('cancel');
              exitToHome();
            }}
          >
            <Icon name="arrowLeft" size={15} /> Kembali ke Menu Simpan
          </button>
        </div>
        <p className="mt-2 text-[10px] leading-relaxed text-steel">
          Berikutnya kamu memilih 1 klan dan 1 ras, lalu mengundi 1 trait permanen di layar{' '}
          <span className="text-silver">Rebirth</span>. Di layar pembuatan karakter kamu bisa memilih{' '}
          <span className="text-silver">"Warisi bonus"</span> (bawaan) atau <span className="text-silver">"Tanpa bonus"</span>{' '}
          untuk menjalani kehidupan bersih. Warisan tetap tersimpan untuk generasi berikutnya.
        </p>
      </section>

      {recent.length > 0 && (
        <section className="panel p-4" aria-labelledby="epi-kronik">
          <h2 id="epi-kronik" className="section-label mb-2">Kronik Terakhir</h2>
          <ul className="space-y-1.5">
            {recent.map((j) => (
              <li key={j.id} className="rule flex items-start gap-2 border-b border-white/5 pb-1.5 last:border-0">
                <span className="mt-0.5 shrink-0 text-[10px] font-bold uppercase tracking-wider text-gold">{j.yang}</span>
                <span className="min-w-0 text-xs leading-relaxed text-steel">
                  <span className="text-silver">{j.judul}</span> — {j.teks}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="text-center text-[10px] leading-relaxed text-steel">
        <Icon name="hourglass" size={11} className="inline" /> Kehidupan juga berakhir otomatis pada usia {OLD_AGE_LIMIT}{' '}
        tahun, atau bila kalah dalam pertarungan mematikan (kecuali Mode Aman di Pengaturan).
      </p>
    </div>
  );
}
