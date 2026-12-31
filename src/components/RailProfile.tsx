import { useState } from 'react';
import { PixelPortrait } from '../art/PixelPortrait';
import { getAttribute, getNature, getOrigin, getSquad } from '../data';
import { expToNext } from '../game/progression';
import { useGame } from '../state/GameContext';
import type { GameState, Stats } from '../types/game';
import { Icon, type IconName } from './Icon';
import { AttributeIcon, UiIcon } from './PixelIcon';

/** Ikon statistik kartu karakter yang punya padanan pixel di `icons/ui/`. */
const RAIL_UI: Partial<Record<IconName, { name: 'hp' | 'mana' | 'skill' | 'attack' | 'defend'; fallback: IconName }>> = {
  heart: { name: 'hp', fallback: 'heart' },
  sparkles: { name: 'mana', fallback: 'sparkles' },
  bolt: { name: 'skill', fallback: 'bolt' },
  swords: { name: 'attack', fallback: 'swords' },
  shield: { name: 'defend', fallback: 'shield' },
};

function RailGlyph({ icon, size, className }: { icon: IconName; size: number; className?: string }) {
  const ui = RAIL_UI[icon];
  if (ui) return <UiIcon name={ui.name} size={size} fallbackIcon={ui.fallback} className={className} />;
  return <Icon name={icon} size={size} className={className} />;
}

function ageStage(age: number): string {
  if (age < 6) return 'Balita';
  if (age < 13) return 'Anak';
  if (age < 20) return 'Remaja';
  if (age < 40) return 'Dewasa';
  return 'Sepuh';
}

const STAT_TILES: { key: keyof Stats; icon: IconName; label: string; color: string }[] = [
  { key: 'magicPower', icon: 'bolt', label: 'Magic Power', color: 'text-gold' },
  { key: 'strength', icon: 'swords', label: 'Strength', color: 'text-[#f2994a]' },
  { key: 'defense', icon: 'shield', label: 'Defense', color: 'text-sky' },
  { key: 'speed', icon: 'wind', label: 'Speed', color: 'text-violet' },
  { key: 'intelligence', icon: 'bookOpen', label: 'Intelligence', color: 'text-rose' },
  { key: 'luck', icon: 'star', label: 'Luck', color: 'text-gold' },
  { key: 'reputation', icon: 'flag', label: 'Reputation', color: 'text-magenta' },
  { key: 'maxHp', icon: 'heart', label: 'Max HP', color: 'text-[#ef476f]' },
  { key: 'maxMana', icon: 'sparkles', label: 'Max Mana', color: 'text-sky' },
];

function Meter({ label, icon, value, max, color }: { label: string; icon: IconName; value: number; max: number; color: string }) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return (
    <div>
      <div className="flex items-center justify-between text-[10px]">
        <span className="flex items-center gap-1 font-semibold text-silver">
          <RailGlyph icon={icon} size={10} className={color} />
          {label}
        </span>
        <span className="font-semibold tabular-nums" style={{ color }}>
          {Math.round(pct)}%
        </span>
      </div>
      <div className="mt-0.5 h-[7px] overflow-hidden rounded-[1px] border border-amethyst bg-black/70">
        <div className="h-full" style={{ width: `${pct}%`, backgroundColor: color }} />
      </div>
    </div>
  );
}

export interface PlayerCardProps {
  state: GameState;
  onOpenCharacter: () => void;
}

/** Kartu karakter ala BitGrimoire: potret berbingkai, identitas, usia, dua meter, grid statistik, dan Yul. */
export function PlayerCard({ state, onOpenCharacter }: PlayerCardProps) {
  const c = state.character;
  const attr = getAttribute(c.attribute);
  const nature = getNature(c.nature);
  const origin = getOrigin(c.origin);
  const squad = c.squad ? getSquad(c.squad) : undefined;
  return (
    <section className="rail-card shrink-0 p-2.5" aria-label="Kartu karakter">
      <div className="flex items-start gap-2.5">
        <button
          type="button"
          onClick={onOpenCharacter}
          className="h-[58px] w-[52px] shrink-0 overflow-hidden rounded-[3px] border-2 border-magenta bg-grape transition-colors hover:border-rose"
          title="Buka Character"
          aria-label={`Potret ${c.name}`}
        >
          <PixelPortrait appearance={c.appearance} attribute={c.attribute} gender={c.gender} />
        </button>
        <div className="min-w-0 flex-1">
          <button type="button" onClick={onOpenCharacter} className="block w-full text-left" title="Buka Character">
            <span className="block truncate font-display text-[16px] font-semibold leading-tight text-silver hover:text-white">
              {c.name || 'Tanpa Nama'}
            </span>
          </button>
          <p className="truncate text-[10px] text-violet">
            {origin?.name ?? c.origin} · {nature?.name ?? c.nature}
          </p>
          <p className="flex items-center gap-1 truncate text-[10px] text-magenta">
            <Icon name="compass" size={10} className="shrink-0" />
            {squad?.name ?? 'Kerajaan Clover'} · {c.rank}
          </p>
        </div>
      </div>

      <div className="mt-2 flex items-end gap-2">
        <span className="font-display text-[30px] font-bold leading-none text-silver">{c.age}</span>
        <span className="pb-1 text-[10px] text-steel">tahun · {ageStage(c.age)}</span>
        <span className="ms-auto inline-flex items-center gap-1 rounded-[3px] border border-amethyst bg-night/70 px-1.5 py-1 text-[10px] font-semibold text-gold">
          <AttributeIcon id={c.attribute} size={11} />
          <span className="truncate">{attr.name}</span>
        </span>
      </div>

      <div className="mt-2 space-y-1.5">
        <Meter label="Health" icon="heart" value={c.stats.hp} max={c.stats.maxHp} color="#ef476f" />
        <Meter label="Kebahagiaan" icon="smile" value={state.actions.happiness} max={100} color="#f2c96b" />
        <Meter label="EXP" icon="star" value={c.exp} max={Math.max(1, expToNext(c.level))} color="#7ff0bd" />
      </div>

      <div className="mt-2 grid grid-cols-3 gap-1">
        {STAT_TILES.map((s) => (
          <div
            key={s.key}
            className="flex items-center gap-1 rounded-[3px] border border-amethyst/70 bg-night/70 px-1.5 py-1 text-[10px] font-semibold tabular-nums"
            title={s.label}
            aria-label={`${s.label} ${c.stats[s.key]}`}
          >
            <RailGlyph icon={s.icon} size={12} className={`shrink-0 ${s.color}`} />
            <span className="text-silver">{c.stats[s.key]}</span>
          </div>
        ))}
      </div>

      <div className="mt-2 flex items-center justify-between gap-1.5">
        <span className="pixel-pill border-magenta/70 bg-magenta/10 text-rose" title="Daun grimoire">
          <Icon name="clover" size={11} />
          {state.grimoire.leafCount} daun
        </span>
        <span className="pixel-pill border-violet/60 bg-violet/10 text-violet" title="Clover — mata uang event & kode">
          <Icon name="crown" size={11} />
          {state.actions.clovers}
        </span>
        <span className="inline-flex items-center gap-1 text-[12px] font-semibold tabular-nums text-gold" title="Yul — mata uang dalam game">
          <Icon name="coin" size={13} />
          {c.stats.yul}
        </span>
      </div>
    </section>
  );
}

