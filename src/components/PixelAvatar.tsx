import { PixelPortrait } from '../art/PixelPortrait';
import type { Appearance } from '../types/game';

export interface PixelAvatarProps {
  appearance: Appearance;
  size?: number;
  className?: string;
  /** Warna aksen elemen (dipakai sebagai hash warna jubah bila atribut tidak diberikan). */
  accent?: string;
  /** Atribut sihir untuk memilih warna jubah potret piksel. */
  attribute?: string;
}

/** Potret piksel karakter: pembungkus PixelPortrait berukuran tetap agar selaras dengan seluruh seni piksel. */
export function PixelAvatar({ appearance, size = 96, className, accent = '#74e0c4', attribute }: PixelAvatarProps) {
  return (
    <div className={`overflow-hidden ${className ?? ''}`} style={{ width: size }}>
      <PixelPortrait appearance={appearance} attribute={attribute ?? accent} />
    </div>
  );
}
