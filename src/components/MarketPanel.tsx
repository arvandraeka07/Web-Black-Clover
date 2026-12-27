import { useEffect, useState } from 'react';
import {
  marketGoodBought,
  marketGoodLockReason,
  marketGoodRemaining,
  marketGoodSummary,
  marketGoodsAt,
} from '../game/market';
import { locationName } from '../game/travel';
import { useGame } from '../state/GameContext';
import type { MarketGoodDef } from '../types/game';
import { Icon, type IconName } from './Icon';
import { Modal } from './Modal';

export interface MarketPanelProps {
  onClose: () => void;
  inline?: boolean;
}

/** Panel Market (Tahap 15): pasar di lokasi sekarang — barang dasar + barang khas lokasi, dibeli dengan Yul. */
export function MarketPanel({ onClose, inline = false }: MarketPanelProps) {
  const { state, dispatch, play } = useGame();
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(t);
  }, [toast]);

  if (!state) return null;
  const goods = marketGoodsAt(state);

  const onBuy = (def: MarketGoodDef) => {
    if (marketGoodLockReason(state, def.id)) return;
    dispatch({ type: 'BUY_MARKET_GOOD', goodId: def.id });
    play('coin');
    const summary = marketGoodSummary(def);
    setToast(`${def.name} dibeli (${def.harga} Yul)${summary.length > 0 ? `: ${summary.join(', ')}` : ''}.`);
  };

  return (
    <Modal
      inline={inline}
      title="Market"
      subtitle="Pasar lokal — belanja kebutuhan dengan Yul"
      icon="coin"
      onClose={onClose}
      size="md"
    >
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="stat-tile">
          <p className="text-[10px] uppercase tracking-wider text-steel">Lokasi</p>
          <p className="truncate font-display text-lg font-bold text-gold">{locationName(state.world.locationId)}</p>
        </div>
        <div className="stat-tile">
          <p className="text-[10px] uppercase tracking-wider text-steel">Yul</p>
          <p className="font-display text-xl font-bold text-magenta">{state.character.stats.yul}</p>
        </div>
        <div className="stat-tile">
          <p className="text-[10px] uppercase tracking-wider text-steel">Tahun</p>
          <p className="font-display text-xl font-bold text-silver">{state.actions.year}</p>
        </div>
      </div>

      <p className="section-label mb-1.5 mt-3">Barang di Pasar Ini</p>
      <ul className="space-y-2">
        {goods.map((def) => {
          const lock = marketGoodLockReason(state, def.id);
          const bought = marketGoodBought(state, def.id);
          const remaining = marketGoodRemaining(state, def);
          const summary = marketGoodSummary(def);
          return (
            <li key={def.id} className="panel-soft flex flex-wrap items-start gap-3 px-3 py-2.5 sm:flex-nowrap sm:items-center">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[3px] border-2 border-gold/50 bg-gold/10 text-gold">
                <Icon name={def.icon as IconName} size={22} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <p className="text-[13px] font-bold leading-tight text-silver">{def.name}</p>
                  {!def.lokasi || def.lokasi.length === 0 ? (
                    <span className="pixel-pill border-amethyst bg-night text-steel">barang dasar</span>
                  ) : (
                    <span className="pixel-pill border-gold/60 bg-gold/10 text-gold">khas {locationName(state.world.locationId)}</span>
                  )}
                </div>
                <p className="mt-0.5 text-[11px] leading-relaxed text-steel">{def.deskripsi}</p>
                {summary.length > 0 && (
                  <div className="mt-1 flex flex-wrap gap-1">
                    {summary.map((line) => (
                      <span key={line} className="pixel-pill border-magenta/50 bg-magenta/10 text-rose">
                        {line}
                      </span>
                    ))}
                  </div>
                )}
                <p className="mt-1 text-[10px] font-semibold text-steel">
                  Kuota tahun ini: {bought}/{def.batasPerTahun} · sisa {remaining}
                </p>
                {lock && <p className="mt-0.5 text-[10px] font-semibold text-rose/90">{lock}</p>}
              </div>
              <div className="flex w-full shrink-0 items-center justify-end gap-2 sm:w-auto">
                <span className="inline-flex items-center gap-1 text-xs font-bold tabular-nums text-gold">
                  <Icon name="coin" size={12} /> {def.harga}
                </span>
                <button
                  type="button"
                  className="btn-primary !px-3 !py-1.5 !text-xs"
                  disabled={lock !== null}
                  title={lock ?? `Beli ${def.name} dengan ${def.harga} Yul`}
                  onClick={() => onBuy(def)}
                >
                  <Icon name="coin" size={13} /> Beli
                </button>
              </div>
            </li>
          );
        })}
      </ul>

      <div aria-live="polite" className="mt-3 min-h-[1.25rem]">
        {toast && (
          <p className="anim-rise rounded-[3px] border-2 border-magenta/70 bg-grape px-3 py-2 text-xs font-semibold text-rose">
            <Icon name="check" size={13} className="me-1 inline text-magenta" />
            {toast}
          </p>
        )}
      </div>

      <p className="mt-2 text-[11px] leading-relaxed text-steel">
        <Icon name="info" size={12} className="me-1 inline text-gold" />
        Setiap pasar menjual 3 barang dasar ditambah 1 barang khas lokasi. Kuota pembelian direset setiap Akhiri Tahun, dan
        barang khas hanya bisa dibeli saat kamu berada di lokasinya. Yul didapat dari gaji karier, misi, aktivitas, dan
        peristiwa.
      </p>
    </Modal>
  );
}
