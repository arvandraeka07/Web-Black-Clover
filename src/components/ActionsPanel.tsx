import { useEffect, useState } from 'react';
import { ACTIVITIES, MISSIONS, getActivity, getMission } from '../data';
import {
  ACTIVITY_CATEGORIES,
  ACTIVITY_CATEGORY_LABELS,
  activityLockReason,
  calendarLabel,
  isLethalMission,
  missionLockReason,
  missionNumber,
} from '../game/actions';
import { sifatRarityBonus, isNoManaSifat } from '../game/fate';
import { formatEffectSummary } from '../game/progression';
import { RANKS, rankIndex, rankName } from '../game/ranks';
import type { TimingMultiplier } from '../game/timing';
import { useGame } from '../state/GameContext';
import type { ActivityCategory, ActivityDef, EffectMap, MissionDef } from '../types/game';
import { Icon, type IconName } from './Icon';
import { UiIcon } from './PixelIcon';
import { MonthlyEventCard } from './MonthlyEventCard';
import { WorldEventCard } from './WorldEventCard';
import { TimingModal } from './TimingModal';
import { VitalityPanel } from './VitalityPanel';

type Filter = 'semua' | 'misi' | ActivityCategory;

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'semua', label: 'Semua' },
  ...ACTIVITY_CATEGORIES.map((c) => ({ key: c, label: ACTIVITY_CATEGORY_LABELS[c] })),
  { key: 'misi', label: 'Misi Pasukan' },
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
          className={`h-2.5 w-2.5 rounded-[2px] border-2 transition-colors ${
            i < ap ? 'border-magenta bg-magenta' : 'border-amethyst bg-abyss'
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
  const hpCost = def.hpCost ?? 0;
  return (
    <button
      type="button"
      className="action-card"
      disabled={locked !== null}
      onClick={onPick}
      title={locked ?? `${def.name} — biaya 1 AP${hpCost > 0 ? ` dan ${hpCost} HP` : ''}`}
      aria-label={`${def.name}. Hadiah: ${rewards.join(', ')}. Biaya 1 AP${hpCost > 0 ? ` dan ${hpCost} HP` : ''}.`}
    >
      <span className="flex items-start gap-2.5">
        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-[3px] border-2 ${CATEGORY_TINT[def.category]}`}>
          <Icon name={(def.icon as IconName) ?? 'bolt'} size={22} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[13px] font-bold leading-tight text-silver">{def.name}</span>
          <span className="mt-0.5 block text-[9px] font-bold uppercase tracking-[0.12em] text-steel">
            {ACTIVITY_CATEGORY_LABELS[def.category]}
          </span>
        </span>
        <span className="flex shrink-0 flex-col items-end gap-1">
          <span className="pixel-pill border-gold/70 bg-gold/10 text-gold">
            <Icon name="bolt" size={10} /> 1
          </span>
          {hpCost > 0 && (
            <span className="pixel-pill border-blood/60 bg-blood/20 text-rose" title={`Menguras ${hpCost} HP`}>
              <Icon name="heart" size={10} /> −{hpCost}
            </span>
          )}
        </span>
      </span>
      <span className="block text-[11px] leading-relaxed text-steel">{def.description}</span>
      <span className="mt-auto flex flex-wrap gap-1 pt-1">
        {rewards.map((r) => (
          <span key={r} className="pixel-pill border-magenta/50 bg-magenta/10 text-rose">
            {r}
          </span>
        ))}
      </span>
      {locked && <span className="block text-[10px] font-semibold text-rose/90">{locked}</span>}
    </button>
  );
}

