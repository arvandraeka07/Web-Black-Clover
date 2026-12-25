import type { Appearance } from '../types/game';

export interface PixelPortraitProps {
  appearance: Appearance;
  /** Dipakai untuk memilih warna jubah agar selaras dengan atribut sihir. */
  attribute?: string;
  variant?: 'portrait' | 'full';
  /** Bila diisi, SVG diumumkan ke pembaca layar sebagai gambar. */
  label?: string;
  className?: string;
}

const hairPalette: Record<string, string> = {
  hitam: '#28313f',
  perak: '#d5d8e2',
  cokelat: '#7e4e35',
  merah: '#923f44',
};
const robePalettes = [
  { base: '#3d6f86', trim: '#e5bd6b', shadow: '#244a60' },
  { base: '#7b5a8e', trim: '#e5bd6b', shadow: '#4a3559' },
  { base: '#54795b', trim: '#d8c47a', shadow: '#325648' },
  { base: '#a4565c', trim: '#e5bd6b', shadow: '#6e3545' },
];
const eyePalette: Record<string, string> = {
  biru: '#2a8bbd',
  hijau: '#3e9e75',
  ungu: '#8c54b0',
  abu: '#879390',
  cokelat: '#633c30',
};

function hueKey(hex: string): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return '';
  const n = parseInt(m[1]!, 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  if (max - min < 28) return max > 200 ? 'perak' : 'hitam';
  if (r > g && r > b) return g > 110 && g > r * 0.55 && b > 70 ? 'cokelat' : 'merah';
  if (b > r && b > g) return 'ungu';
  if (g > r && g > b) return 'hijau';
  if (r > b && g > b) return 'cokelat';
  return 'cokelat';
}

function hairColorOf(hex: string): string {
  return hairPalette[hueKey(hex)] ?? hairPalette.hitam!;
}

function eyeColorOf(hex: string): string {
  return eyePalette[hueKey(hex)] ?? eyePalette.cokelat!;
}

function robeFor(attribute?: string) {
  let sum = 0;
  for (const ch of attribute ?? '') sum = (sum + ch.charCodeAt(0)) % 97;
  return robePalettes[sum % robePalettes.length]!;
}

/** Potret piksel orisinal (SVG) untuk karakter. */
export function PixelPortrait({ appearance, attribute, variant = 'portrait', label, className }: PixelPortraitProps) {
  const hair = hairColorOf(appearance.hairColor);
  const eye = eyeColorOf(appearance.eyeColor);
  const robe = robeFor(attribute);
  const longHair = appearance.hairStyle !== 'short';
  return (
    <svg
      className={`pixel-portrait ${className ?? ''}`}
      viewBox={variant === 'portrait' ? '20 4 120 150' : '48 20 72 94'}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      shapeRendering="crispEdges"
    >
      <g transform={variant === 'portrait' ? 'translate(23 8) scale(2.45)' : 'translate(49 24) scale(1.5)'}>
        <path d="M9 2h4v2h3v2h3v2h4v3h-2v4H9V8H6V6H5V3h4Z" fill="#151b2b" />
        <path d={longHair ? 'M6 4h19v3h4v17H9v-4H6v-2H4V7h2Z' : 'M6 4h19v3h4v7H5V8H4V6h2Z'} fill="#151b2b" />
        <path d="M7 11h19v11h-3v4H10v-4H7Z" fill="#13202a" />
        <path d="M8 10h15v3h3v5h-2v7H9v-2H7v-6h1Z" fill="#edbb91" />
        <path d="M9 11h15v2H9Zm-2 6h3v3H9v4H6v-7Zm17 1h3v5h-3Z" fill="#d89e7c" />
        <path d="M12 24h10v5h-2v5h-7v-5h-1Z" fill="#eeb68a" />
        <path
          d="M9 1h4v2h4v3H7V4H5V3h4Zm-2 4h16v3H7V7h16v1h3v5h-2V9h-2V8H9v3H7V8H6V7h1Zm17 4h3v5h-2v2h-2v-4h1Z"
          fill={hair}
        />
        <path d="M8 5h2v4H8Zm5-1h2v3h-2Zm6 3h3v4h-3ZM5 9h2v4H5Z" fill="#eef4ff" opacity=".3" />
        {longHair && <path d="M6 9h2v17H6v2h5v-4H9v-8H6Zm18-1h3v15h-3v-2h-3V11Z" fill={hair} />}
        <path d="M10 16h4v1h-4Zm10 0h4v1h-4Z" fill="#55363d" />
        <path d="M11 18h3v3h-3Zm9 0h3v3h-3Z" fill="#f4eef0" />
        <path d="M12 18h2v3h-2Zm9 0h2v3h-2Z" fill={eye} />
        <path d="M12 18h1v1h-1Zm9 0h1v1h-1Z" fill="#dff4ec" />
        <path d="M16 20h1v3h1v1h-3v-2h1Z" fill="#d19479" />
        <path d="M14 25h6v1h-6Z" fill="#a25359" />
        <path d="M7 31h6v-2h12v2h5v4h3v-3h4v18H6V35H3V29h4Z" fill="#182635" />
        <path d="M6 33h7v-2h14v2h7v17H6V39h-1V33Z" fill={robe.base} />
        <path
          d="M13 32h2v6h8v-6h2v12H13Zm-6 3h4v5H8v10H4v-7h3Zm22 0h4v15h-3V39h-2v-4h1Z"
          fill={robe.shadow}
        />
        <path d="M14 34h6v5h-4v-2h-2Zm1 16h3v4h-3Zm5 0h3v4h-3Z" fill={robe.trim} />
        <path d="M7 47h10v5H7v3H4V49h3Zm14 0h10v5H20v3h3v-3h-3v-3" fill="#273243" />
        <path d="M7 52h10v2H7Zm14 0h10v2H21Z" fill="#14232f" />
      </g>
    </svg>
  );
}
