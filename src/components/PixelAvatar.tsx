import { PixelPortrait } from '../art/PixelPortrait';
import type { Appearance, Gender } from '../types/game';

export interface PixelAvatarProps {
  appearance: Appearance;
  size?: number;
  className?: string;
  /** Warna aksen elemen (dipertahankan untuk kompatibilitas). */
  accent?: string;
  /** Atribut sihir (dipertahankan untuk kompatibilitas). */
  attribute?: string;
  /** Membuat bingkai rambut belakang ala karakter perempuan. */
  gender?: Gender;
}

/** Potret piksel chibi karakter: pembungkus PixelPortrait berukuran tetap. */
export function PixelAvatar({ appearance, size = 96, className, accent = '#74e0c4', attribute, gender }: PixelAvatarProps) {
  return (
    <div className={`overflow-hidden ${className ?? ''}`} style={{ width: size }}>
      <PixelPortrait appearance={appearance} attribute={attribute ?? accent} gender={gender} />
    </div>
  );
}
