import { lazy, Suspense, useState } from 'react';
import {
  ATTRIBUTES,
  ATTRIBUTE_WEIGHT_TOTAL,
  LINEAGES,
  LINEAGE_WEIGHT_TOTAL,
  NATURES,
  NATURE_WEIGHT_TOTAL,
  RARITY_LABELS,
  RARITY_ORDER,
  SPECIAL_GRIMOIRES,
  getSquad,
} from '../data';
import { STAT_LABELS, formatEffectSummary } from '../game/progression';
import { grimoireJenisInfo } from '../game/grimoire';
import { rankName } from '../game/ranks';
import type { Rarity } from '../types/game';
import { Icon, attributeGradientStyle } from './Icon';
import { AttributeIcon } from './PixelIcon';
import { GrimoireShowcase, MonsterBestiary } from './EnsiklopediaVisual';
const GaleriAset = lazy(() => import('./GaleriAset').then((m) => ({ default: m.GaleriAset })));
import { Modal } from './Modal';
import { RarityChip } from './RarityChip';

export type CodexTab = 'grimoire' | 'nature' | 'lineage' | 'monster' | 'aset';

export interface CodexModalProps {
  initialTab?: CodexTab;
  onClose: () => void;
}

const TABS: { id: CodexTab; label: string; icon: 'bookOpen' | 'sparkles' | 'clover' | 'palette' | 'swords' }[] = [
  { id: 'grimoire', label: 'Atribut Grimoire', icon: 'bookOpen' },
  { id: 'nature', label: 'Sifat', icon: 'sparkles' },
  { id: 'lineage', label: 'Garis Keturunan', icon: 'clover' },
  { id: 'monster', label: 'Monster Liar', icon: 'swords' },
  { id: 'aset', label: 'Galeri Aset', icon: 'palette' },
];

const RANK: Record<Rarity, number> = { umum: 0, 'tidak-biasa': 1, langka: 2, epik: 3, legendaris: 4, mitos: 5 };

function formatPct(weight: number, total: number): string {
  const value = total > 0 ? (weight / total) * 100 : 0;
  const digits = value >= 10 ? 1 : value >= 1 ? 2 : 3;
  return `${value.toLocaleString('id-ID', { maximumFractionDigits: digits, minimumFractionDigits: 0 })}%`;
}

/**
 * Ensiklopedia Takdir: daftar peluang dan data seluruh atribut grimoire, sifat, dan garis keturunan
 * (meniru panel "Peluang — ..." pada referensi visual), lengkap dengan pencarian dan filter kelangkaan.
 */
