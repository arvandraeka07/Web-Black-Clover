import { useState, type CSSProperties, type ReactNode } from 'react';
import { pixelAssetUrl, uiIconKey } from '../art/assets';
import { PIXEL_ICONS } from './pixelIcons';

export type IconName =
  | 'clover'
  | 'parchment'
  | 'save'
  | 'settings'
  | 'menu'
  | 'compass'
  | 'close'
  | 'chevronLeft'
  | 'chevronRight'
  | 'chevronDown'
  | 'arrowLeft'
  | 'arrowRight'
  | 'sparkles'
  | 'flame'
  | 'droplet'
  | 'wind'
  | 'heart'
  | 'shield'
  | 'swords'
  | 'star'
  | 'lock'
  | 'unlock'
  | 'download'
  | 'upload'
  | 'trash'
  | 'check'
  | 'info'
  | 'clock'
  | 'play'
  | 'user'
  | 'volume'
  | 'volumeOff'
  | 'eye'
  | 'refresh'
  | 'plus'
  | 'target'
  | 'bolt'
  | 'home'
  | 'alert'
  | 'copy'
  | 'file'
  | 'flag'
  | 'bookOpen'
  | 'shieldOff'
  | 'footprints'
  | 'coin'
  | 'mountain'
  | 'leaf'
  | 'snowflake'
  | 'hourglass'
  | 'cloud'
  | 'anvil'
  | 'mirror'
  | 'skull'
  | 'palette'
  | 'moon'
  | 'scales'
  | 'sun'
  | 'orbit'
  | 'link'
  | 'sword'
  | 'food'
  | 'smile'
  | 'crown'
  | 'gift';

