export type SceneVariant = 'home' | 'village' | 'tower' | 'exam' | 'arena' | 'squad' | 'hub';

export interface SceneBackgroundProps {
  variant?: SceneVariant;
  /** Warna aksen suasana (hex) untuk bendera/hiasan. */
  accent?: string;
  className?: string;
  dim?: boolean;
}

type SkyKey = 'day' | 'dusk' | 'night';

const SKY: Record<SkyKey, { sky: string; sun: string; cloud: string; far: string; near: string }> = {
  day: { sky: '#5aa9e6', sun: '#ffe9a8', cloud: '#ffffff', far: '#2f6b5a', near: '#3a7a64' },
  dusk: { sky: '#f08a5d', sun: '#ffe9a8', cloud: '#ffd9b8', far: '#2f6b5a', near: '#3a7a64' },
  night: { sky: '#2b2f77', sun: '#f5e6a8', cloud: '#4a4f9a', far: '#232858', near: '#2e3470' },
};

const VARIANT_SKY: Record<SceneVariant, SkyKey> = {
  home: 'day',
  village: 'day',
  tower: 'dusk',
  exam: 'day',
  arena: 'dusk',
  squad: 'day',
  hub: 'dusk',
};

const GRASS = '#3f7d4e';
const GRASS_DARK = '#2f6b45';
const GRASS_LIGHT = '#4f935e';
const HOUSE = '#c9a574';
const HOUSE_SIDE = '#b08c5c';
const ROOF = '#8b3f3f';
const ROOF_DARK = '#6e2f2f';
const DOOR = '#4a2c1a';
const STONE = '#9aa0b8';
const STONE_DARK = '#7f86a0';
const TOWER_ROOF = '#8a5a2c';
const WINDOW = '#ffe9a8';

function House({ x, y, w = 22, h = 15 }: { x: number; y: number; w?: number; h?: number }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill={HOUSE} />
      <rect x={x + w - 5} y={y} width="5" height={h} fill={HOUSE_SIDE} />
      <path d={`M${x - 3} ${y} L${x + w / 2} ${y - 10} L${x + w + 3} ${y} Z`} fill={ROOF} />
      <path d={`M${x + w / 2} ${y - 10} L${x + w + 3} ${y} H${x + w - 2} Z`} fill={ROOF_DARK} />
      <rect x={x + w / 2 - 2.5} y={y + h - 8} width="5" height="8" fill={DOOR} />
      <rect x={x + 3} y={y + 3} width="4" height="4" fill={WINDOW} />
      <rect x={x + w - 9} y={y + 3} width="4" height="4" fill={WINDOW} />
    </g>
  );
}

function Tower({ x, y, w = 16, h = 46, flag }: { x: number; y: number; w?: number; h?: number; flag?: string }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill={STONE} />
      <rect x={x + w - 5} y={y} width="5" height={h} fill={STONE_DARK} />
      <path d={`M${x - 4} ${y} L${x + w / 2} ${y - 16} L${x + w + 4} ${y} Z`} fill={TOWER_ROOF} />
      <rect x={x + w / 2 - 3} y={y + 9} width="6" height="8" fill={WINDOW} />
      <rect x={x + w / 2 - 3} y={y + 26} width="6" height="8" fill={WINDOW} />
      <rect x={x + w / 2 - 4} y={y + h - 12} width="8" height="12" fill={DOOR} />
      {flag && (
        <>
          <rect x={x + w / 2} y={y - 26} width="2" height="10" fill={DOOR} />
          <path d={`M${x + w / 2 + 2} ${y - 26} h14 l-4 4 4 4 h-14 Z`} fill={flag} />
        </>
      )}
    </g>
  );
}

function Tree({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <rect x={x + 3} y={y + 6} width="4" height="10" fill={DOOR} />
      <rect x={x} y={y} width="10" height="8" fill={GRASS_DARK} />
      <rect x={x + 2} y={y - 4} width="6" height="6" fill={GRASS_LIGHT} />
    </g>
  );
}

