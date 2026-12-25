import { useMemo } from 'react';
import { PixelPortrait } from '../art/PixelPortrait';
import type { Appearance, Gender } from '../types/game';

const HAIR = ['#3b2a1e', '#5b2c1d', '#f2c96b', '#cfd6e4', '#a3125a', '#3fcf8e', '#3d8bff', '#b3123f'];
const SKIN = ['#e8c39e', '#d9a878', '#b57f56', '#8a5a3b', '#f2d7bb'];
const EYE = ['#2f8f74', '#2f6fd0', '#1f8f63', '#a3125a', '#7a4a12', '#5c6070'];
const STYLES: Appearance['hairStyle'][] = ['short', 'long', 'spiky'];

function hashName(name: string): number {
  let h = 2166136261;
  for (let i = 0; i < name.length; i++) {
    h ^= name.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Penampilan NPC yang deterministik dari namanya (tanpa aset resmi). */
export function npcAppearance(name: string): Appearance {
  const h = hashName(name || 'NPC');
  return {
    hairColor: HAIR[h % HAIR.length]!,
    skinColor: SKIN[(h >>> 3) % SKIN.length]!,
    eyeColor: EYE[(h >>> 7) % EYE.length]!,
    hairStyle: STYLES[(h >>> 11) % STYLES.length]!,
  };
}

export interface NpcPortraitProps {
  name: string;
  size?: number;
  accent?: string;
  className?: string;
  /** Membuat bingkai rambut belakang ala karakter perempuan. */
  gender?: Gender;
}

/** Potret piksel chibi NPC orisinal yang deterministik dari namanya (tanpa aset resmi). */
export function NpcPortrait({ name, size = 64, accent = '#f2c96b', className, gender }: NpcPortraitProps) {
  const appearance = useMemo(() => npcAppearance(name), [name]);
  return (
    <div className={`overflow-hidden ${className ?? ''}`} style={{ width: size }}>
      <PixelPortrait appearance={appearance} attribute={`${name}:${accent}`} gender={gender} />
    </div>
  );
}
