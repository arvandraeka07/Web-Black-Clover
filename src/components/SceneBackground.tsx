export type SceneVariant = 'home' | 'village' | 'tower' | 'exam' | 'arena' | 'squad' | 'hub';

export interface SceneBackgroundProps {
  variant?: SceneVariant;
  /** Warna aksen suasana (hex). */
  accent?: string;
  className?: string;
  dim?: boolean;
}

const SKY: Record<SceneVariant, [string, string, string]> = {
  home: ['#0a1a20', '#12303a', '#1a444a'],
  village: ['#0a1c1e', '#123a32', '#1c4d3c'],
  tower: ['#0c1826', '#152c44', '#1e3d57'],
  exam: ['#0a1b24', '#12333f', '#1b4650'],
  arena: ['#101c1a', '#17332e', '#22463c'],
  squad: ['#0b1820', '#12303a', '#1d414a'],
  hub: ['#0a181c', '#112e32', '#173f3f'],
};

const HILL: Record<SceneVariant, [string, string]> = {
  home: ['#173a36', '#1e4a3e'],
  village: ['#143a2e', '#1c4a38'],
  tower: ['#152f44', '#1d3c54'],
  exam: ['#143540', '#1c4450'],
  arena: ['#16362e', '#1f473a'],
  squad: ['#13323a', '#1b4148'],
  hub: ['#143436', '#1c4444'],
};

/** Siluet khas tiap suasana dalam bentuk balok piksel. */
function Landmark({ variant }: { variant: SceneVariant }) {
  if (variant === 'tower') {
    return (
      <g>
        <rect x="286" y="66" width="46" height="110" fill="#1b3550" />
        <rect x="278" y="58" width="62" height="10" fill="#27496a" />
        <rect x="300" y="34" width="18" height="34" fill="#1b3550" />
        <rect x="294" y="24" width="30" height="12" fill="#27496a" />
        <rect x="306" y="92" width="8" height="14" fill="#f2c94c" />
        <rect x="298" y="126" width="8" height="14" fill="#f2c94c" />
      </g>
    );
  }
  if (variant === 'village') {
    return (
      <g>
        {[
          [96, 150, 54],
          [184, 162, 42],
          [340, 154, 50],
        ].map(([x, y, w], i) => (
          <g key={i}>
            <rect x={x} y={y} width={w} height={40} fill="#24443c" />
            <rect x={x - 6} y={y - 8} width={w + 12} height={10} fill="#3a2f4a" />
            <rect x={x + 10} y={y + 14} width="10" height="12" fill="#f2c94c" opacity="0.75" />
            <rect x={x + w - 22} y={y + 14} width="10" height="12" fill="#f2c94c" opacity="0.5" />
          </g>
        ))}
      </g>
    );
  }
  if (variant === 'exam' || variant === 'arena') {
    return (
      <g>
        <rect x="60" y="132" width="360" height="34" fill="#21424a" />
        <rect x="72" y="120" width="24" height="14" fill="#2a505a" />
        <rect x="124" y="120" width="24" height="14" fill="#2a505a" />
        <rect x="332" y="120" width="24" height="14" fill="#2a505a" />
        <rect x="384" y="120" width="24" height="14" fill="#2a505a" />
        <rect x="150" y="142" width="16" height="24" fill="#0d1c1f" />
        <rect x="316" y="142" width="16" height="24" fill="#0d1c1f" />
      </g>
    );
  }
  if (variant === 'squad') {
    return (
      <g>
        <rect x="70" y="90" width="8" height="80" fill="#2a4a52" />
        <rect x="78" y="92" width="44" height="26" fill="#1e3d44" />
        <rect x="86" y="100" width="26" height="4" fill="#f2c94c" opacity="0.8" />
        <rect x="402" y="90" width="8" height="80" fill="#2a4a52" />
        <rect x="358" y="92" width="44" height="26" fill="#1e3d44" />
        <rect x="366" y="100" width="26" height="4" fill="#f2c94c" opacity="0.8" />
      </g>
    );
  }
  return null;
}

/**
 * Latar suasana piksel: langit bertingkat, bintang balok, bukit bertangga, dan siluet khas
 * (menara grimoire, desa, arena, atau balai pasukan). Selaras dengan bahasa visual piksel.
 */
export function SceneBackground({ variant = 'hub', accent = '#43d69b', className, dim = false }: SceneBackgroundProps) {
  const [top, mid, bottom] = SKY[variant];
  const [hillFar, hillNear] = HILL[variant];
  const stars: [number, number][] = [
    [24, 18], [58, 34], [102, 12], [148, 28], [196, 10], [244, 26], [292, 14], [338, 32], [392, 16], [438, 28], [470, 12], [76, 62], [180, 54], [420, 58],
  ];

  return (
    <div className={`pointer-events-none absolute inset-0 overflow-hidden ${className ?? ''}`} aria-hidden="true">
      <svg viewBox="0 0 480 300" preserveAspectRatio="xMidYMax slice" shapeRendering="crispEdges" className="h-full w-full">
        <rect x="0" y="0" width="480" height="300" fill={top} />
        <rect x="0" y="70" width="480" height="54" fill={mid} />
        <rect x="0" y="124" width="480" height="38" fill={bottom} />
        <rect x="0" y="156" width="480" height="8" fill={accent} opacity="0.22" />

        {/* Bintang & awan piksel */}
        {stars.map(([x, y], i) => (
          <rect key={i} x={x} y={y} width={i % 4 === 0 ? 3 : 2} height={i % 4 === 0 ? 3 : 2} fill={i % 3 === 0 ? '#f2c94c' : '#bfe8d8'} opacity={i % 2 === 0 ? 0.8 : 0.45} />
        ))}
        {[
          [212, 44, 70],
          [340, 70, 58],
        ].map(([x, y, w], i) => (
          <g key={i} fill={bottom} opacity="0.65">
            <rect x={x} y={y} width={w} height={8} />
            <rect x={x + 10} y={y - 6} width={w - 28} height={6} />
          </g>
        ))}

        {/* Bukit jauh bertangga */}
        <path d="M0 160h24v-10h22v-12h20v-12h22v12h22v12h34v8h44v-10h20v-12h22v-10h24v10h22v14h26v8h58v-12h24v-12h24v12h22v10h30v12h96v132H0Z" fill={hillFar} />
        <Landmark variant={variant} />
        <path d="M0 178h44v-8h34v-8h30v8h34v10h70v-10h30v-8h30v8h28v12h88v-10h26v-8h30v14h86v124H0Z" fill={hillNear} />

        {/* Tanah */}
        <rect x="0" y="190" width="480" height="110" fill={hillNear} />
        <rect x="0" y="190" width="480" height="6" fill={accent} opacity="0.12" />
        {Array.from({ length: 22 }, (_, i) => (
          <rect key={i} x={(i * 41) % 470} y={204 + ((i * 19) % 70)} width={i % 3 === 0 ? 10 : 6} height="3" fill="#ffffff" opacity="0.05" />
        ))}
      </svg>
      {dim && <div className="absolute inset-0 bg-night/55" />}
    </div>
  );
}
