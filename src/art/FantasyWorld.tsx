import type { Appearance, Gender } from '../types/game';
import { PixelPortrait } from './PixelPortrait';

export type WorldKind = 'home' | 'life' | 'ceremony' | 'arena' | 'map';

type SkyKey = 'day' | 'dusk' | 'night';

const SKY: Record<SkyKey, { sky: string; sun: string; cloud: string; far: string; near: string }> = {
  day: { sky: '#5aa9e6', sun: '#ffe9a8', cloud: '#ffffff', far: '#2f6b5a', near: '#3f8a70' },
  dusk: { sky: '#f08a5d', sun: '#ffe9a8', cloud: '#ffd9b8', far: '#2f6b5a', near: '#3f8a70' },
  night: { sky: '#2b2f77', sun: '#f5e6a8', cloud: '#4a4f9a', far: '#232858', near: '#323879' },
};

const KIND_SKY: Record<WorldKind, SkyKey> = {
  home: 'day',
  life: 'day',
  ceremony: 'dusk',
  arena: 'night',
  map: 'dusk',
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

function House({ x, y, w = 34, h = 24 }: { x: number; y: number; w?: number; h?: number }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill={HOUSE} />
      <rect x={x + w - 8} y={y} width="8" height={h} fill={HOUSE_SIDE} />
      <path d={`M${x - 5} ${y} L${x + w / 2} ${y - 16} L${x + w + 5} ${y} Z`} fill={ROOF} />
      <path d={`M${x + w / 2} ${y - 16} L${x + w + 5} ${y} H${x + w - 4} Z`} fill={ROOF_DARK} />
      <rect x={x + w / 2 - 4} y={y + h - 13} width="8" height="13" fill={DOOR} />
      <rect x={x + 5} y={y + 5} width="6" height="6" fill={WINDOW} />
      <rect x={x + w - 14} y={y + 5} width="6" height="6" fill={WINDOW} />
    </g>
  );
}

function Tower({ x, y, w = 24, h = 68, flag }: { x: number; y: number; w?: number; h?: number; flag?: string }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill={STONE} />
      <rect x={x + w - 8} y={y} width="8" height={h} fill={STONE_DARK} />
      <path d={`M${x - 6} ${y} L${x + w / 2} ${y - 24} L${x + w + 6} ${y} Z`} fill={TOWER_ROOF} />
      <path d={`M${x + w / 2} ${y - 24} L${x + w + 6} ${y} H${x + w - 8} Z`} fill="#4a3275" />
      <rect x={x + w / 2 - 4} y={y + 12} width="8" height="11" fill={WINDOW} />
      <rect x={x + w / 2 - 4} y={y + 38} width="8" height="11" fill={WINDOW} />
      <rect x={x + w / 2 - 6} y={y + h - 18} width="12" height="18" fill={DOOR} />
      {flag && (
        <>
          <rect x={x + w / 2} y={y - 38} width="3" height="14" fill={DOOR} />
          <path d={`M${x + w / 2 + 3} ${y - 38} h20 l-6 6 6 6 h-20 Z`} fill={flag} />
        </>
      )}
    </g>
  );
}

function Tree({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <rect x={x + 4} y={y + 9} width="6" height="15" fill={DOOR} />
      <rect x={x} y={y} width="14" height="12" fill={GRASS_DARK} />
      <rect x={x + 3} y={y - 6} width="8" height="8" fill={GRASS_LIGHT} />
    </g>
  );
}

export interface FantasyWorldProps {
  kind?: WorldKind;
  player?: Appearance;
  playerAttribute?: string;
  /** Jenis kelamin karakter pemain untuk bingkai rambut chibi. */
  gender?: Gender;
  className?: string;
}

