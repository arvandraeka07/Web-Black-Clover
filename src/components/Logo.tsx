import { useId } from 'react';

export interface LogoProps {
  size?: number;
  className?: string;
}

const RING = [
  '....########....',
  '..##........##..',
  '.#............#.',
  '.#............#.',
  '#..............#',
  '#..............#',
  '#..............#',
  '#..............#',
  '#..............#',
  '#..............#',
  '#..............#',
  '.#............#.',
  '.#............#.',
  '..#..........#..',
  '..##........##..',
  '....########....',
];

const CLOVER = [
  '.##....##.',
  '####..####',
  '####..####',
  '.###..###.',
  '...####...',
  '..#.##.#..',
  '...####...',
  '....##....',
  '....##....',
  '..........',
];

function toPath(rows: string[], dx = 0, dy = 0): string {
  let d = '';
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      if (row[x] === '#') d += `M${x + dx} ${y + dy}h1v1h-1z`;
    }
  });
  return d;
}

/** Lambang piksel "Kitab Takdirku": cincin mint dengan semanggi emas di tengah. */
export function Logo({ size = 72, className }: LogoProps) {
  const rawId = useId();
  const id = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  return (
    <svg
      viewBox="0 0 16 16"
      width={size}
      height={size}
      shapeRendering="crispEdges"
      className={className}
      role="img"
      aria-label="Lambang Black Clover: Kitab Takdirku"
    >
      <defs>
        <radialGradient id={`lg-bg-${id}`} cx="50%" cy="40%" r="65%">
          <stop offset="0%" stopColor="#14342b" />
          <stop offset="100%" stopColor="#07100c" />
        </radialGradient>
      </defs>
      <rect x="0" y="0" width="16" height="16" fill={`url(#lg-bg-${id})`} />
      <path d={toPath(RING)} fill="#7ff0bd" />
      <path d={toPath(CLOVER, 3, 3)} fill="#f2c96b" />
    </svg>
  );
}