const PATHS: Record<IconName, ReactNode> = {
  clover: (
    <>
      <path d="M12 12c-1.9-4.2-8.2-4.5-8.2-0.3 0 3 2.8 4.3 5.1 4.3-2.3 0-5.1 1.3-5.1 4.3 0 4.2 6.3 3.9 8.2-0.3 1.9 4.2 8.2 4.5 8.2 0.3 0-3-2.8-4.3-5.1-4.3 2.3 0 5.1-1.3 5.1-4.3 0-4.2-6.3-3.9-8.2 0.3Z" />
      <path d="M12 12v9" />
    </>
  ),
  parchment: (
    <>
      <path d="M7 3h9l4 4v14H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" />
      <path d="M16 3v4h4" />
      <path d="M9 12h7M9 16h5" />
    </>
  ),
  save: (
    <>
      <path d="M5 4h11l3 3v13a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4Z" />
      <path d="M8 4v5h7V4" />
      <path d="M8 21v-7h8v7" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.6 1.6 0 0 0 0.3 1.8l0.1 0.1-2.8 2.8-0.1-0.1a1.6 1.6 0 0 0-1.8-0.3 1.6 1.6 0 0 0-1 1.5V21h-4v-0.2a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8 0.3l-0.1 0.1-2.8-2.8 0.1-0.1a1.6 1.6 0 0 0 0.3-1.8 1.6 1.6 0 0 0-1.5-1H3v-4h0.2a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-0.3-1.8l-0.1-0.1 2.8-2.8 0.1 0.1a1.6 1.6 0 0 0 1.8 0.3h0.1a1.6 1.6 0 0 0 0.9-1.5V3h4v0.2a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-0.3l0.1-0.1 2.8 2.8-0.1 0.1a1.6 1.6 0 0 0-0.3 1.8v0.1a1.6 1.6 0 0 0 1.5 0.9H21v4h-0.2a1.6 1.6 0 0 0-1.4 1Z" />
    </>
  ),
  menu: (
    <>
      <path d="M4 7h16M4 12h16M4 17h16" />
    </>
  ),
  compass: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m15.5 8.5-2 5-5 2 2-5 5-2Z" />
    </>
  ),
  close: (
    <>
      <path d="M6 6l12 12M18 6 6 18" />
    </>
  ),
  chevronLeft: <path d="m15 5-7 7 7 7" />,
  chevronRight: <path d="m9 5 7 7-7 7" />,
  chevronDown: <path d="m5 9 7 7 7-7" />,
  arrowLeft: (
    <>
      <path d="M19 12H5" />
      <path d="m11 6-6 6 6 6" />
    </>
  ),
  arrowRight: (
    <>
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </>
  ),
  sparkles: (
    <>
      <path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" />
      <path d="m19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z" />
    </>
  ),
  flame: (
    <>
      <path d="M12 3c1 3.5 5 5 5 9.5A5 5 0 0 1 7 12.5C7 10 8.5 8.5 9 6c1.2 1.4 1.7 2.6 1.7 4 1.3-2 1.5-4.5 1.3-7Z" />
    </>
  ),
  droplet: (
    <>
      <path d="M12 3c3 4 6 7 6 11a6 6 0 0 1-12 0c0-4 3-7 6-11Z" />
      <path d="M9.5 14a2.5 2.5 0 0 0 2.5 2.5" />
    </>
  ),
  wind: (
    <>
      <path d="M3 8h10a3 3 0 1 0-3-3" />
      <path d="M3 12h16a2.5 2.5 0 1 1-2.5 2.5" />
      <path d="M3 16h7a2 2 0 1 1-2 2" />
    </>
  ),
  heart: (
    <>
      <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3 5 6v5c0 4.6 3 8.2 7 10 4-1.8 7-5.4 7-10V6l-7-3Z" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
  shieldOff: (
    <>
      <path d="M12 3 5 6v5c0 4.6 3 8.2 7 10 4-1.8 7-5.4 7-10V6l-7-3Z" />
      <path d="m8 8 8 8" />
    </>
  ),
  swords: (
    <>
      <path d="m4 4 4.5 1L17 13.5 15.5 19 21 13.5 11 4.5 4 4Z" />
      <path d="m20 4-4.5 1L7 13.5 5.5 19 3 13.5 12 4.5 20 4Z" />
      <path d="m5 19-2-2M19 19l2-2" />
    </>
  ),
  star: (
    <>
      <path d="m12 3 2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 16.9 6.6 19.8l1.1-6.1L3.2 9.4l6.1-.8L12 3Z" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </>
  ),
  unlock: (
    <>
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 7.5-2" />
    </>
  ),
  download: (
    <>
      <path d="M12 4v11" />
      <path d="m7.5 10.5 4.5 4.5 4.5-4.5" />
      <path d="M5 19h14" />
    </>
  ),
  upload: (
    <>
      <path d="M12 16V5" />
      <path d="m7.5 9.5 4.5-4.5 4.5 4.5" />
      <path d="M5 19h14" />
    </>
  ),
  trash: (
    <>
      <path d="M4 7h16" />
      <path d="M9 7V4h6v3" />
      <path d="m6 7 1 13h10l1-13" />
      <path d="M10 11v5M14 11v5" />
    </>
  ),
  check: <path d="m5 12.5 4.5 4.5L19 6.5" />,
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v6" />
      <path d="M12 7.5h.01" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3.5 2" />
    </>
  ),
  play: <path d="M7 4.5v15l12-7.5-12-7.5Z" />,
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4.5 20c1-3.6 3.8-5.5 7.5-5.5s6.5 1.9 7.5 5.5" />
    </>
  ),
  volume: (
    <>
      <path d="M4 9v6h4l5 4V5L8 9H4Z" />
      <path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11" />
    </>
  ),
  volumeOff: (
    <>
      <path d="M4 9v6h4l5 4V5L8 9H4Z" />
      <path d="m16 9 5 6M21 9l-5 6" />
    </>
  ),
  eye: (
    <>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  refresh: (
    <>
      <path d="M20 11a8 8 0 0 0-14.5-4.5L4 8" />
      <path d="M4 4v4h4" />
      <path d="M4 13a8 8 0 0 0 14.5 4.5L20 16" />
      <path d="M20 20v-4h-4" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  target: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="1.2" />
    </>
  ),
  bolt: <path d="M13 2 5 13h6l-1 9 9-12h-6l0-8Z" />,
  home: (
    <>
      <path d="m3 11 9-8 9 8" />
      <path d="M5 10v10h14V10" />
      <path d="M10 20v-6h4v6" />
    </>
  ),
  alert: (
    <>
      <path d="M12 4 3 20h18L12 4Z" />
      <path d="M12 10v4M12 17h.01" />
    </>
  ),
  copy: (
    <>
      <rect x="8" y="8" width="12" height="12" rx="2" />
      <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
    </>
  ),
  file: (
    <>
      <path d="M7 3h7l4 4v14H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" />
      <path d="M14 3v4h4" />
    </>
  ),
  flag: (
    <>
      <path d="M5 21V4" />
      <path d="M5 5h11l-2 4 2 4H5" />
    </>
  ),
  bookOpen: (
    <>
      <path d="M12 6.5C10 5 7.5 4.5 4 4.5v14c3.5 0 6 .5 8 2 2-1.5 4.5-2 8-2v-14c-3.5 0-6 .5-8 2Z" />
      <path d="M12 6.5v14" />
    </>
  ),
  footprints: (
    <>
      <path d="M8 4c1.8 0 2.5 1.5 2.5 3.5 0 1.5-.5 2.5-.5 4 0 1.2-.7 2-2 2s-2-.8-2-2c0-1.5-.5-2.5-.5-4C5.5 5.5 6.2 4 8 4Z" />
      <path d="M6 16.5h4" />
      <path d="M16 9c1.8 0 2.5 1.5 2.5 3.5 0 1.5-.5 2.5-.5 4 0 1.2-.7 2-2 2s-2-.8-2-2c0-1.5-.5-2.5-.5-4C13.5 10.5 14.2 9 16 9Z" />
      <path d="M14 21.5h4" />
    </>
  ),
  coin: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5v9" />
      <path d="M9.4 9.6c0-.9 1.1-1.5 2.6-1.5s2.6.6 2.6 1.5-1.1 1.4-2.6 1.7-2.6.8-2.6 1.7 1.1 1.5 2.6 1.5 2.6-.6 2.6-1.5" />
    </>
  ),
  mountain: (
    <>
      <path d="m3 20 6-11 4 6 3-4 5 9H3Z" />
      <path d="m7.6 10.4 1.6 2.4 1.5-2.4" />
    </>
  ),
  leaf: (
    <>
      <path d="M5 19c0-8 5-13 14-14 1 9-4 14-12 14H5Z" />
      <path d="M5 19c3-5 6-8 10-11" />
    </>
  ),
  snowflake: (
    <>
      <path d="M12 2v20M4 6.5l16 11M20 6.5 4 17.5" />
      <path d="M12 6l-2.5-2M12 6l2.5-2M12 18l-2.5 2M12 18l2.5 2M6.5 9.2l-3-.4M6.5 9.2l-.6-3M17.5 14.8l3 .4M17.5 14.8l.6 3M17.5 9.2l3-.4M17.5 9.2l.6-3M6.5 14.8l-3 .4M6.5 14.8l-.6 3" />
    </>
  ),
  hourglass: (
    <>
      <path d="M6 3h12M6 21h12M7 3c0 5 5 6 5 9 0-3 5-4 5-9M7 21c0-5 5-6 5-9 0 3 5 4 5 9" />
    </>
  ),
  cloud: (
    <>
      <path d="M7 18h10a4 4 0 0 0 .6-7.95A6 6 0 0 0 6 9.3 4.4 4.4 0 0 0 7 18Z" />
    </>
  ),
  anvil: (
    <>
      <path d="M4 7h10c2 0 3 1 3 2h3v3h-4l-2 3h-3v3H7v-3H5l-3-4h2V7Z" />
    </>
  ),
  mirror: (
    <>
      <ellipse cx="12" cy="10" rx="6.5" ry="8" />
      <path d="M12 18v3M9 21h6M9.5 8c.5-2 2-3 3.5-3.5" />
    </>
  ),
  skull: (
    <>
      <path d="M12 3a8 8 0 0 0-5 14.2V20l2 1h6l2-1v-2.8A8 8 0 0 0 12 3Z" />
      <circle cx="9" cy="11" r="1.6" />
      <circle cx="15" cy="11" r="1.6" />
      <path d="M10.5 17.5v2M13.5 17.5v2" />
    </>
  ),
  palette: (
    <>
      <path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-.8 2-1.7 0-1.2-1-1.8-1-2.8 0-.9.7-1.5 1.7-1.5H17a4 4 0 0 0 4-4c0-4.4-4-8-9-8Z" />
      <circle cx="7.5" cy="10.5" r="1.2" />
      <circle cx="11" cy="7.2" r="1.2" />
      <circle cx="15" cy="8" r="1.2" />
    </>
  ),
  moon: <path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5Z" />,
  scales: (
    <>
      <path d="M12 4v16M7 20h10M5 7h14" />
      <path d="M5 7 2 13a3 3 0 0 0 6 0L5 7ZM19 7l-3 6a3 3 0 0 0 6 0l-3-6Z" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6" />
    </>
  ),
  orbit: (
    <>
      <circle cx="12" cy="12" r="3" />
      <ellipse cx="12" cy="12" rx="9.5" ry="4.2" transform="rotate(-25 12 12)" />
      <circle cx="19.5" cy="7.5" r="1.3" />
    </>
  ),
  link: (
    <>
      <path d="M9.5 14.5l5-5" />
      <path d="M7 11 5 13a3.5 3.5 0 0 0 5 5l2-2M17 13l2-2a3.5 3.5 0 0 0-5-5l-2 2" />
    </>
  ),
  sword: <path d="M12 3v15M8 18h8M9 6h6" />,
  food: <path d="M4 11h16a8 8 0 0 1-16 0ZM8 7c0-2 2-2 2-4M13 7c0-2 2-2 2-4" />,
  smile: <path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm-3 6h.01M15 9h.01M8.5 14a4.5 4.5 0 0 0 7 0" />,
  crown: <path d="M3 18h18l-1.5-10-4.5 4-3-6-3 6-4.5-4L3 18Z" />,
  gift: <path d="M4 10h16v10H4zM3 7h18v3H3zM12 7v13M8 7c-2 0-3-1-3-2s1-2 2.5-2C9 3 12 7 12 7s3-4 4.5-4C18 3 19 4 19 5s-1 2-3 2" />,
};

