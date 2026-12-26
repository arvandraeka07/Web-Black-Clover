import { useState } from 'react';
import { PIXEL_MANIFEST, assetGroups, pixelAssetUrl } from '../art/assets';
import { PixelSprite } from '../art/PixelSprite';
import { PixelImage } from './PixelIcon';

/** Satu pratinjau aset: sprite sheet (frames > 1) dianimasikan, gambar statis memakai PixelImage. */
function AssetThumb({ assetKey }: { assetKey: string }) {
  const meta = PIXEL_MANIFEST[assetKey];
  if (!meta) return null;
  const fw = meta.frameWidth ?? meta.w;
  const fh = meta.frameHeight ?? meta.h;
  const frames = meta.frames ?? 1;
  if (frames > 1 && meta.frameWidth) {
    return <PixelSprite sprite={{ key: assetKey, meta }} scale={1} loop playKey={assetKey} label={assetKey} style={{ maxWidth: '100%' }} />;
  }
  const size = fw <= 24 ? 48 : fw <= 44 ? fw : Math.min(96, Math.max(48, fw));
  return (
    <PixelImage
      assetKey={assetKey}
      size={size}
      alt={assetKey}
      style={{ maxWidth: '100%', height: 'auto', maxHeight: 96 }}
      fallback={<span className="text-[9px] text-steel">{fw}×{fh}</span>}
    />
  );
}

/**
 * Galeri Aset: seluruh berkas pixel-art di public/pixel-assets (dikelompokkan per kategori)
 * agar semua aset — termasuk yang belum punya tempat di layar permainan — tetap bisa dilihat.
 */
export function GaleriAset() {
  const groups = assetGroups();
  const [active, setActive] = useState(groups[0]?.id ?? '');
  const group = groups.find((g) => g.id === active) ?? groups[0];

  if (!group) return <p className="py-6 text-center text-sm text-steel">Manifest aset tidak ditemukan.</p>;

  return (
    <div>
      <p className="mb-2 rounded-xl border border-amethyst/40 bg-night/50 px-3 py-2 text-[11px] leading-relaxed text-steel">
        Semua aset pixel-art orisinal dari <code className="text-gold">public/pixel-assets/</code> (manifest{' '}
        <code className="text-gold">src/art/assets.ts</code>): {Object.keys(PIXEL_MANIFEST).length} berkas dalam {groups.length}{' '}
        kelompok. Sprite beranimasi bergerak otomatis.
      </p>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Kelompok aset">
        {groups.map((g) => (
          <button
            key={g.id}
            type="button"
            aria-pressed={active === g.id}
            className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
              active === g.id ? 'border-gold/70 bg-gold/15 text-gold' : 'border-amethyst/50 bg-night/50 text-steel hover:text-silver'
            }`}
            onClick={() => setActive(g.id)}
          >
            {g.label} <span className="opacity-70">{g.keys.length}</span>
          </button>
        ))}
      </div>

      <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
        {group.keys.map((key) => (
          <li key={key} className="flex items-center gap-2 rounded-lg border border-amethyst/35 bg-plum/40 px-2 py-2">
            <span className="grid h-[56px] w-[56px] shrink-0 place-items-center overflow-hidden rounded-md border border-amethyst/40 bg-night/70">
              <AssetThumb assetKey={key} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[10px] font-semibold text-silver" title={key}>
                {key.split('/').slice(-2).join('/')}
              </span>
              <span className="block text-[9px] text-steel">
                {PIXEL_MANIFEST[key]?.w ?? 0}×{PIXEL_MANIFEST[key]?.h ?? 0}
                {PIXEL_MANIFEST[key]?.frames && PIXEL_MANIFEST[key]!.frames! > 1 ? ` · ${PIXEL_MANIFEST[key]!.frames}f` : ''}
              </span>
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-2 truncate text-[10px] text-steel">
        Jalur: <span className="text-silver">{pixelAssetUrl(group.keys[0] ?? '')}</span>
      </p>
    </div>
  );
}
