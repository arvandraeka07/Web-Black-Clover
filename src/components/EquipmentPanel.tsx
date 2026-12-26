import { useState } from 'react';
import { useGame } from '../state/GameContext';
import {
  EQUIPMENT,
  EQUIPMENT_SLOTS,
  EQUIPMENT_SLOT_LABELS,
  equipLockReason,
  equipmentBuyLockReason,
  equipmentSellLockReason,
  equipmentSellValue,
  equippedSummary,
} from '../game/equipment';
import { formatEffectSummary } from '../game/progression';
import type { EquipmentDef, EquipmentSlot } from '../types/game';
import { Icon, type IconName } from './Icon';
import { Modal } from './Modal';
import { PixelImage } from './PixelIcon';
import { RarityChip } from './RarityChip';

const SLOT_ICON: Record<EquipmentSlot, IconName> = {
  weapon: 'swords',
  zirah: 'shield',
  sepatu: 'footprints',
  jimat: 'star',
};

function EquipArt({ def, size = 34 }: { def: EquipmentDef; size?: number }) {
  return (
    <span className="grid shrink-0 place-items-center rounded-[4px] border border-amethyst/60 bg-night/70" style={{ width: size + 8, height: size + 8 }}>
      <PixelImage
        assetKey={def.assetKey}
        size={size}
        alt={def.name}
        style={{ objectFit: 'contain' }}
        fallback={<Icon name={SLOT_ICON[def.slot]} size={Math.round(size * 0.6)} className="text-gold" />}
      />
    </span>
  );
}

