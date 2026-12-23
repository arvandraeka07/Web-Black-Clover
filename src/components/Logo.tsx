import { useId } from 'react';

export interface LogoProps {
  size?: number;
  className?: string;
}

/**
 * Lambang orisinal "Black Clover: Kitab Takdirku":
 * perisai grimoire gelap berbingkai emas dengan semanggi empat daun dan kilau magenta.
 */
export function Logo({ size = 72, className }: LogoProps) {
  const rawId = useId();
  const id = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const shield = `shield-${id}`;
  const gold = `gold-${id}`;
  const glow = `glow-${id}`;

  return (
    <svg
      viewBox="0 0 96 96"
      width={size}
      height={size}
      className={className}
      role="img"
      aria-label="Lambang Black Clover: Kitab Takdirku"
    >
      <defs>
        <linearGradient id={shield} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#35205a" />
          <stop offset="50%" stopColor="#1a1029" />
          <stop offset="100%" stopColor="#08060d" />
        </linearGradient>
        <linearGradient id={gold} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fbeab8" />
          <stop offset="50%" stopColor="#e8c36a" />
          <stop offset="100%" stopColor="#9c7426" />
        </linearGradient>
        <radialGradient id={glow} cx="50%" cy="42%" r="58%">
          <stop offset="0%" stopColor="#ff2e88" stopOpacity="0.55" />
          <stop offset="65%" stopColor="#ff2e88" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#ff2e88" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Perisai */}
      <path
        d="M48 4 84 15.5V45c0 21-13.5 35.5-36 46C25.5 80.5 12 66 12 45V15.5L48 4Z"
        fill={`url(#${shield})`}
        stroke={`url(#${gold})`}
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      <path
        d="M48 11 78.5 21.2V45c0 18-11.5 30.2-30.5 39.8C29 75.2 17.5 63 17.5 45V21.2L48 11Z"
        fill={`url(#${glow})`}
        stroke="#e8c36a"
        strokeOpacity="0.3"
        strokeWidth="1"
      />

      {/* Semanggi empat daun */}
      <g transform="rotate(45 48 45)">
        <g fill={`url(#${gold})`}>
          <path d="M48 45 C37 39 37 23 48 20 C59 23 59 39 48 45 Z" />
          <path d="M48 45 C37 39 37 23 48 20 C59 23 59 39 48 45 Z" transform="rotate(90 48 45)" />
          <path d="M48 45 C37 39 37 23 48 20 C59 23 59 39 48 45 Z" transform="rotate(180 48 45)" />
          <path d="M48 45 C37 39 37 23 48 20 C59 23 59 39 48 45 Z" transform="rotate(270 48 45)" />
        </g>
        {/* Urat daun */}
        <g stroke="#7c5a1d" strokeOpacity="0.55" strokeWidth="1.1" fill="none" strokeLinecap="round">
          <path d="M48 43V27" />
          <path d="M48 43V27" transform="rotate(90 48 45)" />
          <path d="M48 43V27" transform="rotate(180 48 45)" />
          <path d="M48 43V27" transform="rotate(270 48 45)" />
        </g>
      </g>
      <circle cx="48" cy="45" r="3" fill="#1a1029" stroke="#fbeab8" strokeWidth="1" />

      {/* Tangkai */}
      <path d="M48 50 C48 61 44 70 39 78" fill="none" stroke={`url(#${gold})`} strokeWidth="3" strokeLinecap="round" />

      {/* Kilau */}
      <g fill="#ff6fb0">
        <path d="M70 26l1.2 3 3 1.2-3 1.2-1.2 3-1.2-3-3-1.2 3-1.2 1.2-3Z" opacity="0.9" />
        <path d="M24 60l0.9 2.2 2.2 0.9-2.2 0.9-0.9 2.2-0.9-2.2-2.2-0.9 2.2-0.9 0.9-2.2Z" opacity="0.7" />
      </g>
    </svg>
  );
}