export function CodexModal({ initialTab = 'grimoire', onClose }: CodexModalProps) {
  const [tab, setTab] = useState<CodexTab>(initialTab);
  const [rarity, setRarity] = useState<Rarity | 'semua'>('semua');
  const [source, setSource] = useState<'semua' | 'referensi' | 'kanon'>('semua');
  const [query, setQuery] = useState('');

  const q = query.trim().toLowerCase();
  const match = (...fields: (string | undefined)[]) => !q || fields.some((f) => (f ?? '').toLowerCase().includes(q));
  const rarityOk = (r: Rarity) => rarity === 'semua' || r === rarity;

  const grimoires = ATTRIBUTES.filter(
    (a) =>
      rarityOk(a.rarity) &&
      (source === 'semua' || (source === 'kanon') === Boolean(a.canon)) &&
      match(a.name, a.grimoireName, a.style),
  ).sort((a, b) => RANK[a.rarity] - RANK[b.rarity] || b.weight - a.weight);

  const specials = SPECIAL_GRIMOIRES.filter(
    (s) => rarityOk(s.rarity) && source !== 'referensi' && match(s.name, s.grimoireName, s.note, s.owner),
  );

  const natures = NATURES.filter((n) => rarityOk(n.rarity) && match(n.name, n.description, n.effectText)).sort(
    (a, b) => RANK[a.rarity] - RANK[b.rarity] || b.weight - a.weight,
  );

  const lineages = LINEAGES.filter((l) => rarityOk(l.rarity) && match(l.hidden ? 'tersembunyi' : l.name, l.description)).sort(
    (a, b) => RANK[a.rarity] - RANK[b.rarity] || b.weight - a.weight,
  );

  const noResult = (list: unknown[], extra = 0) => list.length === 0 && extra === 0;

  return (
    <Modal
      title="Ensiklopedia Takdir"
      subtitle="Peluang, kelangkaan, dan data lengkap grimoire, sifat, serta garis keturunan"
      icon="bookOpen"
      onClose={onClose}
      size="xl"
    >
      {/* Tab */}
      <div className="mb-3 flex flex-wrap gap-1.5" role="tablist" aria-label="Kategori ensiklopedia">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            className={`btn !px-3.5 !py-2 !text-xs ${tab === t.id ? 'border border-gold/70 bg-gold/15 text-gold' : 'border border-amethyst/60 bg-plum/50 text-steel hover:text-silver'}`}
            onClick={() => setTab(t.id)}
          >
            <Icon name={t.icon} size={15} /> {t.label}
          </button>
        ))}
      </div>

      {/* Pencarian & filter */}
      <div className="mb-3 space-y-2">
        <input
          type="search"
          className="field-input !py-2 !text-sm"
          placeholder="Cari nama, grimoire, atau deskripsi…"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          aria-label="Cari di ensiklopedia"
        />
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter kelangkaan">
          <span className="text-[10px] font-bold uppercase tracking-wider text-steel">Kelangkaan:</span>
          <button
            type="button"
            aria-pressed={rarity === 'semua'}
            className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${rarity === 'semua' ? 'border-gold/70 bg-gold/15 text-gold' : 'border-amethyst/50 bg-night/50 text-steel hover:text-silver'}`}
            onClick={() => setRarity('semua')}
          >
            Semua
          </button>
          {RARITY_ORDER.map((r) => (
            <button
              key={r}
              type="button"
              aria-pressed={rarity === r}
              className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${rarity === r ? `${rarity === 'umum' ? 'border-silver/70' : ''} ${rarityToneClass(r)} ring-1 ring-gold/50` : 'border-amethyst/50 bg-night/50 text-steel hover:text-silver'}`}
              onClick={() => setRarity(r)}
            >
              {RARITY_LABELS[r]}
            </button>
          ))}
        </div>
        {tab === 'grimoire' && (
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Sumber atribut">
            <span className="text-[10px] font-bold uppercase tracking-wider text-steel">Sumber:</span>
            {(
              [
                ['semua', 'Semua (95)'],
                ['referensi', 'Referensi gambar (35)'],
                ['kanon', 'Kanon anime/manga (60)'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                aria-pressed={source === id}
                className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${source === id ? 'border-gold/70 bg-gold/15 text-gold' : 'border-amethyst/50 bg-night/50 text-steel hover:text-silver'}`}
                onClick={() => setSource(id)}
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </div>

      <div role="tabpanel">
        {/* ---------------- GALERI ASET ---------------- */}
        {tab === 'aset' && (
          <Suspense fallback={<p className="py-6 text-center text-sm text-steel">Memuat galeri…</p>}>
            <GaleriAset />
          </Suspense>
        )}

        {/* ---------------- GRIMOIRE ---------------- */}
        {tab === 'grimoire' && (
          <>
            <p className="mb-2 rounded-xl border border-amethyst/40 bg-night/50 px-3 py-2 text-[11px] leading-relaxed text-steel">
              <Icon name="info" size={12} className="me-1 inline text-gold" />
              Daun (dasar): 3 daun 99% · 4 daun 1% (What If). Peluang di bawah adalah bobot roll atribut saat kamu memakai
              “Acak Atribut” di layar pembuatan karakter. Pengali kekuatan mengikuti kelangkaan: Umum ×1,00 · Tidak Biasa
              ×1,03 · Langka ×1,06 · Epik ×1,10 · Legendaris ×1,15.
            </p>
            {noResult(grimoires, specials.length) ? (
              <p className="py-6 text-center text-sm text-steel">Tidak ada atribut grimoire yang cocok dengan filter.</p>
            ) : (
              <ul className="space-y-2">
                {grimoires.map((a) => (
                  <li key={a.id} className="rounded-xl border border-amethyst/45 bg-plum/40 px-3 py-2.5">
                    <div className="flex items-start gap-3">
                      <span
                        className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-white/10 text-white"
                        style={attributeGradientStyle(a.color)}
                      >
                        <AttributeIcon id={a.id} size={22} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-sm font-bold text-silver">{a.name}</span>
                          <span className="text-[11px] text-steel">· {a.grimoireName}</span>
                          {a.canon && (
                            <span className="rounded-full border border-amethyst/60 bg-night/60 px-1.5 py-0 text-[9px] font-bold uppercase tracking-wider text-steel">
                              Kanon
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-[11px] leading-relaxed text-steel">{a.style}</p>
                        <p className="mt-1 text-[10px] leading-relaxed text-steel/85">
                          {a.strengths} {a.weaknesses}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1">
                        <RarityChip rarity={a.rarity} />
                        <span className="text-[11px] font-semibold tabular-nums text-gold">{formatPct(a.weight, ATTRIBUTE_WEIGHT_TOTAL)}</span>
                        <span className="text-[10px] tabular-nums text-steel">×{a.powerMultiplier.toFixed(2)} kekuatan</span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            {specials.length > 0 && (
              <>
                <p className="section-label mb-2 mt-5">Grimoire Khusus Kanon — Tidak Dapat Dipilih, Diperoleh lewat Ritual</p>
                <ul className="space-y-2">
                  {specials.map((s) => (
                    <li key={s.id} className="rounded-xl border border-dashed border-magenta/40 bg-night/50 px-3 py-2.5">
                      <div className="flex items-start gap-3">
                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-magenta/40 bg-magenta/10 text-rose">
                          <Icon name={s.id === 'anti-magic' ? 'shieldOff' : 'lock'} size={18} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-sm font-bold text-rose">{s.name}</span>
                            <span className="text-[11px] text-steel">· {s.grimoireName}</span>
                          </div>
                          <p className="mt-0.5 text-[11px] leading-relaxed text-steel">{s.note}</p>
                          <p className="mt-0.5 text-[10px] leading-relaxed text-[#c5f0dc]">{grimoireJenisInfo(s.jenis).efek}</p>
                          <p className="mt-0.5 text-[10px] text-steel/80">
                            Syarat ritual: Level {s.syarat.minLevel}+ · {rankName(s.syarat.minRank)}+ ·{' '}
                            {Object.entries(s.syarat.minStats ?? {})
                              .map(([key, val]) => `${STAT_LABELS[key as keyof typeof STAT_LABELS]} ${val}+`)
                              .join(' · ')}{' '}
                            · {s.syarat.costYul} Yul · {s.syarat.apCost} AP{s.attribute ? '' : ' · semua atribut'}
                          </p>
                          <p className="mt-0.5 text-[10px] text-steel/80">Pemilik kanon: {s.owner}</p>
                        </div>
                        <RarityChip rarity={s.rarity} />
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            )}

            <GrimoireShowcase />
          </>
        )}

        {/* ---------------- MONSTER LIAR ---------------- */}
        {tab === 'monster' && <MonsterBestiary />}

        {/* ---------------- SIFAT ---------------- */}
        {tab === 'nature' && (
          <>
            <p className="mb-2 rounded-xl border border-amethyst/40 bg-night/50 px-3 py-2 text-[11px] leading-relaxed text-steel">
              <Icon name="info" size={12} className="me-1 inline text-gold" />
              Sifat dipilih pemain saat membuat karakter; tombol “Acak Sifat” mengambil sifat menurut bobot peluang di
              bawah. Empat sifat awal (Pemberani, Tenang, Ambisius, Penyayang) selalu tersedia, diikuti sifat dari daftar
              referensi.
            </p>
            {natures.length === 0 ? (
              <p className="py-6 text-center text-sm text-steel">Tidak ada sifat yang cocok dengan filter.</p>
            ) : (
              <ul className="space-y-2">
                {natures.map((n) => (
                  <li key={n.id} className="rounded-xl border border-amethyst/45 bg-plum/40 px-3 py-2.5">
                    <div className="flex items-start gap-3">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-gold/30 bg-gold/10 text-gold">
                        <Icon name="sparkles" size={16} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-sm font-bold text-silver">{n.name}</span>
                          <span className="text-[11px] text-steel">· cadangan: {getSquad(n.fallbackSquad)?.name ?? n.fallbackSquad}</span>
                        </div>
                        <p className="mt-0.5 text-[11px] leading-relaxed text-steel">{n.description}</p>
                        <p className="mt-1 text-[11px] font-semibold text-[#c5f0dc]">{n.effectText}</p>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1">
                        <RarityChip rarity={n.rarity} />
                        <span className="text-[11px] font-semibold tabular-nums text-gold">{formatPct(n.weight, NATURE_WEIGHT_TOTAL)}</span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}

        {/* ---------------- GARIS KETURUNAN ---------------- */}
        {tab === 'lineage' && (
          <>
            <p className="mb-2 rounded-xl border border-amethyst/40 bg-night/50 px-3 py-2 text-[11px] leading-relaxed text-steel">
              <Icon name="info" size={12} className="me-1 inline text-gold" />
              Garis keturunan diundi sekali saat takdir dimulai (tidak dapat dipilih). Daftar berisi{' '}
              {LINEAGES.length - LINEAGES.filter((l) => l.hidden).length} keluarga dari referensi (Peluang — Keluarga)
              ditambah garis generik, serta {LINEAGES.filter((l) => l.hidden).length} garis tersembunyi.
            </p>
            {lineages.length === 0 ? (
              <p className="py-6 text-center text-sm text-steel">Tidak ada garis keturunan yang cocok dengan filter.</p>
            ) : (
              <ul className="space-y-2">
                {lineages.map((l) => {
                  const effects = formatEffectSummary(l.effects);
                  return (
                    <li key={l.id} className="rounded-xl border border-amethyst/45 bg-plum/40 px-3 py-2.5">
                      <div className="flex items-start gap-3">
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-gold/30 bg-gold/10 text-gold">
                          <Icon name={l.hidden ? 'lock' : 'clover'} size={16} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-sm font-bold text-silver">{l.hidden ? '???' : l.name}</span>
                            {!l.hidden && <span className="text-[10px] uppercase tracking-wider text-steel">Keluarga</span>}
                          </div>
                          <p className="mt-0.5 text-[11px] leading-relaxed text-steel">
                            {l.hidden ? 'Tersembunyi — baru terungkap di arc Elf.' : l.description}
                          </p>
                          {!l.hidden && effects.length > 0 && (
                            <div className="mt-1 flex flex-wrap gap-1">
                              {effects.map((line) => (
                                <span key={line} className="chip !border-[#7ff0bd]/40 !bg-[#7ff0bd]/10 !px-2 !py-0 !text-[10px] !text-[#c5f0dc]">
                                  {line}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                        <div className="flex shrink-0 flex-col items-end gap-1">
                          {l.hidden ? (
                            <span className="inline-flex items-center rounded-full border border-magenta/70 bg-magenta/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-rose">
                              Tersembunyi
                            </span>
                          ) : (
                            <RarityChip rarity={l.rarity} />
                          )}
                          <span className="text-[11px] font-semibold tabular-nums text-gold">{formatPct(l.weight, LINEAGE_WEIGHT_TOTAL)}</span>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </>
        )}
      </div>
    </Modal>
  );
}

function rarityToneClass(r: Rarity): string {
  switch (r) {
    case 'tidak-biasa':
      return 'border-[#7ff0bd]/70 bg-[#7ff0bd]/10 text-[#c5f0dc]';
    case 'langka':
      return 'border-[#6fb7e0]/70 bg-[#6fb7e0]/10 text-[#c5e8f8]';
    case 'epik':
      return 'border-[#e8b24a]/70 bg-[#e8b24a]/15 text-[#ffe2a8]';
    case 'legendaris':
      return 'border-gold/70 bg-gold/15 text-gold';
    case 'mitos':
      return 'border-magenta/70 bg-magenta/15 text-rose';
    default:
      return 'border-silver/70 bg-night/60 text-silver';
  }
}
