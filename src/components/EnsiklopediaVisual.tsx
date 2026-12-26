import { RARITY_LABELS, RARITY_ORDER, getKingdom } from '../data';
import {
  grimoireJenisKey,
  grimoireJenisSprite,
  grimoireKingdomKey,
  grimoireKingdomSprite,
  grimoireRarityKey,
  kingdomBannerKey,
  monsterSpriteSprite,
  type GrimoireKingdom,
  type MonsterSpriteKey,
} from '../art/assets';
import { PixelSprite } from '../art/PixelSprite';
import { PixelImage } from './PixelIcon';

const JENIS: { slug: string; label: string; note: string; diundi: boolean }[] = [
  { slug: 'kegelapan', label: 'Kegelapan', note: 'Sampul hitam berasap; +12% Magic Power saat bertarung.', diundi: true },
  { slug: 'kosong', label: 'Kosong', note: 'Halaman polos berisi cadangan mana luas; +20 Max Mana.', diundi: true },
  { slug: 'kuno', label: 'Kuno', note: 'Sampul batu berukir; +15% EXP dari aktivitas dan misi.', diundi: true },
  { slug: 'roh', label: 'Roh', note: 'Daun bergetar ditiup angin; +10 Max Mana dan +2 Luck.', diundi: true },
  { slug: 'suci', label: 'Suci', note: 'Bingkai perak yang menghangatkan; +3 Defense dan +2 Luck.', diundi: true },
  { slug: 'terkutuk', label: 'Terkutuk', note: 'Legenda grimoire yang disegel kegelapan; belum muncul dalam pengundian.', diundi: false },
  { slug: 'tersegel', label: 'Tersegel', note: 'Legenda buku yang masih tersegel rapat; belum muncul dalam pengundian.', diundi: false },
  { slug: 'usang', label: 'Usang', note: 'Legenda kitab tua yang lapuk dimakan zaman; belum muncul dalam pengundian.', diundi: false },
  { slug: 'tanpa_kerajaan', label: 'Tanpa Kerajaan', note: 'Legenda grimoire di luar empat kerajaan; belum muncul dalam pengundian.', diundi: false },
];

const KERAJAAN: GrimoireKingdom[] = ['clover', 'diamond', 'heart', 'spade'];

const MONSTERS: { key: MonsterSpriteKey; nama: string; desc: string }[] = [
  { key: 'slime', nama: 'Lendir Rawa', desc: 'Gumpalan lendir lengket yang menyerap sisa mana di jalur basah.' },
  { key: 'wolf', nama: 'Serigala Abu', desc: 'Pemburu berkawanan yang bergerak cepat di balik pepohonan.' },
  { key: 'golem', nama: 'Golem Batu', desc: 'Bongkahan batu hidup yang lambat tetapi sangat keras.' },
  { key: 'wraith', nama: 'Arwah Kabut', desc: 'Sisa roh penjaga reruntuhan yang menyerang lewat kabut tipis.' },
  { key: 'bandit', nama: 'Bandit Jalanan', desc: 'Penyamun manusia yang menghadang kafilah di perbatasan.' },
];

/**
 * Ensiklopedia visual grimoire di dalam Codex: seluruh 9 jenis (4 varian),
 * 4 kerajaan (6 tingkat + terbuka + animasi buka/melayang), dan 6 tingkat umum.
 */