function MissionCard({
  def,
  locked,
  firstClear,
  deathRisk,
  onPick,
}: {
  def: MissionDef;
  locked: string | null;
  firstClear: boolean;
  deathRisk: 'legacy' | 'safe';
  onPick: () => void;
}) {
  const rewards = formatEffectSummary(def.effects);
  const lethal = Boolean(def.lethal);
  return (
    <button
      type="button"
      className={`action-card ${lethal ? '!border-blood/70' : ''}`}
      disabled={locked !== null}
      onClick={onPick}
      title={locked ?? `${def.name} — biaya ${def.apCost} AP`}
      aria-label={`${def.name}. Hadiah: ${rewards.join(', ')}. Biaya ${def.apCost} AP.${lethal ? ' Misi mematikan.' : ''}`}
    >
      <span className="flex items-start gap-2.5">
        <span
          className={`grid h-10 w-10 shrink-0 place-items-center rounded-[3px] border-2 ${
            lethal ? 'border-blood/70 bg-blood/15 text-rose' : 'border-violet/60 bg-violet/15 text-violet'
          }`}
        >
          <Icon name={(def.icon as IconName) ?? 'flag'} size={22} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[13px] font-bold leading-tight text-silver">{def.name}</span>
          <span className="mt-0.5 block text-[9px] font-bold uppercase tracking-[0.12em] text-gold">
            Syarat: {rankName(def.minRank)} · Misi #{missionNumber(def.id)}
          </span>
        </span>
        <span className={`pixel-pill shrink-0 ${locked ? 'border-amethyst bg-night text-steel' : 'border-gold/70 bg-gold/10 text-gold'}`}>
          {locked ? <Icon name="lock" size={10} /> : <Icon name="bolt" size={10} />} {def.apCost}
        </span>
      </span>
      <span className="block text-[11px] leading-relaxed text-steel">{def.description}</span>
      {lethal && (
        <span className="block rounded-[3px] border border-blood/60 bg-blood/10 px-2 py-1.5 text-[10px] font-semibold leading-relaxed text-rose">
          <Icon name="skull" size={11} className="me-1 inline" />
          Peringatan: pertarungan mematikan.{' '}
          {deathRisk === 'safe'
            ? 'Mode Aman aktif — kalah hanya membuat pingsan, bukan mati.'
            : 'Kalah dalam pertarungan ini akan menamatkan kehidupan. Matikan di Pengaturan → Mode Aman bila tidak ingin permadeath.'}
        </span>
      )}
      <span className="mt-auto flex flex-wrap gap-1 pt-1">
        {lethal && (
          <span className="pixel-pill border-blood/70 bg-blood/20 text-rose">
            <Icon name="skull" size={10} /> Mematikan
          </span>
        )}
        {rewards.map((r) => (
          <span key={r} className="pixel-pill border-magenta/50 bg-magenta/10 text-rose">
            {r}
          </span>
        ))}
        {(def.clovers ?? 0) > 0 && (
          <span className="pixel-pill border-gold/60 bg-gold/10 text-gold">
            <Icon name="clover" size={10} /> +{def.clovers} Clover
          </span>
        )}
        {firstClear && (def.firstClearBonus ?? 0) > 0 && (
          <span className="pixel-pill border-emerald/70 bg-emerald/15 text-emerald">
            <Icon name="star" size={10} /> Bonus pertama +{def.firstClearBonus}
          </span>
        )}
      </span>
      {locked && <span className="block text-[10px] font-semibold text-rose/90">{locked}</span>}
    </button>
  );
}

