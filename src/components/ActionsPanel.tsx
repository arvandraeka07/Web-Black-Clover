import { useEffect, useState } from 'react';
import { ACTIVITIES, getActivity } from '../data';
import {
  ACTIVITY_CATEGORIES,
  ACTIVITY_CATEGORY_LABELS,
  activityLockReason,
  calendarLabel,
} from '../game/actions';
import { formatEffectSummary } from '../game/progression';
import type { ActivityCategory, ActivityDef } from '../types/game';
import { useGame } from '../state/GameContext';
import { Icon, type IconName } from './Icon';

type Filter = 'semua' | ActivityCategory;

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'semua', label: 'Semua' },
  ...ACTIVITY_CATEGORIES.map((c) => ({ key: c, label: ACTIVITY_CATEGORY_LABELS[c] })),
];

const CATEGORY_TINT: Record<ActivityCategory, string> = {
  latihan: 'border-blood/50 bg-blood/20 text-rose',
  pekerjaan: 'border-gold/50 bg-gold/10 text-gold',
  istirahat: 'border-[#76bed7]/50 bg-[#76bed7]/10 text-[#9ad8ee]',
  belajar: 'border-[#bb92dc]/50 bg-[#bb92dc]/10 text-[#d5b6ee]',
};

function ApPips({ ap, apMax }: { ap: number; apMax: number }) {
  return (
    <span className="inline-flex items-center gap-1" aria-label={`AP ${ap} dari ${apMax}`}>
      {Array.from({ length: apMax }, (_, i) => (
        <span
          key={i}
          className={`h-2.5 w-2.5 rounded-full border transition-colors ${
            i < ap ? 'border-magenta bg-magenta shadow-[0_0_8px_rgba(116,224,196,0.7)]' : 'border-amethyst bg-abyss'
          }`}
        />
      ))}
      <span className="ms-1 text-xs font-bold tabular-nums text-silver">
        {ap}/{apMax}
      </span>
    </span>
  );
}