export function GrimoireShowcase() {
  return (
    <details className="mt-4 rounded-xl border border-amethyst/50 bg-night/40 px-3 py-2.5">
      <summary className="cursor-pointer select-none font-display text-sm font-bold text-gold">
        Ensiklopedia Visual Grimoire — 9 Jenis · 4 Kerajaan · 6 Tingkat
      </summary>
      <p className="mt-1.5 text-[11px] leading-relaxed text-steel">
        Kumpulan rupa grimoire yang dipakai di layar upacara dan peta dunia. Tekan untuk membuka atau menutup.
      </p>

      <section className="mt-3" aria-labelledby="codex-kerajaan-title">
        <h4 id="codex-kerajaan-title" className="section-label mb-1.5">Grimoire Empat Kerajaan</h4>
        <div className="grid gap-2 sm:grid-cols-2">
          {KERAJAAN.map((id) => {
            const banner = kingdomBannerKey(id);
            const buka = grimoireKingdomSprite(id, 'buka');
            const melayang = grimoireKingdomSprite(id, 'melayang');
            const nama = getKingdom(id)?.name ?? id;
            return (
              <article key={id} className="overflow-hidden rounded-lg border border-amethyst/45 bg-plum/30">
                <div className="relative h-20">
                  {banner && (
                    <PixelImage
                      assetKey={banner}
                      size={80}
                      alt=""
                      className="pointer-events-none absolute inset-0 opacity-75"
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#081310] via-[#081310]/35 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 flex items-center gap-1.5 px-2 py-1">
                    <span className="font-display text-sm font-bold text-silver">{nama}</span>
                    <span className="ms-auto text-[10px] text-steel">6 tingkat</span>
                  </div>
                </div>
                <div className="grid grid-cols-6 gap-1 px-2 py-2">
                  {RARITY_ORDER.map((r) => (
                    <figure key={r} className="flex flex-col items-center gap-0.5 text-center">
                      <PixelImage
                        assetKey={grimoireKingdomKey(id, r, 'cover')}
                        size={34}
                        alt=""
                        style={{ objectFit: 'contain' }}
                        fallback={<span className="text-[8px] text-steel">—</span>}
                      />
                      <figcaption className="text-[8px] leading-tight text-steel">{RARITY_LABELS[r]}</figcaption>
                    </figure>
                  ))}
                </div>
                <div className="flex flex-wrap items-end justify-center gap-3 border-t border-amethyst/30 px-2 py-2">
                  <figure className="flex flex-col items-center gap-0.5">
                    <PixelImage
                      assetKey={grimoireKingdomKey(id, 'umum', 'open')}
                      size={44}
                      alt=""
                      style={{ objectFit: 'contain' }}
                      fallback={<span className="text-[8px] text-steel">—</span>}
                    />
                    <figcaption className="text-[8px] text-steel">Terbuka</figcaption>
                  </figure>
                  {buka && (
                    <figure className="flex flex-col items-center gap-0.5">
                      <PixelSprite sprite={buka} scale={1} loop={false} playKey={`codex-${id}-buka`} label={`${nama} membuka`} />
                      <figcaption className="text-[8px] text-steel">Animasi buka</figcaption>
                    </figure>
                  )}
                  {melayang && (
                    <figure className="flex flex-col items-center gap-0.5">
                      <PixelSprite sprite={melayang} scale={1} loop playKey={`codex-${id}-melayang`} label={`${nama} melayang`} />
                      <figcaption className="text-[8px] text-steel">Melayang</figcaption>
                    </figure>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="mt-3" aria-labelledby="codex-jenis-title">
        <h4 id="codex-jenis-title" className="section-label mb-1.5">Sembilan Jenis Grimoire</h4>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {JENIS.map((j) => {
            const base = grimoireJenisKey(j.slug);
            const terbuka = grimoireJenisKey(j.slug, 'terbuka');
            const buka = grimoireJenisSprite(j.slug, 'buka');
            const melayang = grimoireJenisSprite(j.slug, 'melayang');
            return (
              <article key={j.slug} className="rounded-lg border border-amethyst/45 bg-plum/30 p-2">
                <div className="flex items-center justify-between gap-1.5">
                  <h5 className="text-xs font-bold text-silver">{j.label}</h5>
                  <span
                    className={`shrink-0 rounded-full border px-1.5 py-0 text-[8px] font-bold uppercase tracking-wider ${
                      j.diundi ? 'border-gold/60 bg-gold/10 text-gold' : 'border-magenta/50 bg-magenta/10 text-rose'
                    }`}
                  >
                    {j.diundi ? 'Bisa diundi' : 'Legenda'}
                  </span>
                </div>
                <div className="mt-1.5 grid grid-cols-4 gap-1">
                  <figure className="flex flex-col items-center gap-0.5">
                    <PixelImage assetKey={base} size={42} alt="" style={{ objectFit: 'contain' }} fallback={<span className="text-[8px] text-steel">—</span>} />
                    <figcaption className="text-[8px] text-steel">Sampul</figcaption>
                  </figure>
                  <figure className="flex flex-col items-center gap-0.5">
                    <PixelImage assetKey={terbuka} size={42} alt="" style={{ objectFit: 'contain' }} fallback={<span className="text-[8px] text-steel">—</span>} />
                    <figcaption className="text-[8px] text-steel">Terbuka</figcaption>
                  </figure>
                  <figure className="flex flex-col items-center gap-0.5">
                    {buka ? (
                      <PixelSprite sprite={buka} scale={1} loop={false} playKey={`codex-jenis-${j.slug}-buka`} label={`${j.label} membuka`} />
                    ) : (
                      <span className="text-[8px] text-steel">—</span>
                    )}
                    <figcaption className="text-[8px] text-steel">Buka</figcaption>
                  </figure>
                  <figure className="flex flex-col items-center gap-0.5">
                    {melayang ? (
                      <PixelSprite sprite={melayang} scale={1} loop playKey={`codex-jenis-${j.slug}-melayang`} label={`${j.label} melayang`} />
                    ) : (
                      <span className="text-[8px] text-steel">—</span>
                    )}
                    <figcaption className="text-[8px] text-steel">Melayang</figcaption>
                  </figure>
                </div>
                <p className="mt-1.5 text-[10px] leading-relaxed text-steel">{j.note}</p>
              </article>
            );
          })}
        </div>
      </section>

      <section className="mt-3" aria-labelledby="codex-tingkat-title">
        <h4 id="codex-tingkat-title" className="section-label mb-1.5">Enam Tingkat Grimoire (Tanpa Kerajaan)</h4>
        <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
          {RARITY_ORDER.map((r) => (
            <div key={r} className="rounded-lg border border-amethyst/45 bg-plum/30 px-1.5 py-2 text-center">
              <div className="flex items-center justify-center gap-1">
                <PixelImage assetKey={grimoireRarityKey(r)} size={34} alt="" style={{ objectFit: 'contain' }} fallback={<span className="text-[8px] text-steel">—</span>} />
                <PixelImage assetKey={grimoireRarityKey(r, true)} size={34} alt="" style={{ objectFit: 'contain' }} fallback={<span className="text-[8px] text-steel">—</span>} />
              </div>
              <p className="mt-0.5 text-[10px] font-semibold text-silver">{RARITY_LABELS[r]}</p>
              <p className="text-[8px] text-steel">Tertutup · Terbuka</p>
            </div>
          ))}
        </div>
      </section>
    </details>
  );
}

/** Ensiklopedia monster liar: 5 monster dengan animasi diam, serang, dan terluka. */
export function MonsterBestiary() {
  return (
    <div>
      <p className="mb-2 rounded-xl border border-amethyst/40 bg-night/50 px-3 py-2 text-[11px] leading-relaxed text-steel">
        <strong className="text-silver">Ensiklopedia Monster Liar.</strong> Kelima monster ini adalah lawan nyata pada misi
        mematikan di panel Actions: Lendir Rawa, Serigala Abu, Golem Batu, Arwah Kabut, dan Bandit Jalanan. Animasi diam,
        serang, dan terluka di bawah juga dipakai di arena pertarungan.
      </p>
      <ul className="grid gap-2 sm:grid-cols-2">
        {MONSTERS.map((m) => {
          const idle = monsterSpriteSprite(m.key, 'idle');
          const attack = monsterSpriteSprite(m.key, 'attack');
          const hurt = monsterSpriteSprite(m.key, 'hurt');
          return (
            <li key={m.key} className="rounded-xl border border-amethyst/45 bg-plum/40 p-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-base font-bold text-silver">{m.nama}</h3>
                <span className="chip !px-2 !py-0.5 !text-[9px] uppercase tracking-wider">{m.key}</span>
              </div>
              <p className="mt-0.5 text-[11px] leading-relaxed text-steel">{m.desc}</p>
              <div className="mt-2 grid grid-cols-3 gap-1.5">
                <figure className="flex min-h-[76px] flex-col items-center justify-end gap-0.5 rounded-lg border border-amethyst/35 bg-night/60 px-1 py-1.5">
                  {idle && <PixelSprite sprite={idle} scale={1} loop playKey={`bestiary-${m.key}-idle`} label={`${m.nama} diam`} />}
                  <figcaption className="text-[9px] text-steel">Diam</figcaption>
                </figure>
                <figure className="flex min-h-[76px] flex-col items-center justify-end gap-0.5 rounded-lg border border-amethyst/35 bg-night/60 px-1 py-1.5">
                  {attack && (
                    <PixelSprite sprite={attack} scale={1} loop playKey={`bestiary-${m.key}-attack`} label={`${m.nama} menyerang`} />
                  )}
                  <figcaption className="text-[9px] text-steel">Serang</figcaption>
                </figure>
                <figure className="flex min-h-[76px] flex-col items-center justify-end gap-0.5 rounded-lg border border-amethyst/35 bg-night/60 px-1 py-1.5">
                  {hurt && <PixelSprite sprite={hurt} scale={1} loop playKey={`bestiary-${m.key}-hurt`} label={`${m.nama} terluka`} />}
                  <figcaption className="text-[9px] text-steel">Terluka</figcaption>
                </figure>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