/** Lanskap desa pixel datar orisinal: pegunungan, rumah beratap merah, menara, dan chibi pemain. */
export function FantasyWorld({ kind = 'life', player, playerAttribute, gender, className }: FantasyWorldProps) {
  const sky = SKY[KIND_SKY[kind]];
  const showTower = kind === 'ceremony' || kind === 'map' || kind === 'home';
  const arena = kind === 'arena';

  return (
    <div className={`fantasy-world world-${kind} ${className ?? ''}`} aria-hidden="true">
      <svg className="scene-backdrop" viewBox="0 0 320 180" preserveAspectRatio="xMidYMax slice" shapeRendering="crispEdges">
        <rect x="0" y="0" width="320" height="180" fill={sky.sky} />

        {/* Bintang saat malam */}
        {KIND_SKY[kind] === 'night' && (
          <g fill="#f5e6a8">
            {[
              [26, 18], [62, 34], [102, 12], [150, 26], [196, 14], [238, 30], [282, 18], [306, 40],
            ].map(([x, y], i) => (
              <rect key={i} x={x} y={y} width="2" height="2" opacity={i % 2 === 0 ? 0.9 : 0.55} />
            ))}
          </g>
        )}

        {/* Matahari dan awan */}
        <g fill={sky.sun}>
          <rect x="264" y="22" width="22" height="22" />
          <rect x="270" y="16" width="10" height="34" />
          <rect x="258" y="28" width="34" height="10" />
        </g>
        <g fill={sky.cloud} opacity="0.85">
          <rect x="28" y="28" width="50" height="8" />
          <rect x="40" y="20" width="26" height="8" />
          <rect x="184" y="42" width="44" height="8" />
          <rect x="196" y="34" width="22" height="8" />
        </g>

        {/* Pegunungan */}
        <path d="M0 124 L40 78 L74 108 L112 64 L152 112 L190 84 L232 116 L270 74 L304 108 L320 92 V180 H0Z" fill={sky.far} />
        <path d="M112 64 L128 88 L108 100 L96 84 Z" fill={sky.near} />
        <path d="M270 74 L288 100 L268 112 L256 94 Z" fill={sky.near} />

        {/* Perbukitan dan padang rumput */}
        <path d="M0 144 L52 128 L108 140 L172 124 L236 136 L284 126 L320 132 V180 H0Z" fill={GRASS} />
        <rect x="0" y="156" width="320" height="24" fill={GRASS} />
        <rect x="0" y="156" width="320" height="4" fill={GRASS_LIGHT} />
        <rect x="0" y="172" width="320" height="8" fill={GRASS_DARK} />
        <path d="M128 180 L160 156 L192 180 Z" fill={HOUSE_SIDE} opacity="0.8" />

        {arena ? (
          <g>
            <rect x="52" y="108" width="216" height="48" fill={STONE} />
            <rect x="52" y="108" width="216" height="8" fill={STONE_DARK} />
            {[60, 108, 156, 204, 252].map((x) => (
              <g key={x}>
                <rect x={x} y="88" width="14" height="68" fill={STONE_DARK} />
                <rect x={x - 3} y="84" width="20" height="6" fill={STONE} />
              </g>
            ))}
            <path d="M112 116 L160 92 L208 116 L208 124 H112 Z" fill={ROOF} />
            <rect x="148" y="124" width="24" height="32" fill={DOOR} />
            <rect x="116" y="116" width="8" height="20" fill="#f2c96b" />
            <rect x="196" y="116" width="8" height="20" fill="#f2c96b" />
            <rect x="52" y="152" width="216" height="8" fill={GRASS_DARK} />
          </g>
        ) : (
          <g>
            <House x={40} y={124} />
            <House x={100} y={132} w={28} h={20} />
            <House x={224} y={128} w={32} h={22} />
            {showTower && <Tower x={168} y={66} flag="#f2c96b" />}
          </g>
        )}

        <Tree x={8} y={136} />
        <Tree x={292} y={140} />
      </svg>
      {player && (
        <div className="scene-player bob">
          <PixelPortrait appearance={player} attribute={playerAttribute} gender={gender} variant="full" />
        </div>
      )}
    </div>
  );
}
