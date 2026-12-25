import { useEffect, useState } from 'react';
import { FATE_CARDS, RARITY_LABELS } from '../data';
import {
  FATE_RARITY_COLORS,
  FATE_SIFAT_SLOT,
  PITY_LIMIT,
  RARE_RANK,
  blessedSpinLockReason,
  fateBlessedSpin,
  fateCardAt,
  fateChance,
  fateLockToggleReason,
  fateRarityRank,
  fateSpin,
  fateSpinLockReason,
  sifatRarityBonus,
} from '../game/fate';
import { formatEffectSummary } from '../game/progression';
import { RACE_SLOT, raceTraitOf } from '../game/race';
import { useGame } from '../state/GameContext';
import { Icon } from './Icon';
import { Modal } from './Modal';

export interface FatePanelProps {
  onClose: () => void;
  inline?: boolean;
}

const UNROLLED_COLOR = '#2f8f74';

/** Panel Takdir: undian kartu Ras/Keluarga/Tempat Lahir/Sifat dengan kunci, jaminan, dan Putaran Berkah. */
export function FatePanel({ onClose, inline = false }: FatePanelProps) {
  const { state, dispatch, play } = useGame();
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 4500);
    return () => window.clearTimeout(t);
  }, [toast]);

  if (!state) return null;
  const a = state.actions;
  const locks = FATE_CARDS.map((_, i) => Boolean(a.fateLocks[i]));
  const spinReason = fateSpinLockReason(state);
  const blessedReason = blessedSpinLockReason(state);
  const costLabel = a.spins > 0 ? '1 Putaran Takdir' : '1 Tiket Takdir';
  const sifatCard = fateCardAt(state, FATE_SIFAT_SLOT);
  const bonusPct = Math.round(sifatRarityBonus(state) * 100);

  const hasUnlockedRare = a.fateCards.some((idx, i) => {
    const card = FATE_CARDS[i]?.cards[idx];
    return !locks[i] && card ? fateRarityRank(card.rarity) >= RARE_RANK : false;
  });

  const onSpin = () => {
    if (spinReason) return;
    if (hasUnlockedRare && !window.confirm('Ada hasil Epik atau lebih yang belum dikunci. Buang dan putar ulang?')) {
      play('click');
      return;
    }
    const next = fateSpin(state);
    dispatch({ type: 'FATE_SPIN' });
    const top = Math.max(
      ...next.actions.fateCards.map((idx, i) => {
        const card = FATE_CARDS[i]?.cards[idx];
        return card ? fateRarityRank(card.rarity) : 0;
      }),
    );
    play(top >= RARE_RANK ? 'victory' : 'magic');
    setToast(next.journal[next.journal.length - 1]?.teks ?? 'Takdir diputar.');
  };

  const onBlessed = () => {
    if (blessedReason) return;
    const next = fateBlessedSpin(state);
    dispatch({ type: 'FATE_BLESSED_SPIN' });
    play('victory');
    setToast(next.journal[next.journal.length - 1]?.teks ?? 'Putaran Berkah selesai.');
  };

  return (
    <Modal
      inline={inline}
      title="Takdir"
      subtitle="Putar kartu Ras, Keluarga, Tempat Lahir, dan Sifat — kunci yang bagus, kejar Epik+"
      icon="orbit"
      onClose={onClose}
      size="lg"
    >
      {/* Ringkasan token */}
      <div className="grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
        <div className="stat-tile">
          <p className="text-[10px] uppercase tracking-wider text-steel">Putaran</p>
          <p className="font-display text-xl font-bold text-silver">{a.spins}</p>
        </div>
        <div className="stat-tile">
          <p className="text-[10px] uppercase tracking-wider text-steel">Tiket Takdir</p>
          <p className="font-display text-xl font-bold text-gold">{a.tickets}</p>
        </div>
        <div className="stat-tile">
          <p className="text-[10px] uppercase tracking-wider text-steel">Putaran Berkah</p>
          <p className="font-display text-xl font-bold text-rose">{a.blessedSpins}</p>
        </div>
        <div className="stat-tile">
          <p className="text-[10px] uppercase tracking-wider text-steel">Jaminan Epik+</p>
          <p className="font-display text-xl font-bold text-[#c5f0dc]">
            {a.pity >= PITY_LIMIT - 1 ? 'Siap!' : `${PITY_LIMIT - a.pity} putaran`}
          </p>
        </div>
      </div>

      {/* Kartu takdir */}
      <div className="mt-3 grid grid-cols-2 gap-2 lg:grid-cols-4">
        {FATE_CARDS.map((cat, i) => {
          const card = fateCardAt(state, i);
          const color = card ? FATE_RARITY_COLORS[card.rarity] : UNROLLED_COLOR;
          const locked = locks[i] ?? false;
          const lockReason = fateLockToggleReason(state, i);
          return (
            <div
              key={cat.id}
              className="flex flex-col rounded-[4px] border-2 p-3 text-center"
              style={{
                borderColor: color,
                background: `linear-gradient(180deg, ${color}33, rgba(6,12,10,0.9) 72%)`,
              }}
            >
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-steel">{cat.name}</p>
              <span
                className="mx-auto my-2 grid h-8 w-8 place-items-center rounded-[3px] border-2"
                style={{ borderColor: color, background: `${color}33` }}
                aria-hidden="true"
              >
                <Icon name={i === FATE_SIFAT_SLOT ? 'sparkles' : 'orbit'} size={16} />
              </span>
              <p className="font-display text-[17px] font-bold leading-tight" style={{ color }}>
                {card ? card.name : 'Belum diputar'}
              </p>
              <p className="mt-1 text-[10px] font-bold uppercase tracking-wider" style={{ color: card ? color : '#9db8ae' }}>
                {card ? RARITY_LABELS[card.rarity] : 'Tekan Putar'}
              </p>
              {i === RACE_SLOT && card && (
                <div className="mt-1.5 space-y-1">
                  {card.effects && (
                    <p className="text-[10px] font-semibold leading-relaxed" style={{ color }}>
                      {formatEffectSummary(card.effects).join(', ')}
                    </p>
                  )}
                  {raceTraitOf(card) && (
                    <p className="text-[10px] leading-relaxed text-steel">{raceTraitOf(card)!.text}</p>
                  )}
                  {card.description && (
                    <p className="text-[10px] italic leading-relaxed text-steel/80">{card.description}</p>
                  )}
                </div>
              )}
              <button
                type="button"
                className={`${locked ? 'btn-gold' : 'btn-soft'} !mt-2.5 !w-full !px-2 !py-1 !text-[11px]`}
                disabled={lockReason !== null}
                aria-pressed={locked}
                title={lockReason ?? (locked ? 'Buka kunci agar kartu ini ikut diundi' : 'Kunci agar kartu ini tidak ikut diundi')}
                onClick={() => {
                  dispatch({ type: 'TOGGLE_FATE_LOCK', slot: i });
                  play('click');
                }}
              >
                <Icon name={locked ? 'lock' : 'unlock'} size={11} /> {locked ? 'Terkunci' : 'Kunci'}
              </button>
            </div>
          );
        })}
      </div>

      {sifatCard && (
        <p className="mt-2 text-[11px] leading-relaxed text-steel">
          <Icon name="sparkles" size={11} className="me-1 inline text-gold" />
          Sifat <span className="font-semibold text-silver">{sifatCard.name}</span>{' '}
          {sifatCard.name === 'Tubuh Tanpa Mana'
            ? '— Mana dikunci 0 dan Kekuatan +20; bonus aktivitas +' + bonusPct + '%'
            : `— bonus hasil positif aktivitas +${bonusPct}%`}
          .
        </p>
      )}

      {/* Aksi putar */}
      <div className="mt-3 space-y-2">
        <button
          type="button"
          className="btn-gold w-full !py-2.5 !text-sm"
          disabled={spinReason !== null}
          title={spinReason ?? `Biaya ${costLabel}`}
          onClick={onSpin}
        >
          <Icon name="orbit" size={16} /> Putar Takdir
          <span className="pixel-pill border-ink/30 bg-ink/10 text-ink">
            <Icon name={a.spins > 0 ? 'refresh' : 'parchment'} size={11} /> {costLabel}
          </span>
        </button>
        {spinReason && <p className="text-[11px] text-steel">{spinReason}</p>}

        {a.blessedSpins > 0 && (
          <button
            type="button"
            className="btn-soft w-full !py-2.5 !text-sm"
            disabled={blessedReason !== null}
            title={blessedReason ?? 'Dijamin Legendaris atau Mitos'}
            onClick={onBlessed}
          >
            <Icon name="sparkles" size={16} className="text-gold" /> Putaran Berkah ({a.blessedSpins}) — dijamin
            Legendaris/Mitos
          </button>
        )}
        {a.blessedSpins > 0 && blessedReason && <p className="text-[11px] text-steel">{blessedReason}</p>}
      </div>

      {/* Toast hasil */}
      <div aria-live="polite" className="mt-3 min-h-[1.25rem]">
        {toast && (
          <p className="anim-rise rounded-[3px] border-2 border-gold/70 bg-gold/10 px-3 py-2 text-[11px] font-semibold leading-relaxed text-gold">
            <Icon name="check" size={12} className="me-1 inline" />
            {toast}
          </p>
        )}
      </div>

      {/* Tabel peluang */}
      <details className="panel-soft mt-3 px-3 py-2 text-xs">
        <summary className="cursor-pointer font-display text-sm font-semibold text-silver">Tabel peluang</summary>
        <p className="mt-1.5 text-[11px] leading-relaxed text-steel">
          Peluang dasar tiap kartu. Saat jaminan aktif (pity ≥ {PITY_LIMIT - 1}), satu kartu yang tidak dikunci dipaksa
          Epik atau lebih. Putaran Berkah memilih satu slot tak terkunci secara acak lalu mengundi Legendaris/Mitos.
        </p>
        <div className="mt-2 space-y-1.5">
          {FATE_CARDS.map((cat, i) => (
            <p key={cat.id} className="text-[11px] leading-relaxed text-steel">
              <span className="font-semibold text-silver">{cat.name}: </span>
              {fateChance(i).map((row, j) => (
                <span key={row.card.name}>
                  {j > 0 ? ', ' : ''}
                  <span style={{ color: FATE_RARITY_COLORS[row.card.rarity] }}>
                    {row.card.name} {row.percent.toFixed(1)}%
                  </span>
                </span>
              ))}
            </p>
          ))}
        </div>
      </details>
    </Modal>
  );
}
