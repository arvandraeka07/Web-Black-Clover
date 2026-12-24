import { getActivity } from '../data';
import { ACTIVITY_CATEGORY_LABELS } from '../game/actions';
import { toRoman } from '../game/roman';
import type { GameState } from '../types/game';
import { Icon } from './Icon';

export interface WorldFeedProps {
  state: GameState;
  onOpenJournal: () => void;
}

/** Kolom kanan "Kisah Anda": kabar dunia, aktivitas bulan ini, dan jurnal terbaru. */
export function WorldFeed({ state, onOpenJournal }: WorldFeedProps) {
  const journal = [...state.journal].reverse().slice(0, 8);
  const recent = state.actions.recent.slice(0, 4);
  return (
    <section className="panel flex flex-col gap-3 p-3" aria-label="Kisah Anda">
      <div>
        <p className="section-label">Kabar Dunia</p>
        <h2 className="font-display text-2xl leading-tight text-gold">Kisah Anda</h2>
        <p className="mt-0.5 text-[11px] leading-relaxed text-steel">
          Tahun {state.actions.year} · Bulan {state.actions.month} · Usia {state.character.age}
        </p>
      </div>

      <div>
        <p className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-magenta">Bulan Ini</p>
        {recent.length === 0 ? (
          <p className="rounded-xl border border-dashed border-amethyst/50 bg-night/40 px-3 py-2 text-[11px] leading-relaxed text-steel">
            Belum ada aktivitas bulan ini. Buka menu Actions untuk mengisi hari-harimu.
          </p>
        ) : (
          <ul className="space-y-1.5">
            {recent.map((entry, i) => {
              const def = getActivity(entry.activityId);
              return (
                <li key={`${entry.activityId}-${i}`} className="flex items-center gap-2 rounded-lg border border-amethyst/40 bg-plum/40 px-2.5 py-1.5">
                  <Icon name={(def?.icon as 'bolt') ?? 'bolt'} size={13} className="shrink-0 text-magenta" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-semibold text-silver">{def?.name ?? entry.activityId}</span>
                    <span className="block text-[10px] text-steel">
                      {def ? ACTIVITY_CATEGORY_LABELS[def.category] : ''} · Bulan {entry.month} Tahun {entry.year}
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-magenta">Catatan Takdir</p>
          <button type="button" className="text-[11px] font-semibold text-gold hover:underline" onClick={onOpenJournal}>
            Semua
          </button>
        </div>
        <ol className="space-y-1.5">
          {journal.map((entry) => (
            <li key={entry.id} className="feed-item">
              <p className="text-[10px] font-bold uppercase tracking-wider text-gold">
                {entry.yang} · Usia {toRoman(entry.usia)}
              </p>
              <p className="mt-0.5 text-xs font-semibold text-silver">{entry.judul}</p>
              <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-steel">{entry.teks}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
