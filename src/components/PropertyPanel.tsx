import { useEffect, useState } from 'react';
import { BUSINESSES, PROPERTIES } from '../data';
import {
  businessLockReason,
  businessNetIncome,
  businessSellValue,
  businessSummaryLines,
  businessYearlyIncome,
  ownedBusinesses,
  ownsBusiness,
} from '../game/business';
import {
  ownedProperties,
  ownsProperty,
  propertyLockReason,
  propertySellValue,
  propertySummaryLines,
  propertyYearlyHappiness,
  propertyYearlyIncome,
} from '../game/property';
import { useGame } from '../state/GameContext';
import type { BusinessDef, PropertyDef } from '../types/game';
import { Icon, type IconName } from './Icon';
import { Modal } from './Modal';

export interface PropertyPanelProps {
  onClose: () => void;
  inline?: boolean;
}

function rupiah(value: number): string {
  return value.toLocaleString('id-ID');
}

/** Panel Property (Tahap 25): beli properti dengan Yul, terima sewa + kebahagiaan tiap Akhiri Tahun. */
export function PropertyPanel({ onClose, inline = false }: PropertyPanelProps) {
  const { state, dispatch, play } = useGame();
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(t);
  }, [toast]);

  if (!state) return null;
  const owned = ownedProperties(state);
  const income = propertyYearlyIncome(state);
  const happy = propertyYearlyHappiness(state);
  const ownedBisnis = ownedBusinesses(state);
  const usahaIncome = businessYearlyIncome(state);
  const yul = state.character.stats.yul;

  const onBuy = (def: PropertyDef) => {
    if (propertyLockReason(state, def.id)) return;
    dispatch({ type: 'BUY_PROPERTY', propertyId: def.id });
    play('coin');
    setToast(`${def.name} kini milikmu (${rupiah(def.harga)} Yul). Mulai tahun depan ia memberi +${rupiah(def.pendapatanTahunan)} Yul${def.kebahagiaanTahunan > 0 ? ` dan +${def.kebahagiaanTahunan} kebahagiaan` : ''} per tahun.`);
  };

  const onSell = (def: PropertyDef) => {
    if (!ownsProperty(state, def.id)) return;
    const value = propertySellValue(def);
    dispatch({ type: 'SELL_PROPERTY', propertyId: def.id });
    play('coin');
    setToast(`${def.name} dijual kembali seharga ${rupiah(value)} Yul (70% harga beli).`);
  };

  const onBuyBusiness = (def: BusinessDef) => {
    if (businessLockReason(state, def.id)) return;
    dispatch({ type: 'BUY_BUSINESS', businessId: def.id });
    play('coin');
    setToast(`${def.name} kini milikmu (${rupiah(def.harga)} Yul). Mulai tahun depan ia memberi +${rupiah(businessNetIncome(def))} Yul bersih${def.kebahagiaanTahunan > 0 ? ` dan +${def.kebahagiaanTahunan} kebahagiaan` : ''} per tahun.`);
  };

  const onSellBusiness = (def: BusinessDef) => {
    if (!ownsBusiness(state, def.id)) return;
    const value = businessSellValue(def);
    dispatch({ type: 'SELL_BUSINESS', businessId: def.id });
    play('coin');
    setToast(`${def.name} dijual kembali seharga ${rupiah(value)} Yul (60% harga beli).`);
  };

  return (
    <Modal
      inline={inline}
      title="Property"
      subtitle="Properti & usaha — beli dengan Yul, nikmati hasilnya tiap tahun"
      icon="home"
      onClose={onClose}
      size="md"
    >
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="stat-tile">
          <p className="text-[10px] uppercase tracking-wider text-steel">Yul</p>
          <p className="truncate font-display text-base font-bold text-gold sm:text-lg">{rupiah(yul)}</p>
        </div>
        <div className="stat-tile">
          <p className="text-[10px] uppercase tracking-wider text-steel">Dimiliki</p>
          <p className="font-display text-base font-bold text-silver sm:text-lg">
            {owned.length}/{PROPERTIES.length}
          </p>
        </div>
        <div className="stat-tile">
          <p className="text-[10px] uppercase tracking-wider text-steel">Sewa/tahun</p>
          <p className="truncate font-display text-base font-bold text-magenta sm:text-lg">+{rupiah(income)}</p>
          {happy > 0 && <p className="text-[10px] font-semibold text-steel">+{happy} bahagia</p>}
        </div>
      </div>

      <p className="section-label mb-1.5 mt-3">Daftar Properti</p>
      <ul className="space-y-2">
        {PROPERTIES.map((def) => {
          const isOwned = ownsProperty(state, def.id);
          const lock = isOwned ? null : propertyLockReason(state, def.id);
          const lines = propertySummaryLines(def);
          const sellValue = propertySellValue(def);
          return (
            <li key={def.id} className="panel-soft flex flex-wrap items-start gap-3 px-3 py-2.5 sm:flex-nowrap sm:items-center">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[3px] border-2 border-gold/50 bg-gold/10 text-gold">
                <Icon name={def.icon as IconName} size={22} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <p className="text-[13px] font-bold leading-tight text-silver">{def.name}</p>
                  <span className="pixel-pill border-amethyst bg-night text-steel">{def.tier}</span>
                  {isOwned && (
                    <span className="pixel-pill border-[#7ff0bd]/60 bg-[#7ff0bd]/10 text-[#7ff0bd]">milikmu</span>
                  )}
                </div>
                <p className="mt-0.5 text-[11px] leading-relaxed text-steel">{def.deskripsi}</p>
                <div className="mt-1 flex flex-wrap gap-1">
                  {lines.map((line) => (
                    <span key={line} className="pixel-pill border-magenta/50 bg-magenta/10 text-rose">
                      {line}
                    </span>
                  ))}
                </div>
                {lock && <p className="mt-1 text-[10px] font-semibold text-rose/90">{lock}</p>}
              </div>
              <div className="flex w-full shrink-0 items-center justify-end gap-2 sm:w-auto">
                {isOwned ? (
                  <>
                    <span className="inline-flex items-center gap-1 text-xs font-bold tabular-nums text-gold">
                      <Icon name="home" size={12} /> {rupiah(def.harga)}
                    </span>
                    <button
                      type="button"
                      className="btn-soft !px-3 !py-1.5 !text-xs"
                      title={`Jual ${def.name} seharga ${rupiah(sellValue)} Yul (70% harga beli)`}
                      onClick={() => onSell(def)}
                    >
                      <Icon name="coin" size={13} /> Jual +{rupiah(sellValue)}
                    </button>
                  </>
                ) : (
                  <>
                    <span className="inline-flex items-center gap-1 text-xs font-bold tabular-nums text-gold">
                      <Icon name="coin" size={12} /> {rupiah(def.harga)}
                    </span>
                    <button
                      type="button"
                      className="btn-primary !px-3 !py-1.5 !text-xs"
                      disabled={lock !== null}
                      title={lock ?? `Beli ${def.name} dengan ${rupiah(def.harga)} Yul`}
                      onClick={() => onBuy(def)}
                    >
                      <Icon name="home" size={13} /> Beli
                    </button>
                  </>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <p className="section-label">Usaha & Bisnis</p>
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold tabular-nums text-magenta">
          <Icon name="coin" size={12} /> Bersih +{rupiah(usahaIncome)} Yul/tahun · {ownedBisnis.length}/{BUSINESSES.length} dimiliki
        </span>
      </div>
      <p className="mb-1.5 mt-1 text-[11px] leading-relaxed text-steel">
        Buka usaha dengan syarat level & reputasi. Usaha memberi pendapatan bersih (pendapatan dikurangi biaya operasional)
        dan kebahagiaan setiap Akhiri Tahun.
      </p>
      <ul className="space-y-2">
        {BUSINESSES.map((def) => {
          const isOwned = ownsBusiness(state, def.id);
          const lock = isOwned ? null : businessLockReason(state, def.id);
          const lines = businessSummaryLines(def);
          const sellValue = businessSellValue(def);
          return (
            <li key={def.id} className="panel-soft flex flex-wrap items-start gap-3 px-3 py-2.5 sm:flex-nowrap sm:items-center">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[3px] border-2 border-gold/50 bg-gold/10 text-gold">
                <Icon name={def.icon as IconName} size={22} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <p className="text-[13px] font-bold leading-tight text-silver">{def.name}</p>
                  <span className="pixel-pill border-amethyst bg-night text-steel">{def.tier}</span>
                  {isOwned && (
                    <span className="pixel-pill border-[#7ff0bd]/60 bg-[#7ff0bd]/10 text-[#7ff0bd]">milikmu</span>
                  )}
                </div>
                <p className="mt-0.5 text-[11px] leading-relaxed text-steel">{def.deskripsi}</p>
                <div className="mt-1 flex flex-wrap gap-1">
                  {lines.map((line) => (
                    <span key={line} className="pixel-pill border-magenta/50 bg-magenta/10 text-rose">
                      {line}
                    </span>
                  ))}
                </div>
                {!isOwned && (
                  <p className="mt-1 text-[10px] font-semibold text-steel">
                    Syarat: Level {def.syarat.minLevel}+ · Reputasi {def.syarat.minReputation}+
                  </p>
                )}
                {lock && <p className="mt-0.5 text-[10px] font-semibold text-rose/90">{lock}</p>}
              </div>
              <div className="flex w-full shrink-0 items-center justify-end gap-2 sm:w-auto">
                {isOwned ? (
                  <>
                    <span className="inline-flex items-center gap-1 text-xs font-bold tabular-nums text-gold">
                      <Icon name="coin" size={12} /> {rupiah(def.harga)}
                    </span>
                    <button
                      type="button"
                      className="btn-soft !px-3 !py-1.5 !text-xs"
                      title={`Jual ${def.name} seharga ${rupiah(sellValue)} Yul (60% harga beli)`}
                      onClick={() => onSellBusiness(def)}
                    >
                      <Icon name="coin" size={13} /> Jual +{rupiah(sellValue)}
                    </button>
                  </>
                ) : (
                  <>
                    <span className="inline-flex items-center gap-1 text-xs font-bold tabular-nums text-gold">
                      <Icon name="coin" size={12} /> {rupiah(def.harga)}
                    </span>
                    <button
                      type="button"
                      className="btn-primary !px-3 !py-1.5 !text-xs"
                      disabled={lock !== null}
                      title={lock ?? `Buka ${def.name} dengan ${rupiah(def.harga)} Yul`}
                      onClick={() => onBuyBusiness(def)}
                    >
                      <Icon name="home" size={13} /> Buka
                    </button>
                  </>
                )}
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
        Setiap properti dan usaha yang kamu miliki memberi pendapatan dan tambahan kebahagiaan saat menekan Akhiri Tahun.
        Menjual properti mengembalikan 70% harga beli, menjual usaha 60%; reputasi yang sudah didapat tidak ditarik kembali.
        Pendapatan usaha dihitung bersih setelah biaya operasional tahunan.
      </p>
    </Modal>
  );
}
