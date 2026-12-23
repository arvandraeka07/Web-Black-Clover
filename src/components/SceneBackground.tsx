import { useId } from 'react';

export type SceneVariant = 'home' | 'village' | 'tower' | 'exam' | 'arena' | 'squad' | 'hub';

export interface SceneBackgroundProps {
  variant?: SceneVariant;
  /** Warna aksen suasana (hex). */
  accent?: string;
  className?: string;
  dim?: boolean;
}

const SKY: Record<SceneVariant, [string, string, string]> = {
  home: ['#0b0714', '#1b0f2e', '#2a1236'],
  village: ['#101a2c', '#22304a', '#3b3355'],
  tower: ['#0a0614', '#211033', '#3a1338'],
  exam: ['#0d1524', '#1d2b3d', '#3a2f3f'],
  arena: ['#1a0a12', '#2c101f', '#3d1a20'],
  squad: ['#0b0d1a', '#1a1c33', '#33243f'],
  hub: ['#090a14', '#161229', '#2a1430'],
};

/**
 * Latar suasana orisinal bergaya low-poly: langit bergradasi, siluet gunung,
 * kastil kerajaan, semanggi raksasa di langit, dan partikel mana.
 */
export function SceneBackground({ variant = 'hub', accent = '#ff2e88', className, dim = false }: SceneBackgroundProps) {
  const rawId = useId();
  const id = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const skyId = `sky-${id}`;
  const glowId = `glow-${id}`;
  const mountainId = `mtn-${id}`;
  const [top, mid, bottom] = SKY[variant];

  return (
    <div className={`pointer-events-none absolute inset-0 overflow-hidden ${className ?? ''}`} aria-hidden="true">
      <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMax slice" className="h-full w-full">
        <defs>
          <linearGradient id={skyId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={top} />
            <stop offset="55%" stopColor={mid} />
            <stop offset="100%" stopColor={bottom} />
          </linearGradient>
          <radialGradient id={glowId} cx="50%" cy="32%" r="55%">
            <stop offset="0%" stopColor={accent} stopOpacity="0.4" />
            <stop offset="55%" stopColor={accent} stopOpacity="0.08" />
            <stop offset="100%" stopColor={accent} stopOpacity="0" />
          </radialGradient>
          <linearGradient id={mountainId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#241b3a" />
            <stop offset="100%" stopColor="#0c0814" />
          </linearGradient>
        </defs>

        <rect width="1440" height="900" fill={`url(#${skyId})`} />
        <rect width="1440" height="900" fill={`url(#${glowId})`} />

        {/* Bintang */}
        <g fill="#fff">
          {[
            [120, 120, 1.6, 0.7], [260, 210, 1.1, 0.5], [410, 96, 1.4, 0.6], [560, 180, 1, 0.45],
            [720, 70, 1.7, 0.7], [880, 150, 1.2, 0.5], [1030, 100, 1.5, 0.65], [1180, 190, 1, 0.45],
            [1320, 130, 1.4, 0.55], [190, 300, 1, 0.35], [960, 280, 1.1, 0.4], [1260, 330, 1.2, 0.4],
            [70, 420, 1, 0.3], [1370, 420, 1, 0.3], [520, 360, 1, 0.35], [840, 380, 1, 0.3],
          ].map(([cx, cy, r, o], i) => (
            <circle key={i} cx={cx} cy={cy} r={r} opacity={o} />
          ))}
        </g>

        {/* Semanggi raksasa di langit (motif orisinal) */}
        <g transform="translate(1090 210) scale(2.1)" opacity="0.18" fill={accent}>
          <path d="M0 0 C-16 -10 -16 -30 0 -34 C16 -30 16 -10 0 0 Z" />
          <path d="M0 0 C-16 -10 -16 -30 0 -34 C16 -30 16 -10 0 0 Z" transform="rotate(90)" />
          <path d="M0 0 C-16 -10 -16 -30 0 -34 C16 -30 16 -10 0 0 Z" transform="rotate(180)" />
          <path d="M0 0 C-16 -10 -16 -30 0 -34 C16 -30 16 -10 0 0 Z" transform="rotate(270)" />
        </g>

        {/* Gunung berlapis */}
        <path d="M0 720 L150 560 L260 640 L380 500 L520 660 L640 570 L760 690 L900 540 L1040 660 L1160 580 L1290 680 L1440 560 L1440 900 L0 900 Z" fill={`url(#${mountainId})`} opacity="0.85" />
        <path d="M0 780 L180 680 L330 750 L470 660 L610 760 L750 690 L900 770 L1060 690 L1210 780 L1340 710 L1440 780 L1440 900 L0 900 Z" fill="#0a0712" opacity="0.9" />

        {variant === 'tower' && (
          <g>
            <path d="M660 900 L660 470 L700 400 L740 470 L740 900 Z" fill="#14101f" stroke={accent} strokeOpacity="0.35" strokeWidth="2" />
            <path d="M700 400 L700 300 L712 280 L724 300 L724 400 Z" fill="#1d1630" stroke={accent} strokeOpacity="0.3" strokeWidth="1.5" />
            <circle cx="700" cy="250" r="46" fill={accent} opacity="0.12" />
            <circle cx="700" cy="250" r="22" fill={accent} opacity="0.22" />
          </g>
        )}

        {variant === 'arena' && (
          <g>
            <ellipse cx="720" cy="800" rx="560" ry="120" fill="#1a0d15" stroke="#e8c36a" strokeOpacity="0.25" strokeWidth="3" />
            <ellipse cx="720" cy="800" rx="430" ry="88" fill="none" stroke="#e8c36a" strokeOpacity="0.18" strokeWidth="2" strokeDasharray="10 14" />
            {[300, 480, 600, 840, 960, 1140].map((x, i) => (
              <rect key={i} x={x} y="600" width="26" height="120" rx="6" fill="#221423" stroke="#e8c36a" strokeOpacity="0.18" />
            ))}
          </g>
        )}

        {variant === 'village' && (
          <g opacity="0.9">
            {[
              [180, 640, 90, 70], [280, 660, 70, 55], [110, 690, 60, 46], [1230, 650, 84, 64], [1330, 670, 62, 48],
            ].map(([x, y, w, h], i) => (
              <g key={i}>
                <rect x={x} y={y} width={w} height={h} rx="4" fill="#18122a" stroke="#e8c36a" strokeOpacity="0.18" />
                <path d={`M${x - 8} ${y} L${x + w / 2} ${y - 34} L${x + w + 8} ${y} Z`} fill="#241a38" />
                <rect x={x + w * 0.35} y={y + h * 0.4} width={w * 0.3} height={h * 0.6} fill="#ffce7a" opacity="0.45" />
              </g>
            ))}
          </g>
        )}

        {(variant === 'home' || variant === 'hub' || variant === 'squad') && (
          <g transform="translate(720 470)" opacity="0.5">
            <path d="M-180 160 L-120 60 L-60 120 L0 30 L60 120 L130 50 L190 160 Z" fill="#120d20" />
            <path d="M-40 20 L-40 -90 L-20 -120 L0 -90 L0 20 Z" fill="#1b1430" stroke={accent} strokeOpacity="0.3" />
            <path d="M40 20 L40 -60 L62 -92 L84 -60 L84 20 Z" fill="#1b1430" stroke={accent} strokeOpacity="0.25" />
          </g>
        )}

        {/* Aura partikel mana */}
        <g fill={accent} opacity="0.5">
          {[[220, 600, 4], [420, 520, 3], [930, 560, 4], [1120, 640, 3], [700, 660, 5], [520, 700, 3], [1300, 560, 3], [150, 760, 4]].map(
            ([cx, cy, r], i) => (
              <circle key={i} cx={cx} cy={cy} r={r} opacity={0.25 + (i % 3) * 0.12} />
            ),
          )}
        </g>
      </svg>

      <div className="absolute inset-0 bg-gradient-to-b from-night/30 via-transparent to-night/90" />
      {dim && <div className="absolute inset-0 bg-night/55" />}
    </div>
  );
}
