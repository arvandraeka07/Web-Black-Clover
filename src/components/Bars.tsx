import { Icon, type IconName } from './Icon';

export type BarTone = 'hp' | 'mana' | 'exp' | 'mastery' | 'enemyHp';

const TONE_CLASS: Record<BarTone, string> = {
  hp: 'from-[#59e39b] via-[#2fbf7a] to-[#177a52]',
  enemyHp: 'from-[#ff8a5a] via-[#ff3d5a] to-[#a30f3a]',
  mana: 'from-[#7fd0ff] via-[#3d8bff] to-[#2a3fd0]',
  exp: 'from-[#f7e3a8] via-[#e8c36a] to-[#b98a2e]',
  mastery: 'from-[#ff6fb0] via-[#ff2e88] to-[#a3125a]',
};

export interface StatBarProps {
  label?: string;
  value: number;
  max: number;
  tone?: BarTone;
  icon?: IconName;
  size?: 'sm' | 'md';
  className?: string;
  /** Teks nilai khusus di kanan (mis. "120 / 150"). Default: value / max. */
  valueText?: string;
}

/** Batang meter aksesibel (role progressbar) untuk HP, Mana, EXP, Mastery. */
export function StatBar({ label, value, max, tone = 'hp', icon, size = 'md', className, valueText }: StatBarProps) {
  const safeMax = Math.max(1, max);
  const safeValue = Math.max(0, value);
  const pct = Math.max(0, Math.min(100, (safeValue / safeMax) * 100));
  return (
    <div className={className}>
      <div className="mb-1 flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-wider text-steel">
        <span className="inline-flex items-center gap-1.5">
          {icon && <Icon name={icon} size={13} />}
          {label}
        </span>
        <span className="tabular-nums text-silver">
          {valueText ?? `${Math.round(safeValue)} / ${Math.round(max)}`}
        </span>
      </div>
      <div
        className={`${size === 'sm' ? 'h-1.5' : 'h-2.5'} w-full overflow-hidden rounded-full border border-white/5 bg-night/80`}
        role="progressbar"
        aria-label={label ?? 'Meter'}
        aria-valuemin={0}
        aria-valuemax={Math.round(safeMax)}
        aria-valuenow={Math.round(safeValue)}
      >
        <div
          className={`h-full rounded-full bg-gradient-to-r ${TONE_CLASS[tone]} transition-[width] duration-500 ease-out`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
