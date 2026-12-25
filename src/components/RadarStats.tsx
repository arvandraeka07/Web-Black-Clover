import type { Stats } from '../types/game';

interface RadarAxis {
  label: string;
  /** Nilai ternormalisasi 0..100 untuk panjang jari-jari. */
  value: number;
  /** Teks nilai asli untuk legenda. */
  display: string;
}

const clampPct = (n: number) => Math.max(0, Math.min(100, n));

function pointAt(index: number, count: number, radius: number): readonly [number, number] {
  const angle = (index / count) * Math.PI * 2 - Math.PI / 2;
  return [Math.cos(angle) * radius, Math.sin(angle) * radius] as const;
}

function RadarFigure({ title, axes, color }: { title: string; axes: RadarAxis[]; color: string }) {
  const n = axes.length;
  const ring = (r: number) =>
    axes
      .map((_, i) => pointAt(i, n, r).join(','))
      .join(' ');
  const shape = axes
    .map((ax, i) => pointAt(i, n, 3 + clampPct(ax.value) * 0.52).join(','))
    .join(' ');
  return (
    <div className="panel-soft px-3 py-2.5">
      <p className="section-label mb-1 text-center">{title}</p>
      <svg viewBox="-60 -60 120 120" className="mx-auto w-44 max-w-full" aria-hidden="true">
        <polygon points={ring(55)} fill="none" stroke="#2f8f74" strokeWidth="0.8" />
        <polygon points={ring(27.5)} fill="none" stroke="#1f4a40" strokeWidth="0.6" />
        {axes.map((_, i) => {
          const [x, y] = pointAt(i, n, 55);
          return <line key={i} x1="0" y1="0" x2={x} y2={y} stroke="#1f4a40" strokeWidth="0.6" />;
        })}
        <polygon points={shape} fill={`${color}55`} stroke={color} strokeWidth="1.2" />
        {axes.map((_, i) => {
          const [x, y] = pointAt(i, n, 48);
          return (
            <text key={i} x={x} y={y} fontSize="7.5" fill="#eef6f2" textAnchor="middle" dominantBaseline="central">
              {i + 1}
            </text>
          );
        })}
      </svg>
      <ul className="mt-1 grid grid-cols-2 gap-x-3 gap-y-0.5 text-[11px]">
        {axes.map((ax, i) => (
          <li key={ax.label} className="flex items-center justify-between gap-1">
            <span className="truncate text-steel">
              {i + 1}. {ax.label}
            </span>
            <b className="shrink-0 font-semibold tabular-nums text-silver">{ax.display}</b>
          </li>
        ))}
      </ul>
    </div>
  );
}

export interface RadarStatsProps {
  stats: Stats;
  happiness: number;
  className?: string;
}

/** Radar statistik (ala Statistik v5): 6 stat tempur dan 6 stat kehidupan. */
export function RadarStats({ stats, happiness, className }: RadarStatsProps) {
  const combat: RadarAxis[] = [
    { label: 'Kekuatan', value: stats.strength, display: String(stats.strength) },
    { label: 'Pertahanan', value: stats.defense, display: String(stats.defense) },
    { label: 'Kecepatan', value: stats.speed, display: String(stats.speed) },
    { label: 'Kekuatan Sihir', value: stats.magicPower, display: String(stats.magicPower) },
    { label: 'Kecerdasan', value: stats.intelligence, display: String(stats.intelligence) },
    { label: 'Keberuntungan', value: stats.luck, display: String(stats.luck) },
  ];
  const hpPct = stats.maxHp > 0 ? (stats.hp / stats.maxHp) * 100 : 0;
  const manaPct = stats.maxMana > 0 ? (stats.mana / stats.maxMana) * 100 : 0;
  const life: RadarAxis[] = [
    { label: 'Kesehatan', value: hpPct, display: `${Math.round(stats.hp)}/${Math.round(stats.maxHp)}` },
    { label: 'Mana', value: manaPct, display: `${Math.round(stats.mana)}/${Math.round(stats.maxMana)}` },
    { label: 'Kebahagiaan', value: happiness, display: String(Math.round(happiness)) },
    { label: 'Ketenaran', value: stats.reputation, display: String(stats.reputation) },
    { label: 'Kekayaan', value: stats.yul / 10, display: `${stats.yul} Yul` },
    { label: 'Keberuntungan', value: stats.luck, display: String(stats.luck) },
  ];
  return (
    <div className={`grid gap-2 sm:grid-cols-2 ${className ?? ''}`}>
      <RadarFigure title="Stat Tempur" axes={combat} color="#e0b063" />
      <RadarFigure title="Stat Kehidupan" axes={life} color="#7ff0bd" />
    </div>
  );
}