export interface RightRailProps {
  state: GameState;
  onOpenActions: () => void;
  onOpenCharacter: () => void;
  onOpenSquad: () => void;
  onOpenCodes: () => void;
}

/** Kolom kanan ala BitGrimoire: tombol Akhiri Tahun besar, pintasan, dan kartu karakter. */
export function RightRail({ state, onOpenActions, onOpenCharacter, onOpenSquad, onOpenCodes }: RightRailProps) {
  const { dispatch, play } = useGame();
  const [confirm, setConfirm] = useState(false);
  const c = state.character;
  const squad = c.squad ? getSquad(c.squad) : undefined;
  const inLife = state.phase === 'dashboard';

  const onAdvance = () => {
    if (!inLife) return;
    if (state.actions.ap > 0 && !confirm) {
      setConfirm(true);
      play('click');
      return;
    }
    dispatch({ type: 'END_YEAR' });
    play('victory');
    setConfirm(false);
  };

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={onAdvance}
        disabled={!inLife}
        title={inLife ? 'Lompati satu tahun: usia +1, periode baru dimulai' : 'Tersedia di fase kehidupan'}
        className="w-full rounded-[3px] border-2 border-[#2a8f68] bg-magenta px-3 py-2.5 font-display text-[17px] font-bold uppercase tracking-wide text-ink transition-colors hover:bg-[#5fe3ad] active:translate-y-px disabled:cursor-not-allowed disabled:opacity-40"
      >
        <Icon name="hourglass" size={15} className="me-2 inline" />
        {confirm ? 'Klik Lagi — Akhiri Tahun' : 'Akhiri Tahun'}
      </button>
      <p className="text-center text-[10px] leading-snug text-steel">
        {confirm
          ? `Masih ada ${state.actions.ap} AP di Tahun ${state.actions.year}. Klik sekali lagi untuk yakin.`
          : 'Rencanakan tindakan Anda di tahun ini dan maju saat Anda mau.'}
      </p>
      <div className="grid grid-cols-3 gap-1.5">
        <button
          type="button"
          onClick={onOpenActions}
          className="rounded-[3px] border-2 border-[#a8842a] bg-gold px-2 py-2 font-display text-[13px] font-bold text-ink transition-colors hover:bg-[#f7d76b] active:translate-y-px"
        >
          <Icon name="bolt" size={13} className="me-1 inline" />
          Actions
        </button>
        <button
          type="button"
          onClick={onOpenCodes}
          className="rounded-[3px] border-2 border-[#2a8f68] bg-[#123b2d] px-2 py-2 font-display text-[13px] font-bold text-magenta transition-colors hover:bg-[#1a4d3a] active:translate-y-px"
          title="Tukar kode hadiah"
        >
          <Icon name="gift" size={13} className="me-1 inline" />
          Kode
        </button>
        <button
          type="button"
          onClick={onOpenCharacter}
          className="rounded-[3px] border-2 border-[#5c3fa0] bg-violet px-2 py-2 font-display text-[13px] font-bold text-ink transition-colors hover:bg-[#b08cf7] active:translate-y-px"
        >
          <Icon name="user" size={13} className="me-1 inline" />
          Profil
        </button>
      </div>

      <PlayerCard state={state} onOpenCharacter={onOpenCharacter} />

      <button
        type="button"
        onClick={onOpenSquad}
        className="w-full rounded-[3px] border-2 border-gold/80 bg-gold/15 px-3 py-2 font-display text-[13px] font-semibold text-gold transition-colors hover:bg-gold/25 active:translate-y-px"
      >
        <Icon name="flag" size={13} className="me-2 inline" />
        {squad ? `Markas ${squad.name}` : 'Magic Knights'} · Usia {c.age}
      </button>
    </div>
  );
}
