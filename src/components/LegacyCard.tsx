import { useState } from 'react';
import { OLD_AGE_LIMIT } from '../game/actions';
import { legacyBonusLabel } from '../game/legacy';
import { rebirthCount, rebirthEffectLabels, rebirthLabel } from '../game/rebirth';
import { useGame } from '../state/GameContext';
import { Icon } from './Icon';

/** Kartu warisan lintas kehidupan di dasbor: bonus aktif dan tombol pensiun karakter. */
export function LegacyCard() {
  const { state, dispatch, play } = useGame();
  const [confirming, setConfirming] = useState(false);
  if (!state) return null;
  const legacy = state.legacy;
  const c = state.character;
  const nearOldAge = c.age >= OLD_AGE_LIMIT - 5;

  return (
    <section className="panel p-4" aria-labelledby="legacy-title">
      <p className="section-label">Lintas Kehidupan</p>
      <h2 id="legacy-title" className="font-display text-2xl leading-tight text-gold">
        Warisan
      </h2>
      <p className="mt-1 text-[11px] leading-relaxed text-steel">
        {legacy.lives > 0
          ? `Kamu berada di kehidupan ke-${legacy.lives + 1}. Bonus warisan aktif dari ${legacy.lives} kehidupan sebelumnya.`
          : 'Ini kehidupan pertamamu. Menutup kehidupan akan memberi bonus bagi generasi berikutnya.'}
      </p>
      <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-gold">
        <Icon name="crown" size={13} /> {legacyBonusLabel(legacy)}
      </p>
      {rebirthCount(legacy) > 0 && (
        <div className="mt-1.5 rounded-lg border border-gold/40 bg-gold/10 px-2.5 py-1.5">
          <p className="flex items-start gap-1 text-[11px] font-semibold leading-relaxed text-gold">
            <Icon name="sparkles" size={12} className="mt-0.5 shrink-0" /> Rebirth {rebirthCount(legacy)}× ·{' '}
            {rebirthLabel(legacy)}
          </p>
          {rebirthEffectLabels(legacy).length > 0 && (
            <p className="mt-1 flex flex-wrap gap-1">
              {rebirthEffectLabels(legacy).map((line) => (
                <span key={line} className="chip !px-2 !py-0.5 !text-[10px]">
                  {line}
                </span>
              ))}
            </p>
          )}
        </div>
      )}
      {legacy.names.length > 0 && (
        <p className="mt-1 text-[10px] leading-relaxed text-steel">Jejak: {legacy.names.join(' · ')}</p>
      )}
      {legacy.titles && legacy.titles.length > 0 && (
        <p className="mt-1 text-[10px] leading-relaxed text-steel">Gelar keluarga: {legacy.titles.slice(-3).join(' · ')}</p>
      )}
      {legacy.heirlooms && legacy.heirlooms.length > 0 && (
        <p className="mt-1 text-[10px] leading-relaxed text-steel">Pusaka keluarga: {legacy.heirlooms.join(' · ')}</p>
      )}
      {nearOldAge && (
        <p className="mt-2 rounded-lg border border-gold/40 bg-gold/10 px-2.5 py-1.5 text-[10px] leading-relaxed text-gold">
          <Icon name="hourglass" size={11} className="inline" /> Usia senja: kehidupan otomatis berakhir pada usia{' '}
          {OLD_AGE_LIMIT} tahun.
        </p>
      )}
      {confirming ? (
        <div className="mt-2 rounded-lg border border-blood/50 bg-blood/10 p-2.5">
          <p className="text-[11px] leading-relaxed text-silver">
            Akhiri kehidupan {c.name}? Kamu akan berpindah ke epilog dan mulai generasi baru dengan bonus warisan. Tindakan
            ini tidak bisa dibatalkan.
          </p>
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              className="btn-soft !px-3 !py-1.5 !text-xs"
              onClick={() => {
                play('click');
                setConfirming(false);
              }}
            >
              Batal
            </button>
            <button
              type="button"
              className="btn-primary !px-3 !py-1.5 !text-xs"
              onClick={() => {
                play('confirm');
                setConfirming(false);
                dispatch({ type: 'RETIRE_LIFE', reason: 'pensiun' });
              }}
            >
              <Icon name="check" size={12} /> Ya, akhiri
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          className="btn-soft mt-2 w-full !justify-start !px-3 !py-2 !text-xs"
          onClick={() => {
            play('click');
            setConfirming(true);
          }}
        >
          <Icon name="hourglass" size={13} /> Pensiunkan Karakter
        </button>
      )}
    </section>
  );
}
