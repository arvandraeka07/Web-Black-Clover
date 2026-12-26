import { pixelAssetUrl, uiBarKey } from '../art/assets';
import { Icon, type IconName } from './Icon';

export type BarTone = 'hp' | 'mana' | 'exp' | 'mastery' | 'enemyHp';

const TONE_ASSET: Record<BarTone, 'hp' | 'mana' | 'xp'> = {
  hp: 'hp',
  enemyHp: 'hp',
  mana: 'mana',
  exp: 'xp',
  mastery: 'xp',
};

const TONE_CLASS: Record<BarTone, string> = {
  hp: 'from-[#59e39b] via-[#2fbf7a] to-[#177a52]',
  enemyHp: 'from-[#ff8a5a] via-[#ff3d5a] to-[#a30f3a]',
  mana: 'from-[#6fb7e0] via-[#3d8bff] to-[#2a3fd0]',
  exp: 'from-[#f7e3a8] via-[#f2c96b] to-[#b98a2e]',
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
      {/* Bingkai & isi bar pixel-art (ui/bar): lebar isi mengikuti persentase; gradien tetap jadi fallback. */}
      <div
        className={`${size === 'sm' ? 'h-[14px]' : 'h-[18px]'} relative w-full overflow-hidden rounded-[3px] bg-night/80`}
        style={{
          borderStyle: 'solid',
          borderWidth: 3,
          borderImage: `url(${pixelAssetUrl(uiBarKey('bingkai') ?? 'ui/bar/bingkai.png')}) 3 fill / 3px stretch`,
          imageRendering: 'pixelated',
        }}
        role="progressbar"
        aria-label={label ?? 'Meter'}
        aria-valuemin={0}
        aria-valuemax={Math.round(safeMax)}
        aria-valuenow={Math.round(safeValue)}
      >
        <span className="absolute inset-0 block overflow-hidden">
          <span
            className={`block h-full bg-gradient-to-r ${TONE_CLASS[tone]} transition-[width] duration-500 ease-out`}
            style={{
              width: `${pct}%`,
              backgroundImage: `url(${pixelAssetUrl(uiBarKey(TONE_ASSET[tone]) ?? 'ui/bar/hp.png')}), linear-gradient(90deg, #2fbf7a, #177a52)`,
              backgroundSize: '100% 100%',
              imageRendering: 'pixelated',
            }}
          />
        </span>
      </div>
    </div>
  );
}
