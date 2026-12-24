import { useId } from 'react';
import type { Appearance } from '../types/game';
import { PixelPortrait } from './PixelPortrait';

export type WorldKind = 'home' | 'life' | 'ceremony' | 'arena' | 'map';

function BlockTree({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path d="M-8 0-5-38H6L8 0Z" fill="#655748" />
      <path d="M-5-38H6l-2-18H-2Z" fill="#7c6950" />
      <path d="m0-122-54 62H54Z" fill="#367d6b" />
      <path d="m0-122 54 62L6 0Z" fill="#296558" />
      <path d="m0-122-54 62L-6 0Z" fill="#69a275" />
      <path d="m0-98 31 39-20 0Z" fill="#7fb786" />
      <path d="m0-80-43 51H42Z" fill="#397b66" />
      <path d="m0-80 43 51-12-1Z" fill="#214c4a" />
    </g>
  );
}

export interface FantasyWorldProps {
  kind?: WorldKind;
  player?: Appearance;
  playerAttribute?: string;
  className?: string;
}

/** Lanskap dunia low-poly orisinal (SVG) dengan lembah, kastil, dan desa. */
export function FantasyWorld({ kind = 'life', player, playerAttribute, className }: FantasyWorldProps) {
  const id = useId().replace(/:/g, '');
  return (
    <div className={`fantasy-world world-${kind} ${className ?? ''}`} aria-hidden="true">
      <svg className="scene-backdrop" viewBox="0 0 1100 650" preserveAspectRatio="xMidYMax slice">
        <defs>
          <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
            <stop stopColor={kind === 'home' ? '#71a9bc' : '#8ac9ca'} />
            <stop offset="1" stopColor="#c4ded5" />
          </linearGradient>
          <linearGradient id={`${id}-land`} x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="#649885" />
            <stop offset="1" stopColor="#234f4c" />
          </linearGradient>
          <linearGradient id={`${id}-water`} x1="0" y1="0" x2="1" y2="1">
            <stop stopColor="#70dddd" />
            <stop offset="1" stopColor="#2e7297" />
          </linearGradient>
          <linearGradient id={`${id}-fade`} x1="0" y1="0" x2="0" y2="1">
            <stop offset=".6" stopColor="#0c1b23" stopOpacity="0" />
            <stop offset="1" stopColor="#0c1b23" stopOpacity=".82" />
          </linearGradient>
        </defs>
        <path d="M0 0h1100v650H0Z" fill={`url(#${id}-sky)`} />
        <path d="M78 147h90l38-22h84l49 20h70v17H78Zm709 89h57l34-24h65l46 28h74v19H787Z" fill="#d8e7d7" opacity=".62" />
        <path d="m0 328 165-150 99 59 102-105 129 141 96-79 76 67 158-119 101 135 74-47v332H0Z" fill="#668d8d" />
        <path d="m165 150 99 59-70 55Zm201-18 129 141-109 27ZM697 113l101 135-100 46Zm-239 112 84-78 76 67-58 61Z" fill="#90aaa3" />
        <path d="M0 342 145 325l120 42 162-21 142 30 212-55 148 61 171-15v283H0Z" fill={`url(#${id}-land)`} />
        <path d="m0 411 201-31 102 26 158-15 158 30 203-42 184 24 94 66-331 90-106 191H0Z" fill="#547e61" />
        <path d="m363 429 96-16 156-33-77 58-68 19-46 38-46-22-145 21Z" fill="#7fa87c" opacity=".76" />
        <path
          d="M666 650c-8-80 171-126 188-178 11-34-48-52-129-54l-145-21 41-16 189 48c110 32 7 125-59 165-42 26 68 56 93 56Z"
          fill={`url(#${id}-water)`}
          opacity=".83"
        />
        <path d="m747 496 41 9-72 36-81 7-56 61-57 27 18-44 86-70Z" fill="#afd6c8" opacity=".66" />
        <path d="m40 482 99-16 44 34-15 25-75 12-64-20Zm720-101 115-44 63 6 14 42-89 22Z" fill="#55776b" />
        <path d="m51 470 79-15 25 17-60 23-56-11Z" fill="#96b697" />
        <path d="m810 344 98-32 61 28-77 20-81-8Z" fill="#92b9a2" />
        <g transform="translate(735 215)">
          <path d="M44 2h59v112H40V9Z" fill="#798e93" />
          <path d="m103 2 31-15v114l-31 13Z" fill="#526d75" />
          <path d="m70-60 77 41-104 24-38-32Z" fill="#5e6995" />
          <path d="m70-60 3 72 74 43Z" fill="#364863" />
          <path d="m70-60-35 41 9 29 26-30Z" fill="#9da5bf" />
          <path d="M53 42h11v19H53Zm29 0h11v19H82Zm-29 38h11v36H53Z" fill="#bfede0" opacity=".7" />
        </g>
        <g transform="translate(195 351)">
          <path d="M0 35 61 14l70 18v83H0Z" fill="#bdc2a1" />
          <path d="m61 14 70 18v83l-29 8V47Z" fill="#8a987d" />
          <path d="m-12 40 73-62 82 58-101 29Z" fill="#82635c" />
          <path d="m61-22 82 58-30 16-52-30Z" fill="#574c50" />
          <path d="M24 75h24v38H24Zm53-21 20 6v24L77 88Z" fill="#354d50" />
          <path d="M-1 115h109l-26 26H43l-56-16Z" fill="#343c47" />
        </g>
        <g transform="translate(940 374) scale(.75)">
          <path d="M0 35 61 14l70 18v83H0Z" fill="#b8b89a" />
          <path d="m61 14 70 18v83l-29 8V47Z" fill="#81906c" />
          <path d="m-12 40 73-62 82 58-101 29Z" fill="#776553" />
          <path d="m61-22 82 58-30 16-52-30Z" fill="#4f4742" />
          <path d="M24 75h24v38H24Zm53-21 20 6v24L77 88Z" fill="#354d50" />
        </g>
        <BlockTree x={35} y={420} scale={1.3} />
        <BlockTree x={145} y={380} scale={0.83} />
        <BlockTree x={1030} y={442} scale={1.8} />
        <BlockTree x={958} y={530} scale={1.1} />
        <BlockTree x={564} y={377} scale={0.6} />
        <BlockTree x={400} y={367} scale={0.55} />
        <BlockTree x={15} y={560} scale={1.3} />
        <g fill="#397454">
          {[[81, 543], [192, 501], [342, 470], [972, 406], [696, 363], [458, 548]].map(([x, y], i) => (
            <path key={i} d={`m${x} ${y}-18 5 3-32 11 6 2 36Z`} />
          ))}
        </g>
        <g fill="#c3e0b9">
          {[[307, 459], [647, 382], [145, 508], [813, 505], [525, 446], [901, 539]].map(([x, y], i) => (
            <path key={i} d={`m${x} ${y}-7 7 9-12 8 14Z`} />
          ))}
        </g>
        <g fill="#edf7ce">
          {[[150, 219], [695, 118], [920, 379], [411, 282], [331, 518], [624, 339], [874, 261], [171, 436]].map(([x, y], i) => (
            <path key={i} className="world-mote" d={`m${x} ${y - 5} 3 5-3 5-3-5Z`} opacity={i % 3 === 0 ? 0.95 : 0.6} />
          ))}
        </g>
        <path d="M0 0h1100v650H0Z" fill={`url(#${id}-fade)`} />
      </svg>
      {player && (
        <div className="scene-player">
          <PixelPortrait appearance={player} attribute={playerAttribute} variant="full" />
        </div>
      )}
    </div>
  );
}