/** Latar suasana desa pixel datar: langit, matahari, awan, pegunungan, rumah beratap merah, dan menara. */
export function SceneBackground({ variant = 'hub', accent = '#f2c96b', className, dim = false }: SceneBackgroundProps) {
  const sky = SKY[VARIANT_SKY[variant]];
  const flagColor = /^#[0-9a-fA-F]{6}$/.test(accent) && accent.toLowerCase() !== '#7ff0bd' && accent.toLowerCase() !== '#7ff0bd' ? accent : '#f2c96b';
  const showTower = variant === 'tower' || variant === 'hub' || variant === 'home' || variant === 'village';
  const bigTower = variant === 'tower';
  const walled = variant === 'exam' || variant === 'arena' || variant === 'squad';

  return (
    <div className={`pointer-events-none absolute inset-0 overflow-hidden ${className ?? ''}`} aria-hidden="true">
      <svg viewBox="0 0 160 90" preserveAspectRatio="xMidYMax slice" shapeRendering="crispEdges" className="h-full w-full">
        {/* Langit dan matahari */}
        <rect x="0" y="0" width="160" height="90" fill={sky.sky} />
        <rect x="132" y="9" width="12" height="12" fill={sky.sun} />
        <rect x="135" y="6" width="6" height="18" fill={sky.sun} />
        <rect x="129" y="12" width="18" height="6" fill={sky.sun} />

        {/* Awan balok */}
        <g fill={sky.cloud} opacity="0.85">
          <rect x="14" y="12" width="26" height="4" />
          <rect x="20" y="8" width="14" height="4" />
          <rect x="88" y="18" width="22" height="4" />
          <rect x="94" y="14" width="12" height="4" />
        </g>

        {/* Pegunungan jauh */}
        <path d="M0 60 L18 40 L34 54 L52 32 L72 56 L90 42 L108 58 L128 38 L146 54 L160 44 V90 H0Z" fill={sky.far} />
        <path d="M52 32 L60 44 L50 50 L44 42 Z" fill={sky.near} />
        <path d="M128 38 L136 50 L126 56 L120 48 Z" fill={sky.near} />

        {/* Bukit dan padang rumput */}
        <path d="M0 72 L26 64 L54 70 L86 62 L118 68 L142 63 L160 66 V90 H0Z" fill={GRASS} />
        <rect x="0" y="78" width="160" height="12" fill={GRASS} />
        <rect x="0" y="78" width="160" height="2" fill={GRASS_LIGHT} />
        <rect x="0" y="86" width="160" height="4" fill={GRASS_DARK} />
        <path d="M64 90 L80 78 L96 90 Z" fill={HOUSE_SIDE} opacity="0.8" />

        {/* Bangunan khas tiap suasana */}
        {walled ? (
          <g>
            <rect x="26" y="54" width="108" height="24" fill={STONE} />
            <rect x="26" y="54" width="108" height="4" fill={STONE_DARK} />
            {[30, 54, 78, 102, 122].map((x) => (
              <g key={x}>
                <rect x={x} y="44" width="8" height="34" fill={STONE_DARK} />
                <rect x={x - 2} y="42" width="12" height="4" fill={STONE} />
              </g>
            ))}
            <path d="M56 58 L80 46 L104 58 L104 62 H56 Z" fill={ROOF} />
            <rect x="74" y="62" width="12" height="16" fill={DOOR} />
            <rect x="58" y="58" width="4" height="10" fill={flagColor} />
            <rect x="98" y="58" width="4" height="10" fill={flagColor} />
            <rect x="26" y="76" width="108" height="4" fill={GRASS_DARK} />
          </g>
        ) : (
          <g>
            <House x={20} y={62} />
            <House x={50} y={66} w={18} h={13} />
            {showTower && !bigTower && <Tower x={112} y={42} w={14} h={36} flag={flagColor} />}
            {bigTower && <Tower x={58} y={28} w={26} h={50} flag={flagColor} />}
          </g>
        )}
        {variant === 'arena' && (
          <g fill={flagColor}>
            <rect x="14" y="62" width="6" height="14" />
            <rect x="140" y="62" width="6" height="14" />
          </g>
        )}
        {variant === 'squad' && (
          <g>
            <House x={116} y={64} w={20} h={14} />
            <rect x="10" y="60" width="2" height="22" fill={DOOR} />
            <path d="M12 60 h12 l-3 4 3 4 h-12 Z" fill={flagColor} />
          </g>
        )}

        {/* Pepohonan */}
        <Tree x={4} y={68} />
        <Tree x={148} y={70} />

        {/* Jendela menyala saat senja/malam */}
        {VARIANT_SKY[variant] !== 'day' && (
          <g fill={WINDOW}>
            <rect x="28" y="66" width="4" height="4" />
            <rect x="60" y="69" width="3" height="3" />
          </g>
        )}
      </svg>
      {dim && <div className="absolute inset-0 bg-night/55" />}
    </div>
  );
}
