import { useId } from 'react';
import type { Appearance } from '../types/game';

export interface PixelAvatarProps {
  appearance: Appearance;
  size?: number;
  className?: string;
  /** Warna aksen (mis. warna atribut) untuk aura di belakang karakter. */
  accent?: string;
}

function darken(hex: string, amount = 0.35): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return '#1a1029';
  const num = parseInt(m[1]!, 16);
  const r = Math.max(0, Math.round(((num >> 16) & 255) * (1 - amount)));
  const g = Math.max(0, Math.round(((num >> 8) & 255) * (1 - amount)));
  const b = Math.max(0, Math.round((num & 255) * (1 - amount)));
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

/** Potret karakter orisinal berbasis SVG dari warna rambut, kulit, mata, dan gaya rambut. */
export function PixelAvatar({ appearance, size = 96, className, accent = '#ff2e88' }: PixelAvatarProps) {
  const rawId = useId();
  const id = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const bg = `av-bg-${id}`;
  const clip = `av-clip-${id}`;
  const hair = appearance.hairColor;
  const hairDark = darken(hair, 0.32);
  const hairLight = darken(hair, -0.18);
  const skin = appearance.skinColor;
  const skinShade = darken(skin, 0.16);

  return (
    <svg
      viewBox="0 0 120 120"
      width={size}
      height={size}
      className={className}
      role="img"
      aria-label="Potret karakter"
    >
      <defs>
        <radialGradient id={bg} cx="50%" cy="34%" r="75%">
          <stop offset="0%" stopColor={accent} stopOpacity="0.45" />
          <stop offset="55%" stopColor="#2b1846" />
          <stop offset="100%" stopColor="#0d0916" />
        </radialGradient>
        <clipPath id={clip}>
          <rect x="2" y="2" width="116" height="116" rx="24" />
        </clipPath>
      </defs>

      <rect x="2" y="2" width="116" height="116" rx="24" fill={`url(#${bg})`} stroke="#4a2b74" strokeWidth="2" />

      <g clipPath={`url(#${clip})`}>
        {/* Cahaya belakang */}
        <circle cx="60" cy="52" r="34" fill={accent} opacity="0.14" />
        <circle cx="60" cy="56" r="26" fill="none" stroke="#e8c36a" strokeOpacity="0.25" strokeWidth="1.5" strokeDasharray="3 5" />

        {/* Bahu & jubah */}
        <path d="M14 122 C18 98 36 88 60 88 C84 88 102 98 106 122 Z" fill="#241536" stroke="#4a2b74" strokeWidth="2" />
        <path d="M44 92 L60 108 L76 92 L70 88 H50 Z" fill="#f1e3c2" opacity="0.9" />
        <path d="M60 108 L54 98 L60 102 L66 98 Z" fill={accent} />

        {/* Leher */}
        <rect x="52" y="76" width="16" height="16" rx="5" fill={skinShade} />

        {/* Telinga */}
        <ellipse cx="35" cy="60" rx="4" ry="6" fill={skin} />
        <ellipse cx="85" cy="60" rx="4" ry="6" fill={skin} />

        {/* Wajah */}
        <ellipse cx="60" cy="56" rx="25" ry="28" fill={skin} />
        <ellipse cx="60" cy="56" rx="25" ry="28" fill="none" stroke={skinShade} strokeWidth="1" opacity="0.6" />

        {/* Rona pipi */}
        <ellipse cx="44" cy="64" rx="5" ry="2.6" fill="#ff6fb0" opacity="0.22" />
        <ellipse cx="76" cy="64" rx="5" ry="2.6" fill="#ff6fb0" opacity="0.22" />

        {/* Mata */}
        <g>
          <ellipse cx="50" cy="58" rx="5.4" ry="6.2" fill="#fff" />
          <ellipse cx="70" cy="58" rx="5.4" ry="6.2" fill="#fff" />
          <circle cx="50.6" cy="58.4" r="3.4" fill={appearance.eyeColor} />
          <circle cx="69.4" cy="58.4" r="3.4" fill={appearance.eyeColor} />
          <circle cx="50.8" cy="58.8" r="1.5" fill="#120b1c" />
          <circle cx="69.2" cy="58.8" r="1.5" fill="#120b1c" />
          <circle cx="52" cy="56.8" r="1.1" fill="#fff" />
          <circle cx="70.4" cy="56.8" r="1.1" fill="#fff" />
          <path d="M44.5 57 C47 53.6 53 53.4 55.6 56.6" fill="none" stroke="#1a1029" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M75.5 57 C73 53.6 67 53.4 64.4 56.6" fill="none" stroke="#1a1029" strokeWidth="1.6" strokeLinecap="round" />
        </g>

        {/* Alis */}
        <path d="M44 49.5 C47.5 47.6 52 47.8 55 49.4" fill="none" stroke={hairDark} strokeWidth="2.2" strokeLinecap="round" />
        <path d="M76 49.5 C72.5 47.6 68 47.8 65 49.4" fill="none" stroke={hairDark} strokeWidth="2.2" strokeLinecap="round" />

        {/* Mulut */}
        <path d="M54 69.5 C57 72 63 72 66 69.5" fill="none" stroke="#7a3b3b" strokeWidth="1.8" strokeLinecap="round" />

        {/* Rambut */}
        {appearance.hairStyle === 'short' && (
          <g>
            <path
              d="M34 56 C31 32 44 22 60 22 C77 22 90 33 86 56 C83 45 76 39 66 39 C56 34 45 39 41 48 C39 51 36 53 34 56 Z"
              fill={hair}
              stroke={hairDark}
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <path d="M46 30 C52 26 62 25 70 28" fill="none" stroke={hairLight} strokeWidth="2.4" strokeLinecap="round" opacity="0.7" />
          </g>
        )}
        {appearance.hairStyle === 'long' && (
          <g>
            <path
              d="M32 58 C28 34 43 21 60 21 C78 21 92 34 88 58 L90 92 C84 98 78 98 74 94 L72 66 C70 52 64 46 58 42 C50 38 43 44 42 54 L40 96 C36 99 31 97 28 92 Z"
              fill={hair}
              stroke={hairDark}
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <path
              d="M38 58 C36 36 48 27 60 27 C73 27 85 37 83 58 C79 46 72 41 64 41 C55 37 46 42 42 52 Z"
              fill={hair}
            />
            <path d="M46 30 C52 26 63 25 71 28" fill="none" stroke={hairLight} strokeWidth="2.4" strokeLinecap="round" opacity="0.7" />
            <path d="M33 70 C32 80 32 86 33 92" fill="none" stroke={hairLight} strokeWidth="1.8" strokeLinecap="round" opacity="0.5" />
            <path d="M87 70 C88 80 88 86 87 92" fill="none" stroke={hairLight} strokeWidth="1.8" strokeLinecap="round" opacity="0.5" />
          </g>
        )}
        {appearance.hairStyle === 'spiky' && (
          <g>
            <path
              d="M33 54 L27 36 L39 39 L37 20 L49 33 L55 15 L63 32 L73 18 L75 36 L88 28 L86 52 C82 42 74 38 66 39 C56 34 45 38 40 47 Z"
              fill={hair}
              stroke={hairDark}
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <path d="M50 24 L54 32 M66 23 L65 33 M78 32 L74 38" fill="none" stroke={hairLight} strokeWidth="2" strokeLinecap="round" opacity="0.7" />
          </g>
        )}
      </g>
    </svg>
  );
}
