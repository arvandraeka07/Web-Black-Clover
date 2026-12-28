import { useEffect, useState } from 'react';
import {
  ODDS_RARITIES,
  filterOdds,
  formatOddsChance,
  oddsTable,
  type OddsEntry,
} from '../game/odds';
import type { DestinyKey } from '../game/destiny';
import type { Rarity } from '../types/game';
import { Icon } from './Icon';
import { RarityChip } from './RarityChip';

export interface OddsScreenProps {
  onClose: () => void;
  initialKey?: DestinyKey;
}

const SLOT_TABS: { key: DestinyKey; label: string; icon: 'bookOpen' | 'sparkles' | 'clover' }[] = [
  { key: 'attribute', label: 'Grimoire', icon: 'bookOpen' },
  { key: 'nature', label: 'Sifat', icon: 'sparkles' },
  { key: 'origin', label: 'Asal Keluarga', icon: 'clover' },
];

function OddsRow({ rank, entry, maxChance }: { rank: number; entry: OddsEntry; maxChance: number }) {
  const width = maxChance > 0 ? Math.max(2, Math.round((entry.chance / maxChance) * 100)) : 0;
  return (
    <li className="flex items-center gap-2.5 rounded-lg border border-amethyst/30 bg-night/50 px-2.5 py-2">
      <span className="w-6 shrink-0 text-right font-display text-sm tabular-nums text-steel">{rank}</span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="truncate text-sm font-semibold text-silver">{entry.name}</span>
          <RarityChip rarity={entry.rarity} className="!px-1.5 !py-0 !text-[9px]" />
        </div>
        <div className="mt-1 h-1 overflow-hidden rounded-full bg-night/90" aria-hidden="true">
          <div className="h-full rounded-full bg-gradient-to-r from-magenta to-gold" style={{ width: `${width}%` }} />
        </div>
      </div>
      <span className="w-16 shrink-0 text-right text-xs font-bold tabular-nums text-gold">{formatOddsChance(entry.chance)}</span>
    </li>
  );
}

/** Layar peluang ala BitGrimoire (Tahap 21): tab kelangkaan + daftar peluang tiap hasil undian. */
export function OddsScreen({ onClose, initialKey = 'attribute' }: OddsScreenProps) {
  const [key, setKey] = useState<DestinyKey>(initialKey);
  const [rarity, setRarity] = useState<Rarity | 'semua'>('semua');
  const table = oddsTable(key);
  const entries = filterOdds(table.entries, rarity);
  const maxChance = table.entries.reduce((max, entry) => Math.max(max, entry.chance), 0);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onClose();
      }
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('keydown', onKeyDown, true);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  return (
    <div
      className="anim-fade fixed inset-0 z-[60] overflow-y-auto bg-black/90 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="odds-title"
    >
      <div className="mx-auto flex min-h-full w-full max-w-3xl items-start justify-center px-3 py-4 sm:items-center sm:px-6">
        <section className="panel relative w-full overflow-hidden !rounded-2xl !border-gold/60">
          <header className="flex items-start gap-3 border-b-2 border-gold/40 bg-[#0a1512] px-4 py-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[4px] border border-gold/70 bg-night/70 text-gold">
              <Icon name="orbit" size={20} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="section-label !text-gold">Peluang Takdir</p>
              <h2 id="odds-title" className="font-display text-xl leading-tight text-gold sm:text-2xl">
                Daftar Peluang Undian
              </h2>
              <p className="mt-0.5 text-[11px] leading-snug text-steel">
                Peluang dihitung dari bobot data. Pilih slot lalu saring kelangkaan untuk melihat rinciannya.
              </p>
            </div>
            <button type="button" className="btn-icon" onClick={onClose} aria-label="Tutup daftar peluang">
              <Icon name="close" size={18} />
            </button>
          </header>

          <div className="px-4 py-4 sm:px-5">
            {/* Tab slot undian */}
            <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Slot undian">
              {SLOT_TABS.map((tab) => {
                const active = tab.key === key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${
                      active
                        ? 'border-gold/70 bg-gold/15 text-gold'
                        : 'border-amethyst/50 bg-plum/50 text-steel hover:text-silver'
                    }`}
                    onClick={() => {
                      setKey(tab.key);
                      setRarity('semua');
                    }}
                  >
                    <Icon name={tab.icon} size={13} /> {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Tab kelangkaan + total peluang */}
            <div className="mt-3 flex flex-wrap gap-1.5" role="tablist" aria-label="Kelangkaan">
              <button
                type="button"
                role="tab"
                aria-selected={rarity === 'semua'}
                className={`rounded-full border px-2.5 py-1 text-[11px] font-bold transition-colors ${
                  rarity === 'semua'
                    ? 'border-gold/70 bg-gold/20 text-gold'
                    : 'border-amethyst/50 bg-night/50 text-steel hover:text-silver'
                }`}
                onClick={() => setRarity('semua')}
              >
                Semua · {formatOddsChance(100)}
              </button>
              {ODDS_RARITIES.map((r) => {
                const recap = table.rarityTotals.find((item) => item.rarity === r);
                if (!recap) return null;
                const active = rarity === r;
                return (
                  <button
                    key={r}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-bold transition-colors ${
                      active
                        ? 'border-gold/70 bg-gold/20 text-gold'
                        : 'border-amethyst/40 bg-night/50 text-steel hover:text-silver'
                    }`}
                    onClick={() => setRarity(r)}
                  >
                    {recap.label} · {formatOddsChance(recap.chance)}
                  </button>
                );
              })}
            </div>

            <div className="mt-3 flex items-center justify-between gap-2 text-[11px] text-steel">
              <span>
                {table.title} — {entries.length} dari {table.entries.length} hasil
              </span>
              <span className="hidden sm:inline">Peluang lebih tinggi tampil di atas</span>
            </div>

            {entries.length === 0 ? (
              <p className="mt-3 rounded-xl border border-dashed border-amethyst/50 bg-night/40 px-3 py-4 text-center text-xs text-steel">
                Tidak ada hasil untuk kelangkaan ini di {table.title}.
              </p>
            ) : (
              <ol className="mt-2 grid gap-1.5 sm:grid-cols-2">
                {entries.map((entry, index) => (
                  <OddsRow key={entry.id} rank={index + 1} entry={entry} maxChance={maxChance} />
                ))}
              </ol>
            )}

            <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-relaxed text-steel">
              <Icon name="info" size={13} className="mt-0.5 shrink-0 text-gold" />
              Angka persentase dibulatkan untuk tampilan dan bisa berbeda sedikit dari hasil undian sebenarnya.
              Upacara Takdir memakai bobot yang sama dengan tabel ini.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