export interface IconProps {
  name: IconName;
  size?: number;
  className?: string;
  strokeWidth?: number;
  filled?: boolean;
  /** Gaya sebaris, mis. `color` dinamis dari data lokasi. */
  style?: CSSProperties;
}

/**
 * Ikon yang memakai aset PNG pixel-art 24x24 (warna tetap). Ikon di bawah 12 px,
 * atau bila gambar gagal dimuat, jatuh ke ikon vektor pixelarticons lama.
 */
const PIXEL_PNG_ICONS: Partial<Record<IconName, string>> = {
  info: 'info',
  sparkles: 'sparkles',
  bolt: 'bolt',
  coin: 'coin',
  star: 'star',
  crown: 'crown',
  flag: 'flag',
  target: 'target',
  user: 'user',
  heart: 'heart',
  bookOpen: 'book-open',
  parchment: 'parchment',
  hourglass: 'hourglass',
  compass: 'compass',
  menu: 'menu',
  settings: 'settings',
  save: 'save',
  gift: 'gift',
  smile: 'smile',
  footprints: 'footprints',
  home: 'home',
  check: 'check',
  alert: 'alert',
  clock: 'time',
  lock: 'lock',
};

export function Icon({ name, size = 18, className, strokeWidth = 2, filled = false, style }: IconProps) {
  const [pngFailed, setPngFailed] = useState(false);
  const pngName = size >= 12 ? PIXEL_PNG_ICONS[name] : undefined;
  const pngKey = pngName ? uiIconKey(pngName) : null;
  if (pngKey && !pngFailed) {
    return (
      <img
        src={pixelAssetUrl(pngKey)}
        width={size}
        height={size}
        alt=""
        aria-hidden="true"
        draggable={false}
        className={`pixel-icon-img ${className ?? ''}`}
        style={{ width: size, height: size, ...style }}
        onError={() => setPngFailed(true)}
      />
    );
  }
  const Pixel = PIXEL_ICONS[name];
  if (Pixel) {
    return <Pixel width={size} height={size} className={className} style={style} aria-hidden="true" focusable="false" />;
  }
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
      style={style}
    >
      {PATHS[name]}
    </svg>
  );
}