/** Panel Equipment: 4 slot yang dipakai, perlengkapan milik, dan toko perlengkapan (beli/pakai/jual). */
export function EquipmentPanel({ inline = false, onClose }: { inline?: boolean; onClose: () => void }) {
  const { state, dispatch } = useGame();
  const [filter, setFilter] = useState<'semua' | EquipmentSlot>('semua');
  if (!state) return null;
  const owned = new Set(state.actions.ownedEquipment ?? []);
  const equipped = equippedSummary(state);
  const items = EQUIPMENT.filter((e) => filter === 'semua' || e.slot === filter);
  const ownedList = items.filter((e) => owned.has(e.id));
  const shopList = EQUIPMENT.filter((e) => !owned.has(e.id) && (filter === 'semua' || e.slot === filter));
  const yul = state.character.stats.yul;

  const slotButton = (def: EquipmentDef, equippedNow: boolean) => {
    if (equippedNow) {
      return (
        <button type="button" className="btn-soft !px-2.5 !py-1 !text-[11px]" onClick={() => dispatch({ type: 'UNEQUIP_SLOT', slot: def.slot })}>
          <Icon name="close" size={12} /> Lepas
        </button>
      );
    }
    const lock = equipLockReason(state, def.id);
    return (
      <button
        type="button"
        className="btn-primary !px-2.5 !py-1 !text-[11px]"
        disabled={lock !== null}
        title={lock ?? `Pakai ${def.name}`}
        onClick={() => dispatch({ type: 'EQUIP_ITEM', itemId: def.id })}
      >
        <Icon name="check" size={12} /> Pakai
      </button>
    );
  };

  return (
    <Modal
      inline={inline}
      title="Equipment"
      subtitle="Senjata, zirah, sepatu, dan jimat"
      icon="shield"
      onClose={onClose}
      size="xl"
    >
      {/* Slot yang sedang dipakai */}
      <p className="section-label mb-1.5">Sedang Dipakai</p>
      <div className="grid gap-2 sm:grid-cols-2">
        {equipped.map(({ slot, def }) => {
          const effects = def ? formatEffectSummary(def.effects) : [];
          return (
            <div key={slot} className="panel-soft flex items-start gap-2.5 px-3 py-2.5">
              {def ? (
                <EquipArt def={def} size={36} />
              ) : (
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[4px] border border-dashed border-amethyst/60 bg-night/50 text-steel">
                  <Icon name={SLOT_ICON[slot]} size={18} />
                </span>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-steel">{EQUIPMENT_SLOT_LABELS[slot]}</p>
                {def ? (
                  <>
                    <p className="truncate text-[13px] font-bold text-silver">{def.name}</p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1">
                      <RarityChip rarity={def.rarity} />
                      {effects.map((line) => (
                        <span key={line} className="rounded-full border border-magenta/45 bg-night/70 px-1.5 py-0.5 text-[10px] font-semibold text-rose">
                          {line}
                        </span>
                      ))}
                    </div>
                  </>
                ) : (
                  <p className="text-xs text-steel">Kosong — belum ada perlengkapan di slot ini.</p>
                )}
              </div>
              {def && slotButton(def, true)}
            </div>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <p className="section-label">Daftar Perlengkapan</p>
        <span className="chip !border-gold/50 !bg-gold/10 !text-gold">
          <Icon name="coin" size={12} /> {yul} Yul
        </span>
      </div>
      <div className="mt-1.5 flex flex-wrap gap-1">
        {(['semua', ...EQUIPMENT_SLOTS] as const).map((key) => (
          <button
            key={key}
            type="button"
            className={key === filter ? 'pixel-tab pixel-tab-active' : 'pixel-tab'}
            onClick={() => setFilter(key)}
          >
            {key === 'semua' ? 'Semua' : EQUIPMENT_SLOT_LABELS[key]}
          </button>
        ))}
      </div>

      {/* Dimiliki */}
      <p className="section-label mt-3 mb-1.5">Dimiliki ({ownedList.length})</p>
      {ownedList.length === 0 ? (
        <p className="rounded-[10px] border border-dashed border-amethyst/50 bg-night/40 px-3 py-2.5 text-[11px] leading-relaxed text-steel">
          Belum ada perlengkapan pada filter ini. Beli dari daftar toko di bawah dengan Yul.
        </p>
      ) : (
        <ul className="grid gap-2 sm:grid-cols-2">
          {ownedList.map((def) => {
            const equippedNow = state.actions.equipment?.[def.slot] === def.id;
            const effects = formatEffectSummary(def.effects);
            const sellLock = equipmentSellLockReason(state, def.id);
            return (
              <li key={def.id} className={`panel-soft flex items-start gap-2.5 px-3 py-2.5 ${equippedNow ? '!border-gold/60' : ''}`}>
                <EquipArt def={def} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1">
                    <p className="text-[13px] font-bold leading-tight text-silver">{def.name}</p>
                    <RarityChip rarity={def.rarity} />
                    {equippedNow && (
                      <span className="rounded-full border border-gold/60 bg-gold/10 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-gold">
                        Dipakai
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-[11px] leading-snug text-steel">{def.deskripsi}</p>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {effects.map((line) => (
                      <span key={line} className="rounded-full border border-magenta/45 bg-night/70 px-1.5 py-0.5 text-[10px] font-semibold text-rose">
                        {line}
                      </span>
                    ))}
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {slotButton(def, equippedNow)}
                    <button
                      type="button"
                      className="btn-soft !px-2.5 !py-1 !text-[11px]"
                      disabled={sellLock !== null}
                      title={sellLock ?? `Jual ${def.name} (+${equipmentSellValue(def)} Yul)`}
                      onClick={() => dispatch({ type: 'SELL_EQUIPMENT', itemId: def.id })}
                    >
                      <Icon name="coin" size={12} /> Jual +{equipmentSellValue(def)}
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {/* Toko */}
      <p className="section-label mt-4 mb-1.5">Toko Perlengkapan ({shopList.length})</p>
      <ul className="grid gap-2 sm:grid-cols-2">
        {shopList.map((def) => {
          const lock = equipmentBuyLockReason(state, def.id);
          const effects = formatEffectSummary(def.effects);
          return (
            <li key={def.id} className="panel-soft flex items-start gap-2.5 px-3 py-2.5">
              <EquipArt def={def} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1">
                  <p className="text-[13px] font-bold leading-tight text-silver">{def.name}</p>
                  <RarityChip rarity={def.rarity} />
                </div>
                <p className="mt-0.5 text-[11px] leading-snug text-steel">{def.deskripsi}</p>
                <div className="mt-1 flex flex-wrap gap-1">
                  {effects.map((line) => (
                    <span key={line} className="rounded-full border border-magenta/45 bg-night/70 px-1.5 py-0.5 text-[10px] font-semibold text-rose">
                      {line}
                    </span>
                  ))}
                </div>
                {lock && <p className="mt-1 text-[10px] font-semibold text-rose/90">{lock}</p>}
                <button
                  type="button"
                  className="btn-gold mt-1.5 !px-2.5 !py-1 !text-[11px]"
                  disabled={lock !== null}
                  title={lock ?? `Beli ${def.name}`}
                  onClick={() => dispatch({ type: 'BUY_EQUIPMENT', itemId: def.id })}
                >
                  <Icon name="coin" size={12} /> Beli · {def.cost} Yul
                </button>
              </div>
            </li>
          );
        })}
      </ul>

      <p className="mt-3 flex items-start gap-2 rounded-xl border border-amethyst/40 bg-night/50 px-3 py-2 text-[11px] leading-relaxed text-steel">
        <Icon name="info" size={13} className="mt-0.5 shrink-0 text-gold" />
        Efek perlengkapan langsung menambah statistik karakter selama dipakai; menjual mengembalikan setengah harga
        dan tidak bisa dilakukan saat perlengkapan sedang dipakai. Satu perlengkapan per slot.
      </p>
    </Modal>
  );
}
