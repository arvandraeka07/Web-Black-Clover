import { useState } from 'react';
import { CLINIC_COST, MAX_WOUNDS, clinicLockReason, isFainted, vitalityCap, woundCount } from '../game/vitality';
import { useGame } from '../state/GameContext';
import { effectElementFor, effectSprite, statusIconKey } from '../art/assets';
import { PixelSprite } from '../art/PixelSprite';
import { StatBar } from './Bars';
import { Icon } from './Icon';
import { PixelImage } from './PixelIcon';

/** Tingkat keparahan luka untuk warna badge. */
const WOUND_TINT = [
  'border-[#2f8f74]/60 bg-[#2f8f74]/10 text-[#8fe0c0]',
  'border-gold/60 bg-gold/10 text-gold',
  'border-blood/60 bg-blood/20 text-rose',
] as const;

/** Panel vitalitas (Tahap 3c): HP, luka, plafon, status pingsan, dan tombol Berobat. */
export function VitalityPanel({ compact = false }: { compact?: boolean }) {
  const { state, dispatch, play } = useGame();
  const [healFx, setHealFx] = useState(0);
  if (!state) return null;

  const c = state.character;
  const wounds = woundCount(state.actions);
  const cap = vitalityCap(state);
  const hp = Math.round(c.stats.hp);
  const fainted = isFainted(state);
  const lock = clinicLockReason(state);
  const tint = WOUND_TINT[Math.min(wounds, WOUND_TINT.length - 1)]!;
  const healSprite = effectSprite(effectElementFor(c.attribute), 'heal');

  return (
    <section className={`panel relative ${compact ? 'p-3' : 'p-4'}`} aria-labelledby="vitalitas-title">
      {healFx > 0 && healSprite && (
        <span key={healFx} className="pointer-events-none absolute end-2 top-10 z-10 opacity-90" aria-hidden="true">
          <PixelSprite sprite={healSprite} scale={1} loop={false} playKey={`heal-${healFx}`} />
        </span>
      )}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="section-label">Vitalitas</p>
          <h2 id="vitalitas-title" className="font-display text-2xl leading-tight text-gold">
            Kondisi Tubuh
          </h2>
        </div>
        <span className={`pixel-pill ${tint}`} title={`Luka ${wounds} dari ${MAX_WOUNDS}`}>
          <Icon name={wounds > 0 ? 'alert' : 'heart'} size={11} /> Luka {wounds}/{MAX_WOUNDS}
        </span>
      </div>

      <div className="mt-2 space-y-1.5">
        <StatBar
          label="HP"
          value={hp}
          max={cap}
          tone="hp"
          icon="heart"
          size={compact ? 'sm' : 'md'}
          valueText={`${hp} / ${cap}`}
        />
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-steel">
          <span>
            Plafon HP <span className="font-semibold tabular-nums text-silver">{cap}</span> dari Max{' '}
            <span className="tabular-nums">{Math.round(c.stats.maxHp)}</span>
          </span>
          <span>
            Pemulihan alami <span className="font-semibold text-silver">20%</span> / tahun
          </span>
        </p>
        {/* Ikon status pixel-art untuk kondisi nyata: pingsan, luka, atau pulih (icons/status). */}
        <div className="flex flex-wrap items-center gap-1.5">
          {fainted ? (
            <span className="pixel-pill border-blood/70 bg-blood/20 text-rose">
              <PixelImage assetKey={statusIconKey('tidur')} size={14} fallback={<Icon name="skull" size={11} />} /> Pingsan
            </span>
          ) : wounds > 0 ? (
            <span className="pixel-pill border-gold/60 bg-gold/10 text-gold">
              <PixelImage assetKey={statusIconKey('pendarahan')} size={14} fallback={<Icon name="alert" size={11} />} /> Luka {wounds}
            </span>
          ) : (
            <span className="pixel-pill border-[#7ff0bd]/60 bg-[#7ff0bd]/10 text-[#c5f0dc]">
              <PixelImage assetKey={statusIconKey('pulih')} size={14} fallback={<Icon name="heart" size={11} />} /> Pulih
            </span>
          )}
        </div>
      </div>

      {wounds > 0 && (
        <p className={`mt-2 rounded-[3px] border px-2.5 py-1.5 text-[11px] leading-relaxed ${tint}`}>
          <Icon name="alert" size={12} className="me-1 inline" />
          Luka menekan plafon HP sampai diobati. Berobat menutup satu luka; Ramuan Penyembuh di Toko menutup luka
          seketika.
        </p>
      )}

      {fainted && (
        <p className="mt-2 rounded-[3px] border-2 border-blood/70 bg-blood/20 px-2.5 py-1.5 text-[11px] font-semibold leading-relaxed text-rose">
          <Icon name="skull" size={12} className="me-1 inline" />
          Pingsan — sisa AP tahun ini hangus. Berobat atau tunggu awal tahun untuk bangkit kembali.
        </p>
      )}

      <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
        <button
          type="button"
          className="btn-gold !px-3 !py-2 !text-xs"
          disabled={lock !== null}
          title={lock ?? `Berobat ke tabib desa (${CLINIC_COST} Yul)`}
          onClick={() => {
            play('confirm');
            setHealFx((n) => n + 1);
            dispatch({ type: 'HEAL_CLINIC' });
          }}
        >
          <Icon name="droplet" size={13} /> Berobat ({CLINIC_COST} Yul)
        </button>
        {lock && <p className="text-[11px] leading-relaxed text-steel">{lock}</p>}
      </div>
    </section>
  );
}
