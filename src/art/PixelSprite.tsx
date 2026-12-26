import { useEffect, useState, type CSSProperties } from 'react';
import { pixelAssetUrl, type SpriteAsset } from './assets';

export interface PixelSpriteProps {
  sprite: SpriteAsset | null;
  /** Skala bulat (2x, 3x, 4x). */
  scale?: number;
  /** Balik horizontal (untuk sprite musuh yang menghadap kiri). */
  flip?: boolean;
  /** true = animasi berulang (idle/monster); false = sekali lalu berhenti di frame terakhir (attack/cast/hurt). */
  loop?: boolean;
  /** Perubahan nilai ini memutar ulang animasi dari frame 0. */
  playKey?: string | number;
  label?: string;
  className?: string;
  style?: CSSProperties;
}

/**
 * Sprite sheet horizontal (frame berderet ke kanan) dengan `image-rendering: pixelated`.
 * Frame dimajukan oleh timer kecil; tanpa animasi (frames 1) hanya menampilkan frame pertama.
 * Bila `sprite` null tidak merender apa pun (pemanggil memakai tampilan lama sebagai fallback).
 */
export function PixelSprite({
  sprite,
  scale = 3,
  flip = false,
  loop = true,
  playKey,
  label,
  className,
  style,
}: PixelSpriteProps) {
  const key = sprite?.key ?? '';
  const frameCount = Math.max(1, sprite?.meta.frames ?? 1);
  const fps = Math.max(1, sprite?.meta.fps ?? 6);
  const [frame, setFrame] = useState(0);

  // Mulai ulang dari frame 0 setiap sprite/animasi berganti.
  useEffect(() => {
    setFrame(0);
  }, [key, playKey]);

  useEffect(() => {
    if (!sprite || frameCount <= 1) return;
    const interval = Math.max(40, Math.round(1000 / fps));
    const timer = window.setInterval(() => {
      setFrame((f) => (loop ? (f + 1) % frameCount : Math.min(frameCount - 1, f + 1)));
    }, interval);
    return () => window.clearInterval(timer);
  }, [sprite, frameCount, fps, loop, key, playKey]);

  if (!sprite) return null;
  const { meta } = sprite;
  const fw = meta.frameWidth ?? meta.w;
  const fh = meta.frameHeight ?? meta.h;
  const current = Math.min(frame, frameCount - 1);

  return (
    <span
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={`pixel-sprite ${className ?? ''}`}
      style={{
        width: fw * scale,
        height: fh * scale,
        backgroundImage: `url(${pixelAssetUrl(sprite.key)})`,
        backgroundSize: `${meta.w * scale}px ${meta.h * scale}px`,
        backgroundPosition: `${-current * fw * scale}px 0px`,
        transform: flip ? 'scaleX(-1)' : undefined,
        ...style,
      }}
    />
  );
}