function ActivityCard({ def, locked, onPick }: { def: ActivityDef; locked: string | null; onPick: () => void }) {
  const rewards = formatEffectSummary(def.effects);
  return (
    <button
      type="button"
      className="action-card"
      disabled={locked !== null}
      onClick={onPick}
      title={locked ?? `${def.name} — biaya 1 AP`}
      aria-label={`${def.name}. Hadiah: ${rewards.join(', ')}. Biaya 1 AP.`}
    >
      <span className="flex items-start gap-2.5">
        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl border ${CATEGORY_TINT[def.category]}`}>
          <Icon name={(def.icon as IconName) ?? 'bolt'} size={18} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-bold text-silver">{def.name}</span>
          <span className="mt-0.5 block text-[10px] font-semibold uppercase tracking-wider text-magenta">
            {ACTIVITY_CATEGORY_LABELS[def.category]}
          </span>
        </span>
        <span className="chip shrink-0 !px-2 !py-0.5 !text-[10px] !text-magenta">
          <Icon name="bolt" size={10} /> 1 AP
        </span>
      </span>
      <span className="block text-[11px] leading-relaxed text-steel">{def.description}</span>
      <span className="mt-auto flex flex-wrap gap-1 pt-1">
        {rewards.map((r) => (
          <span key={r} className="rounded-md border border-magenta/30 bg-magenta/10 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-rose">
            {r}
          </span>
        ))}
      </span>
    </button>
  );
}

/** Panel Actions: kalender bulanan, 3 AP, 8 aktivitas deterministik, dan tombol Akhiri Bulan. */
export function ActionsPanel() {
  const { state, dispatch, play } = useGame();
  const [filter, setFilter] = useState<Filter>('semua');
  const [toast, setToast] = useState<string | null>(null);
  const [confirmEnd, setConfirmEnd] = useState(false);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(t);
  }, [toast]);

  if (!state) return null;
  const actions = state.actions;
  const inLife = state.phase === 'dashboard';
  const list = filter === 'semua' ? ACTIVITIES : ACTIVITIES.filter((a) => a.category === filter);

  const onPick = (def: ActivityDef) => {
    dispatch({ type: 'DO_ACTIVITY', activityId: def.id });
    play(def.effects.yul ? 'coin' : def.effects.exp ? 'levelup' : 'confirm');
    const rewards = formatEffectSummary(def.effects);
    const after = Math.max(0, actions.ap - 1);
    setToast(
      `${def.name} selesai: ${rewards.join(', ') || 'tidak ada perubahan'}. ${after > 0 ? `Sisa AP ${after}.` : 'AP habis — akhiri bulan untuk mengisi ulang.'}`,
    );
  };

  const onEndMonth = () => {
    if (!confirmEnd && actions.ap > 0) {
      setConfirmEnd(true);
      play('click');
      return;
    }
    const wasLastMonth = actions.month === 12;
    dispatch({ type: 'END_MONTH' });
    play('victory');
    setConfirmEnd(false);
    setToast(
      wasLastMonth
        ? `Tahun ${actions.year + 1} dimulai. Usia bertambah menjadi ${state.character.age + 1}, AP penuh kembali.`
        : `Bulan ${actions.month + 1} dimulai. AP diisi ulang menjadi ${actions.apMax}/${actions.apMax}.`,
    );
  };

  return (
    <div className="space-y-4">
      {/* Kalender & AP */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-magenta/25 bg-abyss/70 px-4 py-3">
        <div>
          <p className="section-label">Kalender Takdir</p>
          <p className="mt-0.5 font-display text-2xl leading-none text-gold">{calendarLabel(actions)}</p>
          <p className="mt-1 text-[11px] text-steel">
            Usia {state.character.age} · {inLife ? 'Pilih aktivitas; tiap aktivitas memakai 1 AP.' : 'Actions terbuka setelah kamu resmi bergabung dengan pasukan.'}
          </p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <ApPips ap={actions.ap} apMax={actions.apMax} />
          <span className="text-[10px] text-steel">poin aksi bulan ini</span>
        </div>
      </section>

      {/* Filter kategori */}
      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Kategori aktivitas">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            role="tab"
            aria-selected={filter === f.key}
            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
              filter === f.key
                ? 'border-magenta/70 bg-grape/70 text-white'
                : 'border-amethyst/50 bg-abyss/50 text-steel hover:border-magenta/40 hover:text-silver'
            }`}
            onClick={() => {
              setFilter(f.key);
              play('click');
            }}
          >
            {f.label}
            <span className="ms-1.5 text-[10px] tabular-nums opacity-70">
              {f.key === 'semua' ? ACTIVITIES.length : ACTIVITIES.filter((a) => a.category === f.key).length}
            </span>
          </button>
        ))}
      </div>

      {/* Kartu aktivitas */}
      <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
        {list.map((def) => {
          const reason = activityLockReason(state, def.id);
          return <ActivityCard key={def.id} def={def} locked={reason} onPick={() => onPick(def)} />;
        })}
      </div>

      {!inLife && (
        <p className="rounded-xl border border-gold/35 bg-gold/10 px-3 py-2 text-[11px] leading-relaxed text-gold">
          <Icon name="info" size={12} className="me-1 inline" />
          Selesaikan dulu tahap masa kecil, grimoire, cerita, ujian, dan pilihan pasukan. Actions akan otomatis aktif saat kamu
          tiba di dasbor.
        </p>
      )}

      {/* Toast hasil */}
      <div aria-live="polite" className="min-h-[1.25rem]">
        {toast && (
          <p className="anim-rise rounded-xl border border-magenta/45 bg-grape/70 px-3 py-2 text-xs font-semibold text-rose shadow-glow">
            <Icon name="check" size={13} className="me-1 inline text-magenta" />
            {toast}
          </p>
        )}
      </div>

      {/* Akhiri bulan */}
      <footer className="flex flex-col gap-2 rounded-xl border border-amethyst/50 bg-abyss/60 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="text-[11px] leading-relaxed text-steel">
          <p className="font-semibold text-silver">Akhiri Bulan</p>
          <p>
            AP diisi ulang menjadi {actions.apMax}. Melewati Bulan 12 menaikkan usia menjadi {state.character.age + 1} dan
            memulai Tahun {actions.year + 1}.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {confirmEnd && (
            <>
              <span className="text-[11px] font-semibold text-gold">Masih ada {actions.ap} AP — yakin?</span>
              <button type="button" className="btn-soft !px-3 !py-2 !text-xs" onClick={() => setConfirmEnd(false)}>
                Batal
              </button>
            </>
          )}
          <button
            type="button"
            className="btn-gold !px-4 !py-2.5 !text-xs"
            disabled={!inLife}
            onClick={onEndMonth}
            title={inLife ? 'Majukan kalender ke bulan berikutnya' : 'Tersedia di fase kehidupan'}
          >
            <Icon name="hourglass" size={14} />
            {confirmEnd ? 'Ya, akhiri bulan' : 'Akhiri Bulan'}
          </button>
        </div>
      </footer>

      {/* Riwayat singkat */}
      {actions.recent.length > 0 && (
        <section>
          <p className="section-label mb-1.5">Aktivitas Terakhir</p>
          <ul className="flex flex-wrap gap-1.5">
            {actions.recent.map((entry, i) => (
              <li key={`${entry.activityId}-${i}`} className="chip">
                <Icon name={(getActivity(entry.activityId)?.icon as IconName) ?? 'bolt'} size={11} className="text-magenta" />
                {getActivity(entry.activityId)?.name ?? entry.activityId}
                <span className="text-steel">
                  · B{entry.month}/T{entry.year}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
