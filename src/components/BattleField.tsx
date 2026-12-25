// Latar medan pertarungan pixel-art untuk layar duel ala Pokémon.
// Semua bentuk berupa balok/persegi tajam (shapeRendering crispEdges) agar selaras
// dengan bahasa visual piksel aplikasi.

export interface BattleFieldProps {
  /** Warna aksen atribut lawan (hex) untuk pita horizon. */
  accent?: string;
  className?: string;
}

function Platform({ cx, cy, width }: { cx: number; cy: number; width: number }) {
  // Alas bertingkat: elips piksel dari tumpukan balok.
  const rows = [
    { dy: 0, w: width * 0.62, c: '#5c9c6f' },
    { dy: 4, w: width * 0.88, c: '#4f8a63' },
    { dy: 10, w: width, c: '#3f7556' },
    { dy: 17, w: width * 0.94, c: '#2f5a45' },
    { dy: 23, w: width * 0.72, c: '#26493a' },
    { dy: 28, w: width * 0.42, c: '#1d392f' },
  ];
  return (
    <g>
      {rows.map((row, i) => (
        <rect key={i} x={cx - row.w / 2} y={cy + row.dy} width={row.w} height={i === 0 ? 4 : 7} fill={row.c} />
      ))}
    </g>
  );
}

/** Medan rumput berbukit bergaya Game Boy Advance: langit bertingkat, matahari balok, bukit, dan dua panggung duel. */
export function BattleField({ accent = '#43d69b', className }: BattleFieldProps) {
  const stars: [number, number][] = [
    [22, 14], [58, 26], [96, 10], [141, 22], [182, 8], [232, 18], [286, 12], [318, 30], [368, 16], [430, 24], [462, 10],
  ];
  return (
    <svg
      className={`h-full w-full ${className ?? ''}`}
      viewBox="0 0 480 270"
      preserveAspectRatio="xMidYMid slice"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {/* Langit bertingkat */}
      <rect x="0" y="0" width="480" height="270" fill="#0c2027" />
      <rect x="0" y="42" width="480" height="46" fill="#113039" />
      <rect x="0" y="88" width="480" height="34" fill="#174344" />
      <rect x="0" y="122" width="480" height="18" fill="#1f5450" />
      <rect x="0" y="132" width="480" height="10" fill={accent} opacity="0.22" />
      <rect x="0" y="140" width="480" height="130" fill="#1f4534" />

      {/* Bintang piksel */}
      {stars.map(([x, y], i) => (
        <rect key={i} x={x} y={y} width={i % 3 === 0 ? 3 : 2} height={i % 3 === 0 ? 3 : 2} fill={i % 4 === 0 ? '#f2c94c' : '#bfe8d8'} opacity={i % 2 === 0 ? 0.9 : 0.55} />
      ))}

      {/* Matahari balok */}
      <g opacity="0.95">
        <rect x="372" y="24" width="34" height="34" fill="#f2c94c" />
        <rect x="378" y="30" width="22" height="22" fill="#ffe38a" />
        <rect x="364" y="36" width="6" height="10" fill="#f2c94c" />
        <rect x="408" y="36" width="6" height="10" fill="#f2c94c" />
        <rect x="384" y="16" width="10" height="6" fill="#f2c94c" />
        <rect x="384" y="60" width="10" height="6" fill="#f2c94c" />
      </g>

      {/* Awan piksel */}
      {[
        [48, 48, 64, '#1c4750'],
        [76, 40, 40, '#1c4750'],
        [250, 58, 80, '#1a424b'],
        [282, 48, 52, '#1a424b'],
      ].map(([x, y, w, c], i) => (
        <g key={i}>
          <rect x={x as number} y={y as number} width={w as number} height="9" fill={c as string} />
          <rect x={(x as number) + 10} y={(y as number) - 7} width={(w as number) - 26} height="7" fill={c as string} />
        </g>
      ))}

      {/* Bukit jauh bertingkat */}
      <path d="M0 140h26v-10h22v-12h20v-12h22v12h20v10h30v12h40v-8h18v-10h20v-12h24v12h20v10h26v10h60v-12h22v-12h24v12h22v10h32v12h96v130H0Z" fill="#173a34" />
      <path d="M0 152h48v-8h32v-8h30v8h34v10h72v-10h28v-8h30v8h28v12h90v-10h24v-8h32v14h82v130H0Z" fill="#1b4638" />

      {/* Lapisan rumput */}
      <rect x="0" y="162" width="480" height="108" fill="#24523c" />
      <rect x="0" y="162" width="480" height="6" fill="#2e6a4a" />
      {Array.from({ length: 24 }, (_, i) => (
        <rect key={i} x={(i * 37) % 470} y={176 + ((i * 23) % 70)} width={i % 3 === 0 ? 10 : 6} height="3" fill={i % 2 === 0 ? '#2e6a4a' : '#1f4736'} />
      ))}
      {/* Rumpun rumput */}
      {[[40, 206], [210, 196], [300, 232], [436, 214], [164, 236], [396, 190]].map(([x, y], i) => (
        <g key={i} fill="#3f8a5f">
          <rect x={x} y={y} width="3" height="8" />
          <rect x={x + 5} y={y - 4} width="3" height="12" />
          <rect x={x + 10} y={y + 1} width="3" height="7" />
        </g>
      ))}

      {/* Panggung duel */}
      <Platform cx={352} cy={160} width={150} />
      <Platform cx={122} cy={232} width={200} />
    </svg>
  );
}