/** Panel Actions: kalender tahunan, 12 AP, 8 aktivitas deterministik, misi pasukan, dan tombol Akhiri Tahun. */
export function ActionsPanel() {
  const { state, dispatch, play, settings } = useGame();
  const [filter, setFilter] = useState<Filter>('semua');
  const [toast, setToast] = useState<string | null>(null);
  const [confirmEnd, setConfirmEnd] = useState(false);
  /** Aktivitas yang menunggu hasil mini-game Timing (null = tidak ada). */
  const [pending, setPending] = useState<ActivityDef | null>(null);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(t);
  }, [toast]);

  if (!state) return null;
  const actions = state.actions;
  const inLife = state.phase === 'dashboard';
  const list = filter === 'semua' ? ACTIVITIES : ACTIVITIES.filter((a) => a.category === filter);
  const showMissions = filter === 'misi';
  const rankNow = rankIndex(state.character.rank);

  const onPick = (def: ActivityDef) => {
    if (activityLockReason(state, def.id)) return;
    setPending(def);
    play('click');
  };

  const onTimingCancel = () => {
    setPending(null);
    play('click');
  };

  /** Terapkan aktivitas dengan pengali dari mini-game Timing (Sempurna 2×, Bagus 1×, Meleset 0.5×). */
  const onTimingDone = (multiplier: TimingMultiplier) => {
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

  const onMission = (def: MissionDef) => {
    if (isLethalMission(def.id)) {
      dispatch({ type: 'DO_MISSION', missionId: def.id });
      play('confirm');
      setToast(
        `Memasuki misi mematikan: ${def.name}. ${
          settings.deathRisk === 'safe'
            ? 'Mode Aman aktif: kalah hanya membuat pingsan.'
            : 'Kalah dalam pertarungan berarti gugur — nyawa taruhannya.'
        }`,
      );
      return;
    }
    dispatch({ type: 'DO_MISSION', missionId: def.id });
    play(def.effects.reputation && def.effects.reputation >= 10 ? 'victory' : 'levelup');
    const rewards = formatEffectSummary(def.effects);
    const after = Math.max(0, actions.ap - def.apCost);
    const missionDef = getMission(def.id);
    const beforeRank = rankIndex(state.character.rank);
    setToast(
      `${missionDef?.name ?? def.name} selesai: ${rewards.join(', ') || 'tidak ada perubahan'}. ${
        after > 0 ? `Sisa AP ${after}.` : 'AP habis — akhiri tahun untuk mengisi ulang.'
      } ${beforeRank < RANKS.length - 1 ? 'Cek promosi pangkat di Jurnal.' : ''}`,
    );
  };

  const onEndYear = () => {
    if (!confirmEnd && actions.ap > 0) {
      setConfirmEnd(true);
      play('click');
      return;
    }
    dispatch({ type: 'END_YEAR' });
    play('victory');
    setConfirmEnd(false);
    setToast(
      `Tahun ${actions.year + 1} dimulai. Usia bertambah menjadi ${state.character.age + 1} tahun; AP diisi ulang menjadi ${actions.apMax}/${actions.apMax}.`,
    );
  };

  return (
    <div className="space-y-4">
      <VitalityPanel compact />
      <MonthlyEventCard />
      <WorldEventCard />
      {/* Kalender & AP */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-[4px] border-2 border-magenta/60 bg-abyss/90 px-4 py-3">
        <div>
          <p className="section-label">Kalender Takdir</p>
          <p className="mt-0.5 font-display text-2xl leading-none text-gold">{calendarLabel(actions)}</p>
          <p className="mt-1 text-[11px] text-steel">
            Usia {state.character.age} · {inLife ? 'Pilih aktivitas; tiap aktivitas memakai 1 AP.' : 'Actions terbuka setelah kamu resmi bergabung dengan pasukan.'}
          </p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <ApPips ap={actions.ap} apMax={actions.apMax} />
          <span className="text-[10px] text-steel">poin aksi tahun ini</span>
          <span className="flex flex-wrap justify-end gap-1.5 text-[10px] font-semibold">
            <span className="inline-flex items-center gap-1 text-magenta" title="Clover — mata uang event & kode">
              <Icon name="clover" size={11} /> {actions.clovers}
            </span>
            <span className="inline-flex items-center gap-1 text-gold" title="Putaran Takdir">
              <Icon name="refresh" size={11} /> {actions.spins + actions.blessedSpins}
            </span>
          </span>
        </div>
      </section>
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-steel">
        <span className="inline-flex items-center gap-1 font-semibold text-silver">
          <Icon name="crown" size={12} className="text-gold" /> {state.character.rank}
        </span>
        <span>· {actions.missionsDone} misi selesai</span>
        {rankNow < RANKS.length - 1 && <span>· target berikutnya: {rankName(rankNow + 1)}</span>}
        {rankNow === RANKS.length - 1 && <span className="font-semibold text-gold">· gelar tertinggi tercapai!</span>}
      </p>

      {/* Filter kategori */}
      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Kategori aktivitas">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            role="tab"
            aria-selected={filter === f.key}
            className={`pixel-tab ${filter === f.key ? 'pixel-tab-active' : ''}`}
            onClick={() => {
              setFilter(f.key);
              play('click');
            }}
          >
            {f.key === 'misi' && (
              <span className="me-1 inline-flex align-[-2px]">
                <UiIcon name="quest" size={13} fallbackIcon="flag" />
              </span>
            )}
            {f.label}
            <span className="ms-1.5 text-[10px] tabular-nums opacity-70">
              {f.key === 'semua'
                ? ACTIVITIES.length
                : f.key === 'misi'
                  ? MISSIONS.length
                  : ACTIVITIES.filter((a) => a.category === f.key).length}
            </span>
          </button>
        ))}
      </div>

      {/* Kartu aktivitas / misi pasukan */}
      {showMissions ? (
        <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
          {MISSIONS.map((def) => {
            const reason = missionLockReason(state, def.id);
            const firstClear =
              (def.firstClearBonus ?? 0) > 0 && !state.actions.clearedMissions.includes(def.id);
            return (
              <MissionCard
                key={def.id}
                def={def}
                locked={reason}
                firstClear={firstClear}
                deathRisk={settings.deathRisk}
                onPick={() => onMission(def)}
              />
            );
          })}
        </div>
      ) : (
        <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((def) => {
            const reason = activityLockReason(state, def.id);
            return <ActivityCard key={def.id} def={def} locked={reason} onPick={() => onPick(def)} />;
          })}
        </div>
      )}

      {showMissions && (
        <p className="rounded-[3px] border border-gold/50 bg-gold/10 px-3 py-2 text-[11px] leading-relaxed text-gold">
          <Icon name="info" size={12} className="me-1 inline" />
          Selesaikan misi pasukan untuk mengumpulkan reputasi dan naik pangkat: {RANKS.map((r, i) => (i === 0 ? r.name : i === RANKS.length - 1 ? `lalu ${r.name}` : r.name)).join(' → ')}. Setiap kenaikan pangkat tercatat di Jurnal.
        </p>
      )}

      {!inLife && (
        <p className="rounded-[3px] border border-gold/60 bg-gold/10 px-3 py-2 text-[11px] leading-relaxed text-gold">
          <Icon name="info" size={12} className="me-1 inline" />
          Selesaikan dulu tahap masa kecil, grimoire, cerita, ujian, dan pilihan pasukan. Actions akan otomatis aktif saat kamu
          tiba di dasbor.
        </p>
      )}

      {/* Toast hasil */}
      <div aria-live="polite" className="min-h-[1.25rem]">
        {toast && (
          <p className="anim-rise rounded-[3px] border-2 border-magenta/70 bg-grape px-3 py-2 text-xs font-semibold text-rose">
            <Icon name="check" size={13} className="me-1 inline text-magenta" />
            {toast}
          </p>
        )}
      </div>

      {/* Akhiri tahun */}
      <footer className="flex flex-col gap-2 rounded-[4px] border border-amethyst bg-abyss/90 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="text-[11px] leading-relaxed text-steel">
          <p className="font-semibold text-silver">Akhiri Tahun</p>
          <p>
            Lompati satu tahun: AP diisi ulang menjadi {actions.apMax}, usia bertambah menjadi {state.character.age + 1}{' '}
            tahun, dan Tahun {actions.year + 1} dimulai.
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
            onClick={onEndYear}
            title={inLife ? 'Lompati satu tahun: usia +1, periode baru dimulai' : 'Tersedia di fase kehidupan'}
          >
            <Icon name="hourglass" size={14} />
            {confirmEnd ? 'Ya, akhiri tahun' : 'Akhiri Tahun'}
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
                  · Tahun {entry.year}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {pending && <TimingModal title={pending.name} onCancel={onTimingCancel} onDone={onTimingDone} />}
    </div>
  );
}
