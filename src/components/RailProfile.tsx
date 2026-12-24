import { FantasyWorld } from '../art/FantasyWorld';
import { PixelPortrait } from '../art/PixelPortrait';
import { getAttribute, getSquad } from '../data';
import type { GameState } from '../types/game';
import { StatBar } from './Bars';
import { Icon, attributeIcon } from './Icon';

export interface RailProfileProps {
  state: GameState;
  onOpenCharacter: () => void;
}

/** Kartu profil di puncak rail kiri: dunia low-poly, potret piksel, vital, dan Yul. */
export function RailProfile({ state, onOpenCharacter }: RailProfileProps) {
  const c = state.character;
  const attr = getAttribute(c.attribute);
  const squad = c.squad ? getSquad(c.squad) : undefined;
  return (
    <section className="rail-card" aria-label="Profil karakter">
      <div className="relative h-28">
        <FantasyWorld kind="life" className="absolute inset-0" />
        <div className="absolute inset-0 bg-gradient-to-t from-abyss via-abyss/35 to-transparent" aria-hidden="true" />
        <div className="absolute -bottom-6 left-3 w-[74px] drop-shadow-[0_10px_12px_rgba(0,0,0,0.55)]">
          <PixelPortrait appearance={c.appearance} attribute={c.attribute} label={`Potret ${c.name}`} />
        </div>
        <span className="absolute right-2 top-2 rounded-full border border-magenta/40 bg-abyss/80 px-2 py-0.5 text-[10px] font-semibold text-magenta">
          Lv {c.level}
        </span>
      </div>
      <div className="px-3 pb-3 pt-6">
        <button
          type="button"
          onClick={onOpenCharacter}
          className="block w-full text-left"
          title="Buka Character"
        >
          <h2 className="truncate font-display text-2xl leading-none text-gold">{c.name || 'Tanpa Nama'}</h2>
        </button>
        <p className="mt-1 flex items-center gap-1 truncate text-[11px] text-steel">
          <Icon name={attributeIcon(c.attribute)} size={12} className="shrink-0 text-magenta" />
          {attr.name} · {squad?.name ?? c.rank} · Usia {c.age}
        </p>
        <div className="mt-2.5 space-y-1.5">
          <StatBar label="Health" value={c.stats.hp} max={c.stats.maxHp} tone="hp" icon="heart" size="sm" />
          <StatBar label="Mana" value={c.stats.mana} max={c.stats.maxMana} tone="mana" icon="sparkles" size="sm" />
        </div>
        <div className="mt-2 flex items-center justify-between gap-2 text-[11px]">
          <span className="inline-flex items-center gap-1 text-steel">
            <Icon name="clock" size={12} className="text-magenta" /> Tahun {c.age}
          </span>
          <span className="inline-flex items-center gap-1 font-semibold tabular-nums text-gold" title="Yul — mata uang dalam game">
            <Icon name="coin" size={12} /> {c.stats.yul} Yul
          </span>
        </div>
      </div>
    </section>
  );
}
