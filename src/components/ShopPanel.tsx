import { useEffect, useState } from 'react';
import { SHOP_ITEMS } from '../data';
import { shopItemCost, shopItemEffectLabel, shopLockReason } from '../game/shop';
import { useGame } from '../state/GameContext';
import type { ShopItemDef } from '../types/game';
import { Icon, type IconName } from './Icon';
import { ItemIcon, PixelImage } from './PixelIcon';
import { weaponForItem, weaponKey } from '../art/assets';
import { Modal } from './Modal';

export interface ShopPanelProps {
  onClose: () => void;
  inline?: boolean;
}

/** Toko Clover: belanja Clover untuk AP, Putaran Takdir, Putaran Diberkati, atau stat permanen. */
export function ShopPanel({ onClose, inline = false }: ShopPanelProps) {
  const { state, dispatch, play } = useGame();
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(t);
  }, [toast]);

  if (!state) return null;
  const a = state.actions;

  const onBuy = (item: ShopItemDef) => {
    if (shopLockReason(state, item.id)) return;
    const cost = shopItemCost(state, item);
    dispatch({ type: 'BUY_ITEM', itemId: item.id });
    play('coin');
    setToast(`${item.name} dibeli (${cost} Clover): ${shopItemEffectLabel(item)}.`);
  };

  return (
    <Modal
      inline={inline}
      title="Toko Clover"
      subtitle="Belanja Clover dari peristiwa, misi, dan kode hadiah"
      icon="coin"
      onClose={onClose}
      size="md"
    >
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="stat-tile">
          <p className="text-[10px] uppercase tracking-wider text-steel">Clover</p>
          <p className="font-display text-xl font-bold text-magenta">{a.clovers}</p>
        </div>
        <div className="stat-tile">
          <p className="text-[10px] uppercase tracking-wider text-steel">Putaran</p>
          <p className="font-display text-xl font-bold text-silver">{a.spins}</p>
        </div>
        <div className="stat-tile">
          <p className="text-[10px] uppercase tracking-wider text-steel">Tiket Takdir</p>
          <p className="font-display text-xl font-bold text-gold">{a.tickets}</p>
        </div>
      </div>

      <ul className="mt-3 space-y-2">
        {SHOP_ITEMS.map((item) => {
          const reason = shopLockReason(state, item.id);
          const cost = shopItemCost(state, item);
          return (
            <li key={item.id} className="panel-soft flex flex-wrap items-start gap-3 px-3 py-2.5 sm:flex-nowrap sm:items-center">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[3px] border-2 border-gold/50 bg-gold/10 text-gold">
                {weaponForItem(item.id) ? (
                  <PixelImage
                    assetKey={weaponKey(weaponForItem(item.id)!.type, weaponForItem(item.id)!.rarity)}
                    size={30}
                    style={{ objectFit: 'contain' }}
                    fallback={<ItemIcon id={item.id} size={26} fallbackIcon={(item.icon as IconName) ?? 'coin'} />}
                  />
                ) : (
                  <ItemIcon id={item.id} size={26} fallbackIcon={(item.icon as IconName) ?? 'coin'} />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <p className="text-[13px] font-bold leading-tight text-silver">{item.name}</p>
                  <span className="pixel-pill border-magenta/50 bg-magenta/10 text-rose">{shopItemEffectLabel(item)}</span>
                  {item.once && <span className="pixel-pill border-amethyst bg-night text-steel">sekali beli</span>}
                </div>
                <p className="mt-0.5 text-[11px] leading-relaxed text-steel">{item.description}</p>
                {reason && <p className="mt-0.5 text-[10px] font-semibold text-rose/90">{reason}</p>}
              </div>
              <div className="flex w-full shrink-0 items-center justify-end gap-2 sm:w-auto">
                <span className="inline-flex items-center gap-1 text-xs font-bold tabular-nums text-magenta">
                  <Icon name="clover" size={12} /> {cost}
                </span>
                <button
                  type="button"
                  className="btn-primary !px-3 !py-1.5 !text-xs"
                  disabled={reason !== null}
                  title={reason ?? `Beli ${item.name} dengan ${cost} Clover`}
                  onClick={() => onBuy(item)}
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
        Clover didapat dari peristiwa bulanan dan kode hadiah. Putaran Takdir dipakai lebih dulu di panel Takdir sebelum
        Tiket Takdir.
      </p>
    </Modal>
  );
}
