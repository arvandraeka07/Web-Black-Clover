import { useEffect, useState } from 'react';
import { ACTIVITIES } from '../data';
import {
  ACTIVITY_CATEGORIES,
  ACTIVITY_CATEGORY_LABELS,
  activityLockReason,
  calendarLabel,
} from '../game/actions';
import { isNoManaSifat, sifatRarityBonus } from '../game/fate';
import { formatEffectSummary } from '../game/progression';
import type { TimingMultiplier } from '../game/timing';
import { useGame } from '../state/GameContext';
import type { ActivityCategory, ActivityDef, EffectMap } from '../types/game';
import { Icon, type IconName } from './Icon';
import { TimingModal } from './TimingModal';

type Tab = 'semua' | ActivityCategory;

const TABS: { key: Tab; label: string }[] = [
  { key: 'semua', label: 'Semua' },
  ...ACTIVITY_CATEGORIES.map((c) => ({ key: c, label: ACTIVITY_CATEGORY_LABELS[c] })),
];

const TINT: Record<ActivityCategory, string> = {
  latihan: 'border-blood/50 bg-blood/20 text-rose',
  pekerjaan: 'border-gold/50 bg-gold/10 text-gold',
  istirahat: 'border-sky/50 bg-sky/10 text-[#9ad8ee]',
  belajar: 'border-[#bb92dc]/50 bg-[#bb92dc]/10 text-[#d5b6ee]',
};

/** Tahap 22: "Tindakan Tahun Ini" bertab ala BitGrimoire — aktivitas langsung bisa dijalankan dari dasbor. */
export function QuickActions({ onOpenActions }: { onOpenActions?: () => void }) {
  const { state, dispatch, play } = useGame();
  const [tab, setTab] = useState<Tab>('semua');
  const [pending, setPending] = useState<ActivityDef | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  if (!state) return null;
  const actions = state.actions;
  const list = tab === 'semua' ? ACTIVITIES : ACTIVITIES.filter((a) => a.category === tab);

  const onPick = (def: ActivityDef) => {
    if (activityLockReason(state, def.id)) return;
    play('click');
    setPending(def);
  };

  const onDone = (multiplier: TimingMultiplier) => {
    const def = pending;
    setPending(null);
    if (!def) return;
    dispatch({ type: 'DO_ACTIVITY', activityId: def.id, multiplier });
    play(multiplier === 2 ? 'victory' : def.effects.yul ? 'coin' : def.effects.exp ? 'levelup' : 'confirm');
    const factor = multiplier * (1 + sifatRarityBonus(state));
    const noMana = isNoManaSifat(state);
    const scaled: EffectMap = {};
    for (const [key, value] of Object.entries(def.effects) as [keyof EffectMap, number | undefined][]) {
      if (typeof value !== 'number' || value === 0) continue;
      if (noMana && (key === 'mana' || key === 'maxMana') && value > 0) continue;
      scaled[key] = value > 0 ? Math.round(value * factor) : value;
    }
    const rewards = formatEffectSummary(scaled);
    const timingLabel = multiplier === 2 ? 'Sempurna 2×' : multiplier === 1 ? 'Bagus 1×' : 'Meleset 0.5×';
    const after = Math.max(0, actions.ap - 1);
    setToast(
      `${def.name} (${timingLabel}): ${rewards.join(', ') || 'tidak ada perubahan'}. ${after > 0 ? `Sisa AP ${after}.` : 'AP habis — akhiri tahun untuk mengisi ulang.'}`,
    );
  };

  return (
    <section className="panel p-4" aria-labelledby="aksi-title">
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="section-label">Actions · Kalender Tahunan</p>
          <h2 id="aksi-title" className="font-display text-2xl leading-tight text-gold">Tindakan Tahun Ini</h2>
          <p className="mt-0.5 text-xs leading-relaxed text-steel">
            {calendarLabel(actions)} · Usia {state.character.age} · Pilih tab lalu jalankan aktivitas langsung dari dasbor.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-1.5 sm:flex-col sm:items-end">
          <span className={`chip ${actions.ap > 0 ? '!border-rose/60 !bg-magenta/15 !text-rose' : ''}`}>
            <Icon name="bolt" size={12} /> AP {actions.ap}/{actions.apMax}
          </span>
          {onOpenActions && (
            <button type="button" className="btn-soft !px-3 !py-1.5 !text-xs" onClick={onOpenActions}>
              <Icon name="flag" size={13} /> Misi &amp; Aksi Lain
            </button>
          )}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5" role="tablist" aria-label="Kategori tindakan tahun ini">
        {TABS.map((t) => {
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={active}
              className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition-colors ${
                active
                  ? 'border-gold/70 bg-gold/15 text-gold'
                  : 'border-amethyst/50 bg-plum/50 text-steel hover:text-silver'
              }`}
              onClick={() => {
                play('click');
                setTab(t.key);
              }}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {toast && (
        <p className="mt-3 rounded-lg border border-magenta/50 bg-magenta/10 px-3 py-2 text-xs leading-relaxed text-rose" role="status">
          {toast}
        </p>
      )}

      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {list.map((def) => {
          const locked = activityLockReason(state, def.id);
          const hpCost = def.hpCost ?? 0;
          const rewards = formatEffectSummary(def.effects);
          return (
            <button
              key={def.id}
              type="button"
              className="action-card"
              disabled={locked !== null}
              onClick={() => onPick(def)}
              title={locked ?? `${def.name} — biaya 1 AP${hpCost > 0 ? ` dan ${hpCost} HP` : ''}`}
              aria-label={`${def.name}. Hadiah: ${rewards.join(', ')}. Biaya 1 AP${hpCost > 0 ? ` dan ${hpCost} HP` : ''}.`}
            >
              <span className="flex items-start gap-2.5">
                <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-[3px] border-2 ${TINT[def.category]}`}>
                  <Icon name={(def.icon as IconName) ?? 'bolt'} size={18} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] font-bold leading-tight text-silver">{def.name}</span>
                  <span className="mt-0.5 block text-[9px] font-bold uppercase tracking-[0.12em] text-steel">
                    {ACTIVITY_CATEGORY_LABELS[def.category]}
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-1">
                  <span className="pixel-pill border-gold/70 bg-gold/10 text-gold">
                    <Icon name="bolt" size={10} /> 1
                  </span>
                  <span className="grid h-6 w-6 place-items-center rounded-[3px] border border-magenta/60 bg-magenta/15 text-rose" aria-hidden="true">
                    <Icon name="plus" size={12} />
                  </span>
                </span>
              </span>
              <span className="mt-auto flex flex-wrap gap-1 pt-1">
                {rewards.slice(0, 4).map((r) => (
                  <span key={r} className="pixel-pill border-magenta/50 bg-magenta/10 text-rose">
                    {r}
                  </span>
                ))}
              </span>
              {locked && <span className="block text-[10px] font-semibold text-rose/90">{locked}</span>}
            </button>
          );
        })}
      </div>

      {pending && <TimingModal title={pending.name} onCancel={() => { setPending(null); play('click'); }} onDone={onDone} />}
    </section>
  );
}
