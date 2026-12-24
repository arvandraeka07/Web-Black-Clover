import { getActivity } from '../data';
import { ACTIVITY_CATEGORY_LABELS } from '../game/actions';
import { toRoman } from '../game/roman';
import type { GameState } from '../types/game';
import { Icon, type IconName } from './Icon';

export interface WorldFeedProps {
  state: GameState;
  onOpenJournal: () => void;
}

/** Kolom kanan "Kisah Anda" ala Kingdom Chronicles: aktivitas bulan ini dan catatan takdir terbaru. */
export function WorldFeed({ state, onOpenJournal }: WorldFeedProps) {
  const journal = [...state.journal].reverse().slice(0, 7);
  const recent = state.actions.recent.slice(0, 4);
  return (
    <section className="rail-card p-2.5" aria-label="Kisah Anda">
      <div className="mb-2 flex items-center gap-1.5 border-b border-magenta/60 pb-1.5">
        <Icon name="parchment" size={14} className="text-magenta" />
        <h2 className="font-display text-[14px] font-semibold leading-none text-silver">Kisah Anda</h2>
        <span className="ms-auto text-[10px] tabular-nums text-steel">
          T{state.actions.year} · B{state.actions.month}
        </span>
      </div>

      <div className="mb-2.5">
        <p className="mb-1 font-display text-[10px] uppercase tracking-[0.14em] text-magenta">Bulan Ini</p>
        {recent.length === 0 ? (
          <p className="rounded-[3px] border border-dashed border-amethyst bg-night/60 px-2 py-1.5 text-[10px] leading-snug text-steel">
            Belum ada aktivitas bulan ini. Buka Actions untuk mengisi hari-harimu.
          </p>
        ) : (
          <ul className="space-y-1">
            {recent.map((entry, i) => {
              const def = getActivity(entry.activityId);
              return (
                <li key={`${entry.activityId}-${i}`} className="flex items-center gap-1.5 text-[11px]">
                  <Icon name={(def?.icon as IconName) ?? 'bolt'} size={12} className="shrink-0 text-gold" />
                  <span className="min-w-0 flex-1 truncate font-semibold text-silver">{def?.name ?? entry.activityId}</span>
                  <span className="shrink-0 text-[10px] text-steel">
                    {def ? ACTIVITY_CATEGORY_LABELS[def.category] : ''}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div>
        <div className="mb-1 flex items-center justify-between gap-2">
          <p className="font-display text-[10px] uppercase tracking-[0.14em] text-magenta">Catatan Takdir</p>
          <button type="button" className="text-[10px] font-semibold text-gold hover:underline" onClick={onOpenJournal}>
            Semua
          </button>
        </div>
        <ol className="space-y-1.5">
          {journal.map((entry) => (
            <li key={entry.id} className="flex gap-1.5">
              <Icon name="star" size={11} className="mt-0.5 shrink-0 text-magenta" />
              <div className="min-w-0">
                <p className="text-[10px] font-semibold leading-snug text-rose">
                  {entry.yang} · Usia {toRoman(entry.usia)}
                  <span className="text-steel"> — {entry.judul}</span>
                </p>
                <p className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-steel">{entry.teks}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