/** Ikon untuk setiap atribut grimoire. */
const ATTRIBUTE_ICONS: Record<string, IconName> = {
  fire: 'flame',
  water: 'droplet',
  wind: 'wind',
  earth: 'mountain',
  plant: 'leaf',
  ice: 'snowflake',
  sand: 'hourglass',
  ash: 'cloud',
  cotton: 'cloud',
  bronze: 'anvil',
  lightning: 'bolt',
  steel: 'shield',
  spatial: 'compass',
  mirror: 'mirror',
  poison: 'skull',
  healing: 'heart',
  illusion: 'eye',
  thread: 'link',
  reconstruction: 'refresh',
  rose: 'leaf',
  paint: 'palette',
  dream: 'moon',
  shadow: 'moon',
  blood: 'droplet',
  sealing: 'lock',
  scale: 'scales',
  clairvoyance: 'eye',
  'world-tree': 'clover',
  dark: 'moon',
  light: 'sun',
  curse: 'skull',
  star: 'star',
  time: 'clock',
  gravity: 'orbit',
  body: 'user',
  'anti-magic': 'shieldOff',
  // Atribut kanon anime/manga
  air: 'wind',
  bubble: 'droplet',
  copper: 'anvil',
  food: 'heart',
  hair: 'user',
  iron: 'anvil',
  mud: 'cloud',
  rock: 'mountain',
  sandstone: 'mountain',
  smoke: 'cloud',
  snow: 'snowflake',
  stone: 'mountain',
  vine: 'leaf',
  wing: 'wind',
  key: 'unlock',
  dice: 'star',
  nail: 'target',
  skin: 'shield',
  tongue: 'droplet',
  spike: 'target',
  barrier: 'shield',
  chain: 'link',
  compass: 'compass',
  gel: 'droplet',
  glass: 'mirror',
  'ice-wedge': 'snowflake',
  mist: 'cloud',
  permeation: 'eye',
  slash: 'swords',
  sound: 'wind',
  song: 'volume',
  vortex: 'wind',
  tree: 'leaf',
  sword: 'swords',
  bone: 'target',
  mucus: 'droplet',
  mineral: 'anvil',
  eye: 'eye',
  butoh: 'footprints',
  beast: 'target',
  briar: 'leaf',
  'cherry-blossom': 'leaf',
  crystal: 'snowflake',
  'curse-warding': 'shield',
  eyeball: 'eye',
  fungus: 'leaf',
  game: 'star',
  imitation: 'copy',
  memory: 'bookOpen',
  modification: 'refresh',
  'poison-plant': 'leaf',
  'red-ochre': 'anvil',
  shakudo: 'anvil',
  switching: 'refresh',
  transmutation: 'refresh',
  kotodama: 'bookOpen',
  'black-oil': 'droplet',
  mercury: 'droplet',
  legion: 'user',
  soul: 'sparkles',
};

/** Ikon elemen untuk atribut sihir. */
export function attributeIcon(attribute: string): IconName {
  return ATTRIBUTE_ICONS[attribute] ?? 'sparkles';
}

/** Gradien latar CSS dari warna atribut (dipakai di kartu & banner). */
export function attributeGradientStyle(color: string): { backgroundImage: string } {
  return { backgroundImage: `linear-gradient(135deg, ${color} 0%, #102622 55%, #081210 100%)` };
}
