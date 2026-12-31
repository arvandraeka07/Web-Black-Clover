import { useEffect, useState } from 'react';
import { TRADE_GOODS, getLocation } from '../data';
import {
  marketGoodBought,
  marketGoodLockReason,
  marketGoodRemaining,
  marketGoodSummary,
  marketGoodsAt,
} from '../game/market';
import {
  tradeBuyLockReason,
  tradeBought,
  tradeProfitPerUnit,
  tradeSellLockReason,
  tradeStockOf,
  tradeSummaryLines,
} from '../game/trade';
import { locationName } from '../game/travel';
import { useGame } from '../state/GameContext';
import type { MarketGoodDef, TradeGoodDef } from '../types/game';
import { Icon, type IconName } from './Icon';
import { Modal } from './Modal';

export interface MarketPanelProps {
  onClose: () => void;
  inline?: boolean;
}

type MarketTab = 'lokal' | 'dagang';

function placeLabel(ids: string[]): string {
  return ids.map((id) => getLocation(id)?.name ?? id).join(', ');
}

/** Panel Market (Tahap 15): pasar di lokasi sekarang — barang dasar + barang khas lokasi, dibeli dengan Yul. */
export function MarketPanel({ onClose, inline = false }: MarketPanelProps) {
  const { state, dispatch, play } = useGame();
  const [toast, setToast] = useState<string | null>(null);
  const [tab, setTab] = useState<MarketTab>('lokal');

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(t);
  }, [toast]);

  if (!state) return null;
  const goods = marketGoodsAt(state);
  const here = state.world.locationId;
  const tradeList = TRADE_GOODS.filter((g) => g.lokasiBeli.includes(here) || g.lokasiJual.includes(here) || tradeStockOf(state, g.id) > 0);

  const onBuy = (def: MarketGoodDef) => {
    if (marketGoodLockReason(state, def.id)) return;
    dispatch({ type: 'BUY_MARKET_GOOD', goodId: def.id });
    play('coin');
    const summary = marketGoodSummary(def);
    setToast(`${def.name} dibeli (${def.harga} Yul)${summary.length > 0 ? `: ${summary.join(', ')}` : ''}.`);
  };

  const onBuyTrade = (def: TradeGoodDef) => {
    if (tradeBuyLockReason(state, def.id)) return;
    dispatch({ type: 'BUY_TRADE_GOOD', goodId: def.id });
    play('coin');
    setToast(`${def.name} masuk stok dagang (${def.hargaBeli} Yul). Jual di ${placeLabel(def.lokasiJual)} seharga ${def.hargaJual} Yul (+${tradeProfitPerUnit(def)} Yul/unit).`);
  };

  const onSellTrade = (def: TradeGoodDef) => {
    if (tradeSellLockReason(state, def.id, 1)) return;
    dispatch({ type: 'SELL_TRADE_GOOD', goodId: def.id, amount: 1 });
    play('coin');
    setToast(`${def.name} terjual ${def.hargaJual} Yul (untung +${tradeProfitPerUnit(def)} Yul dari harga beli).`);
  };

  return (
    <Modal
      inline={inline}
      title="Market"
      subtitle="Pasar lokal & pasar lanjutan — belanja kebutuhan atau dagang komoditas"
      icon="coin"
      onClose={onClose}
      size="md"
    >
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="stat-tile">
          <p className="text-[10px] uppercase tracking-wider text-steel">Lokasi</p>
          <p className="break-words font-display text-[13px] font-bold leading-tight text-gold sm:text-lg">{locationName(state.world.locationId)}</p>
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

      <div className="mt-3 grid grid-cols-2 gap-2" role="tablist" aria-label="Jenis pasar">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'lokal'}
          className={`${tab === 'lokal' ? 'btn-gold' : 'btn-soft'} !px-3 !py-1.5 !text-xs`}
          onClick={() => setTab('lokal')}
        >
          <Icon name="food" size={13} /> Pasar Lokal
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'dagang'}
          className={`${tab === 'dagang' ? 'btn-gold' : 'btn-soft'} !px-3 !py-1.5 !text-xs`}
          onClick={() => setTab('dagang')}
        >
          <Icon name="scales" size={13} /> Pasar Lanjutan
        </button>
      </div>

      {tab === 'lokal' && (
        <>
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
        </>
      )}

      {tab === 'dagang' && (
        <>
          <p className="section-label mb-1.5 mt-3">Komoditas Dagang</p>
          {tradeList.length === 0 ? (
            <p className="panel-soft px-3 py-3 text-[11px] leading-relaxed text-steel">
              <Icon name="info" size={12} className="me-1 inline text-gold" />
              Tidak ada komoditas yang bisa dibeli atau dijual di {locationName(state.world.locationId)}. Kunjungi kota sumber
              (mis. Desa Hage, Pelabuhan Raque, Hutan Penyihir) untuk membeli, lalu jual di kota tujuan.
            </p>
          ) : (
            <ul className="space-y-2">
              {tradeList.map((def) => {
                const stock = tradeStockOf(state, def.id);
                const canBuyHere = def.lokasiBeli.includes(here);
                const canSellHere = def.lokasiJual.includes(here);
                const buyLock = canBuyHere ? tradeBuyLockReason(state, def.id) : null;
                const sellLock = canSellHere ? tradeSellLockReason(state, def.id, 1) : null;
                const summary = tradeSummaryLines(def);
                return (
                  <li key={def.id} className="panel-soft px-3 py-2.5">
                    <div className="flex flex-wrap items-start gap-3">
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[3px] border-2 border-gold/50 bg-gold/10 text-gold">
                        <Icon name={def.icon as IconName} size={22} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="text-[13px] font-bold leading-tight text-silver">{def.name}</p>
                          {canBuyHere && (
                            <span className="pixel-pill border-gold/60 bg-gold/10 text-gold">bisa dibeli di sini</span>
                          )}
                          {canSellHere && (
                            <span className="pixel-pill border-[#7ff0bd]/60 bg-[#7ff0bd]/10 text-[#7ff0bd]">bisa dijual di sini</span>
                          )}
                        </div>
                        <p className="mt-0.5 text-[11px] leading-relaxed text-steel">{def.deskripsi}</p>
                        <div className="mt-1 flex flex-wrap gap-1">
                          {summary.map((line) => (
                            <span key={line} className="pixel-pill border-magenta/50 bg-magenta/10 text-rose">
                              {line}
                            </span>
                          ))}
                        </div>
                        <p className="mt-1 text-[10px] font-semibold text-steel">
                          Stok: {stock} · Dibeli di: {placeLabel(def.lokasiBeli)} · Dijual di: {placeLabel(def.lokasiJual)}
                        </p>
                        {canBuyHere && (
                          <p className="mt-0.5 text-[10px] font-semibold text-steel">
                            Kuota beli tahun ini: {tradeBought(state, def.id)}/{def.batasBeliPerTahun}
                          </p>
                        )}
                        {canBuyHere && buyLock && <p className="mt-0.5 text-[10px] font-semibold text-rose/90">{buyLock}</p>}
                        {canSellHere && stock === 0 && (
                          <p className="mt-0.5 text-[10px] font-semibold text-rose/90">Belum punya stok {def.name}.</p>
                        )}
                        {canSellHere && sellLock && stock > 0 && (
                          <p className="mt-0.5 text-[10px] font-semibold text-rose/90">{sellLock}</p>
                        )}
                      </div>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center justify-end gap-2">
                      {canBuyHere && (
                        <button
                          type="button"
                          className="btn-primary !px-3 !py-1.5 !text-xs"
                          disabled={buyLock !== null}
                          title={buyLock ?? `Beli ${def.name} dengan ${def.hargaBeli} Yul`}
                          onClick={() => onBuyTrade(def)}
                        >
                          <Icon name="coin" size={13} /> Beli {def.hargaBeli} Yul
                        </button>
                      )}
                      {canSellHere && (
                        <button
                          type="button"
                          className="btn-gold !px-3 !py-1.5 !text-xs"
                          disabled={stock === 0}
                          title={stock === 0 ? `Belum punya stok ${def.name}` : `Jual 1 ${def.name} seharga ${def.hargaJual} Yul`}
                          onClick={() => onSellTrade(def)}
                        >
                          <Icon name="coin" size={13} /> Jual 1 · {def.hargaJual} Yul
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}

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
        {tab === 'lokal' ? (
          <>
            Setiap pasar menjual 3 barang dasar ditambah 1 barang khas lokasi. Kuota pembelian direset setiap Akhiri Tahun,
            dan barang khas hanya bisa dibeli saat kamu berada di lokasinya. Yul didapat dari gaji karier, misi, aktivitas,
            usaha, dan peristiwa.
          </>
        ) : (
          <>
            Pasar Lanjutan menjual komoditas di kota sumber dengan kuota per tahun. Bawa komoditas itu ke kota tujuan dan
            jual dengan harga lebih tinggi; stok dan kuota beli disimpan di simpananmu.
          </>
        )}
      </p>
    </Modal>
  );
}
