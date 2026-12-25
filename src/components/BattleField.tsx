// Latar medan pertarungan pixel-art untuk layar duel ala Pokémon.
// Semua bentuk berupa balok/persegi tajam (shapeRendering crispEdges) agar selaras
// dengan bahasa visual piksel aplikasi.

export interface BattleFieldProps {
  /** Warna aksen atribut lawan (hex) untuk bendera sudut. */
  accent?: string;
  className?: string;
}

function Platform({ cx, cy, width }: { cx: number; cy: number; width: number }) {
  // Alas bertingkat: elips piksel dari tumpukan balok.
  const rows = [
    { dy: 0, w: width * 0.62, c: '#6cae6e' },
    { dy: 4, w: width * 0.88, c: '#5c9c6f' },
    { dy: 10, w: width, c: '#4f8a63' },
    { dy: 17, w: width * 0.94, c: '#3f7556' },
    { dy: 23, w: width * 0.72, c: '#2f5a45' },
    { dy: 28, w: width * 0.42, c: '#26493a' },
  ];
  return (
    <g>
      {rows.map((row, i) => (
        <rect key={i} x={cx - row.w / 2} y={cy + row.dy} width={row.w} height={i === 0 ? 4 : 7} fill={row.c} />
      ))}
    </g>
  );
}

/** Medan rumput berbukit: langit biru, matahari balok, pegunungan, awan, dan dua panggung duel. */
export function BattleField({ accent = '#f2c96b', className }: BattleFieldProps) {
  const flag = /^#[0-9a-fA-F]{6}$/.test(accent) && accent.toLowerCase() !== '#7ff0bd' && accent.toLowerCase() !== '#7ff0bd' ? accent : '#f2c96b';
  return (
    <svg
      className={`h-full w-full ${className ?? ''}`}
      viewBox="0 0 480 270"
      preserveAspectRatio="xMidYMid slice"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {/* Langit dan matahari */}
      <rect x="0" y="0" width="480" height="270" fill="#5aa9e6" />
      <g fill="#ffe9a8">
        <rect x="392" y="26" width="32" height="32" />
        <rect x="402" y="14" width="12" height="56" />
        <rect x="380" y="36" width="56" height="12" />
      </g>

      {/* Awan piksel */}
      {[
        [46, 44, 78],
        [186, 28, 58],
        [300, 58, 66],
      ].map(([x, y, w], i) => (
        <g key={i} fill="#ffffff" opacity="0.85">
          <rect x={x} y={y} width={w} height="10" />
          <rect x={x + 14} y={y - 8} width={w - 34} height="8" />
        </g>
      ))}

      {/* Pegunungan jauh */}
      <path d="M0 140 L36 96 L70 124 L104 84 L142 126 L178 100 L212 132 L250 88 L292 128 L326 104 L366 134 L408 92 L444 120 L480 100 V270 H0Z" fill="#2f6b5a" />
      <path d="M104 84 L120 108 L100 118 L88 102 Z" fill="#3f8a70" />
      <path d="M250 88 L266 112 L246 122 L234 106 Z" fill="#3f8a70" />
      <path d="M408 92 L424 116 L404 126 L392 110 Z" fill="#3f8a70" />

      {/* Bukit dan lapisan rumput */}
      <path d="M0 152 L44 138 L92 148 L140 134 L194 146 L244 132 L298 146 L344 134 L396 146 L440 136 L480 142 V270 H0Z" fill="#3f7d4e" />
      <rect x="0" y="162" width="480" height="108" fill="#3f7d4e" />
      <rect x="0" y="162" width="480" height="6" fill="#4f935e" />
      <rect x="0" y="236" width="480" height="34" fill="#2f6b45" />

      {/* Rumpun rumput */}
      {[[40, 206], [210, 210], [300, 232], [436, 214], [164, 246], [396, 190]].map(([x, y], i) => (
        <g key={i} fill="#2f6b45">
          <rect x={x} y={y} width="3" height="8" />
          <rect x={x + 5} y={y - 4} width="3" height="12" />
          <rect x={x + 10} y={y + 1} width="3" height="7" />
        </g>
      ))}

      {/* Bendera sudut berwarna aksen atribut */}
      <g>
        <rect x="18" y="120" width="4" height="42" fill="#4a2c1a" />
        <path d="M22 120 h22 l-7 7 7 7 h-22 Z" fill={flag} />
        <rect x="458" y="120" width="4" height="42" fill="#4a2c1a" />
        <path d="M458 120 h-22 l7 7 -7 7 h22 Z" fill={flag} />
      </g>

      {/* Panggung duel */}
      <Platform cx={352} cy={160} width={150} />
      <Platform cx={122} cy={232} width={200} />
    </svg>
  );
}
