import type { Stats } from '../types/game';
import { Icon, type IconName } from './Icon';
import { UiIcon } from './PixelIcon';

/** Ikon statistik yang punya padanan pixel di `icons/ui/`; sisanya tetap ikon glyph. */
const STAT_UI: Partial<Record<IconName, { name: 'hp' | 'mana' | 'skill' | 'attack' | 'defend'; fallback: IconName }>> = {
  heart: { name: 'hp', fallback: 'heart' },
  sparkles: { name: 'mana', fallback: 'sparkles' },
  bolt: { name: 'skill', fallback: 'bolt' },
  swords: { name: 'attack', fallback: 'swords' },
  shield: { name: 'defend', fallback: 'shield' },
};

function StatGlyph({ icon, size }: { icon: IconName; size: number }) {
  const ui = STAT_UI[icon];
  if (ui) return <UiIcon name={ui.name} size={size} fallbackIcon={ui.fallback} />;
  return <Icon name={icon} size={size} />;
}

interface StatItem {
  key: keyof Stats | 'hpMax' | 'manaMax';
  label: string;
  icon: IconName;
  value: string;
  hint?: string;
}

export interface StatsPanelProps {
  stats: Stats;
  compact?: boolean;
  className?: string;
}

/** Kisi statistik karakter yang dipakai di masa kecil dan dasbor. */
export function StatsPanel({ stats, compact = false, className }: StatsPanelProps) {
  const items: StatItem[] = [
    { key: 'hp', label: 'HP', icon: 'heart', value: `${Math.round(stats.hp)} / ${Math.round(stats.maxHp)}` },
    { key: 'mana', label: 'Mana', icon: 'sparkles', value: `${Math.round(stats.mana)} / ${Math.round(stats.maxMana)}` },
    { key: 'magicPower', label: 'Magic Power', icon: 'bolt', value: String(stats.magicPower) },
    { key: 'strength', label: 'Strength', icon: 'swords', value: String(stats.strength) },
    { key: 'defense', label: 'Defense', icon: 'shield', value: String(stats.defense) },
    { key: 'speed', label: 'Speed', icon: 'footprints', value: String(stats.speed) },
    { key: 'intelligence', label: 'Intelligence', icon: 'bookOpen', value: String(stats.intelligence) },
    { key: 'luck', label: 'Luck', icon: 'star', value: String(stats.luck) },
    { key: 'reputation', label: 'Reputasi', icon: 'flag', value: String(stats.reputation) },
    { key: 'yul', label: 'Yul', icon: 'coin' as IconName, value: String(stats.yul) },
  ];

  return (
    <dl className={`grid gap-2 ${compact ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5'} ${className ?? ''}`}>
      {items.map((item) => (
        <div key={item.label} className={`panel-soft flex items-center ${compact ? 'gap-1.5 px-2 py-1.5' : 'gap-2.5 px-3 py-2'}`}>
          <span className={`grid shrink-0 place-items-center rounded-lg border border-amethyst/50 bg-night/60 text-gold ${compact ? 'h-6 w-6' : 'h-8 w-8'}`}>
            <StatGlyph icon={item.icon} size={compact ? 12 : 15} />
          </span>
          <div className="min-w-0">
            <dt className={`truncate font-bold uppercase tracking-wide text-steel ${compact ? 'text-[9px]' : 'text-[10px] tracking-wider'}`}>{item.label}</dt>
            <dd className={`truncate font-semibold tabular-nums text-silver ${compact ? 'text-xs' : 'text-sm'}`}>{item.value}</dd>
          </div>
        </div>
      ))}
    </dl>
  );
}
