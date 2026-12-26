import { useState, type CSSProperties, type ReactNode } from 'react';
import {
  attributeIconKey,
  captainPortraitKey,
  grimoireAttributeKey,
  grimoireKingdomKey,
  grimoireRarityKey,
  itemIconKey,
  npcPortraitKey,
  pixelAssetUrl,
  type CaptainSlug,
  type GrimoireKingdom,
  type NpcRole,
  uiIconKey,
} from '../art/assets';
import { Icon, attributeIcon, type IconName } from './Icon';

export interface PixelImageProps {
  /** Kunci manifest, mis. `icons/attributes/fire.png`. */
  assetKey: string | null;
  size: number;
  alt?: string;
  className?: string;
  style?: CSSProperties;
  /** Tampilan lama bila gambar gagal dimuat (graceful fallback). */
  fallback?: ReactNode;
}

/** Gambar pixel-art dengan `image-rendering: pixelated` dan fallback bila gagal dimuat. */
export function PixelImage({ assetKey, size, alt = '', className, style, fallback = null }: PixelImageProps) {
  const [failed, setFailed] = useState(false);
  if (!assetKey || failed) return <>{fallback}</>;
  return (
    <img
      src={pixelAssetUrl(assetKey)}
      width={size}
      height={size}
      alt={alt}
      aria-hidden={alt ? undefined : true}
      draggable={false}
      className={`pixel-icon-img ${className ?? ''}`}
      style={{ width: size, height: size, ...style }}
      onError={() => setFailed(true)}
    />
  );
}

/** Ikon atribut grimoire 24×24 (fallback: ikon glyph lama). */
export function AttributeIcon({ id, size = 16, className }: { id: string; size?: number; className?: string }) {
  return (
    <PixelImage
      assetKey={attributeIconKey(id)}
      size={size}
      className={className}
      fallback={<Icon name={attributeIcon(id)} size={size} className={className} />}
    />
  );
}

/** Ikon barang Toko Clover 24×24 (fallback: ikon glyph lama). */
export function ItemIcon({
  id,
  size = 18,
  fallbackIcon = 'coin',
  className,
}: {
  id: string;
  size?: number;
  fallbackIcon?: IconName;
  className?: string;
}) {
  return (
    <PixelImage
      assetKey={itemIconKey(id)}
      size={size}
      className={className}
      fallback={<Icon name={fallbackIcon} size={size} className={className} />}
    />
  );
}

/** Ikon UI 24×24 untuk menu pertarungan (fallback: ikon glyph lama). */
export function UiIcon({
  name,
  size = 16,
  fallbackIcon,
  className,
}: {
  name: 'hp' | 'mana' | 'attack' | 'defend' | 'skill' | 'ultimate' | 'flee' | 'quest' | 'time' | 'lock';
  size?: number;
  fallbackIcon: IconName;
  className?: string;
}) {
  return (
    <PixelImage
      assetKey={uiIconKey(name)}
      size={size}
      className={className}
      fallback={<Icon name={fallbackIcon} size={size} className={className} />}
    />
  );
}

/** Gambar grimoire 48×48 menurut atribut (fallback: ikon atribut). */
export function GrimoireArt({
  attribute,
  size = 48,
  className,
}: {
  attribute: string;
  size?: number;
  className?: string;
}) {
  return (
    <PixelImage
      assetKey={grimoireAttributeKey(attribute)}
      size={size}
      className={className}
      fallback={<AttributeIcon id={attribute} size={size} className={className} />}
    />
  );
}

/** Gambar grimoire berdasarkan kelangkaan (tertutup/terbuka). */
export function GrimoireRarityArt({
  rarity,
  open = false,
  size = 48,
  className,
  fallback,
}: {
  rarity: string;
  open?: boolean;
  size?: number;
  className?: string;
  fallback?: ReactNode;
}) {
  return <PixelImage assetKey={grimoireRarityKey(rarity, open)} size={size} className={className} fallback={fallback} />;
}

/** Sampul grimoire kerajaan (Clover/Diamond/Heart/Spade) untuk kelangkaan tertentu. */
export function GrimoireKingdomArt({
  kingdom,
  rarity,
  variant = 'cover',
  size = 48,
  className,
  fallback,
}: {
  kingdom: GrimoireKingdom;
  rarity: string;
  variant?: 'cover' | 'open' | 'buka' | 'melayang';
  size?: number;
  className?: string;
  fallback?: ReactNode;
}) {
  const slug = rarity.trim().toLowerCase().replace(/\s+/g, '-');
  return (
    <PixelImage
      assetKey={grimoireKingdomKey(kingdom, slug, variant)}
      size={size}
      className={className}
      fallback={fallback ?? <GrimoireRarityArt rarity={rarity} open={variant === 'open'} size={size} className={className} />}
    />
  );
}

/** Potret kapten pasukan (dipotong dari lembar karakter kapten) — fallback diserahkan pemanggil. */
export function CaptainPortrait({
  slug,
  size = 56,
  className,
  fallback,
}: {
  slug: CaptainSlug | null;
  size?: number;
  className?: string;
  fallback?: ReactNode;
}) {
  return (
    <PixelImage
      assetKey={slug ? captainPortraitKey(slug) : null}
      size={size}
      className={className}
      style={{ objectFit: 'contain' }}
      fallback={fallback}
    />
  );
}

/** Potret NPC warga (40×40) dengan fallback ikon. */
export function NpcPortraitImage({
  role,
  size = 40,
  className,
  fallback,
}: {
  role: NpcRole;
  size?: number;
  className?: string;
  fallback?: ReactNode;
}) {
  return (
    <PixelImage
      assetKey={npcPortraitKey(role)}
      size={size}
      className={className}
      style={{ objectFit: 'contain' }}
      fallback={fallback ?? <Icon name="user" size={Math.round(size * 0.6)} />}
    />
  );
}
