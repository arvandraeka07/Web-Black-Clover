import { getAttribute, getLineage, getOrigin, getSquad } from '../data';
import { OLD_AGE_LIMIT, legacyBonusLabel } from '../game/legacy';
import { rankIndex } from '../game/ranks';
import { toRoman } from '../game/roman';
import { useGame } from '../state/GameContext';
import { Icon } from '../components/Icon';
import { PixelPortrait } from '../art/PixelPortrait';

/** Layar penutup kehidupan: ringkasan warisan dan pilihan meneruskannya ke generasi berikutnya. */
export function EpilogueScreen() {
  const { state, dispatch, play } = useGame();
  if (!state) return null;
  const c = state.character;
  const attr = getAttribute(c.attribute);
  const origin = getOrigin(c.origin);
  const squad = c.squad ? getSquad(c.squad) : undefined;
  const lineage = getLineage(c.lineage.id);
  const legacy = state.legacy;
  const tier = rankIndex(legacy.bestRank) + 1;
  const lives = Math.max(1, legacy.lives);
  const recent = [...state.journal].reverse().filter((j) => j.yang !== 'Warisan').slice(0, 5);

  const proceed = () => {
    play('confirm');
    dispatch({ type: 'INHERIT_LIFE' });
  };

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4 px-1 pb-10">
      <section className="relative overflow-hidden rounded-[10px] border-2 border-gold/50 bg-gradient-to-b from-[#1d4a3e] via-[#102622] to-[#081210] p-5 text-center">
        <p className="section-label !text-gold">Epilog · Kehidupan ke-{toRoman(lives)}</p>
        <h1 className="mt-1 font-display text-4xl leading-none text-gold text-shadow-gold sm:text-5xl">Warisan {c.name}</h1>
        <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-[#cfe0d9]">
          Usia {c.age} tahun. Pangkat terakhir {c.rank}
          {squad ? ` di ${squad.name}` : ''}. Dengan ini kehidupan {c.name} ditutup, dan jejaknya menjadi bekal generasi
          berikutnya.
        </p>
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
      </section>

      <section className="panel-gold p-4" aria-labelledby="epi-warisan">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h2 id="epi-warisan" className="section-label !text-gold">Warisan untuk Generasi Berikutnya</h2>
          <span className="chip !border-gold/50 !text-gold">
            <Icon name="crown" size={12} /> Tingkat pangkat {tier}/9
          </span>
        </div>
        <p className="mt-2 text-sm font-semibold text-gold">{legacyBonusLabel(legacy)}</p>
        <p className="mt-1 text-[11px] leading-relaxed text-steel">
          Bonus per generasi (+6 HP, +3 Mana, +1 Magic, +1 Luck) berlaku hingga {legacy.lives} kehidupan, ditambah bonus
          pangkat tertinggi yang pernah dicapai. Total reputasi lintas generasi: {legacy.totalReputation}.
        </p>
        {legacy.names.length > 0 && (
          <p className="mt-2 text-[11px] text-steel">
            Jejak generasi: <span className="text-silver">{legacy.names.join(' · ')}</span>
          </p>
        )}
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className="btn-gold !px-4 !py-2.5 !text-sm" onClick={proceed}>
            <Icon name="sparkles" size={15} /> Mulai Kehidupan Berikutnya (dengan warisan)
          </button>
        </div>
        <p className="mt-2 text-[10px] leading-relaxed text-steel">
          Di layar pembuatan karakter kamu bisa memilih <span className="text-silver">"Warisi bonus"</span> (bawaan) atau{' '}
          <span className="text-silver">"Tanpa bonus"</span> untuk menjalani kehidupan bersih. Warisan tetap tersimpan
          untuk generasi berikutnya.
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
        <Icon name="hourglass" size={11} className="inline" /> Kehidupan juga berakhir otomatis pada usia {OLD_AGE_LIMIT} tahun.
      </p>
    </div>
  );
}
