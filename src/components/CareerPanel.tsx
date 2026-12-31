import { useEffect, useState } from 'react';
import { CAREERS, getCareer } from '../data';
import {
  careerLemburEffects,
  careerLockReason,
  careerSalary,
  careerSyaratChecklist,
  overtimeLockReason,
} from '../game/career';
import { formatEffectSummary } from '../game/progression';
import { useGame } from '../state/GameContext';
import type { CareerDef } from '../types/game';
import { Icon, type IconName } from './Icon';
import { Modal } from './Modal';

export interface CareerPanelProps {
  onClose: () => void;
  inline?: boolean;
}

/** Panel Career (Tahap 15): pilih karier tahunan, lihat gaji & syarat, dan ambil lembur sekali per tahun. */
export function CareerPanel({ onClose, inline = false }: CareerPanelProps) {
  const { state, dispatch, play } = useGame();
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(t);
  }, [toast]);

  if (!state) return null;
  const current = state.actions.careerId ? getCareer(state.actions.careerId) : undefined;
  const overtimeLock = overtimeLockReason(state);
  const overtimeDone = state.actions.careerOvertimeYear === state.actions.year;

  const onChoose = (def: CareerDef) => {
    if (careerLockReason(state, def.id)) return;
    dispatch({ type: 'CHOOSE_CAREER', careerId: def.id });
    play('confirm');
    setToast(`Karier aktif: ${def.name}. Gaji ${careerSalary(def, state.character.level)} Yul dibayarkan setiap Akhiri Tahun.`);
  };

  const onOvertime = () => {
    if (overtimeLock) return;
    const def = current;
    dispatch({ type: 'CAREER_OVERTIME' });
    play('coin');
    if (def) {
      setToast(`Lembur ${def.name}: ${formatEffectSummary(careerLemburEffects(def)).join(', ')} (1 AP).`);
    }
  };

  return (
    <Modal
      inline={inline}
      title="Career"
      subtitle="Karier tahunan, gaji, dan lembur"
      icon="swords"
      onClose={onClose}
      size="lg"
    >
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="stat-tile">
          <p className="text-[10px] uppercase tracking-wider text-steel">Karier</p>
          <p className="break-words font-display text-[13px] font-bold leading-tight text-gold sm:text-lg">{current?.name ?? 'Belum ada'}</p>
        </div>
        <div className="stat-tile">
          <p className="text-[10px] uppercase tracking-wider text-steel">Gaji tahunan</p>
          <p className="break-words font-display text-base font-bold leading-tight text-silver sm:text-xl">
            {current ? `${careerSalary(current, state.character.level)} Yul` : '—'}
          </p>
        </div>
        <div className="stat-tile">
          <p className="text-[10px] uppercase tracking-wider text-steel">Lembur tahun ini</p>
          <p className="font-display text-base font-bold leading-tight text-magenta sm:text-xl">{overtimeDone ? 'Sudah' : 'Tersedia'}</p>
        </div>
      </div>

      {current ? (
        <section className="panel-soft mt-3 px-3 py-3" aria-labelledby="career-current-title">
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[3px] border-2 border-gold/50 bg-gold/10 text-gold">
              <Icon name={current.icon as IconName} size={22} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="section-label">Karier aktif</p>
              <h3 id="career-current-title" className="font-display text-2xl leading-tight text-gold">
                {current.name}
              </h3>
              <p className="mt-1 text-[11px] leading-relaxed text-steel">{current.deskripsi}</p>
            </div>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <span className="chip !border-gold/50 !text-gold">
              <Icon name="coin" size={12} /> {careerSalary(current, state.character.level)} Yul / tahun
            </span>
            <span className="chip">
              {current.gajiDasar} + {current.gajiPerLevel} per level di atas 1
            </span>
            <span className="chip">Level {state.character.level}</span>
          </div>
          <div className="mt-2 rounded-[4px] border border-amethyst/60 bg-night/50 px-3 py-2">
            <p className="text-[11px] font-semibold text-silver">Lembur (1 AP, sekali per tahun)</p>
            <div className="mt-1 flex flex-wrap gap-1">
              {formatEffectSummary(careerLemburEffects(current)).map((line) => (
                <span key={line} className="pixel-pill border-magenta/50 bg-magenta/10 text-rose">
                  {line}
                </span>
              ))}
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-steel">{current.bonusTeks}</p>
            {!overtimeDone && overtimeLock && <p className="mt-1 text-[10px] font-semibold text-rose/90">{overtimeLock}</p>}
            <button
              type="button"
              className="btn-primary mt-2 !px-3 !py-1.5 !text-xs"
              disabled={overtimeLock !== null}
              title={overtimeLock ?? `Ambil lembur ${current.name} (1 AP)`}
              onClick={onOvertime}
            >
              <Icon name="bolt" size={13} /> Ambil Lembur · 1 AP
            </button>
          </div>
        </section>
      ) : (
        <p className="mt-3 rounded-[10px] border border-dashed border-amethyst/50 bg-night/40 px-3 py-2.5 text-[11px] leading-relaxed text-steel">
          Belum ada karier aktif. Pilih salah satu karier di bawah yang syaratnya sudah terpenuhi. Karier bisa diganti kapan
          saja; gaji dihitung dari karier yang aktif saat kamu menekan Akhiri Tahun.
        </p>
      )}

      <p className="section-label mb-1.5 mt-4">Daftar Karier</p>
      <ul className="space-y-2">
        {CAREERS.map((def) => {
          const lock = careerLockReason(state, def.id);
          const isCurrent = state.actions.careerId === def.id;
          const checklist = careerSyaratChecklist(state, def);
          return (
            <li key={def.id} className={`panel-soft px-3 py-2.5 ${isCurrent ? '!border-gold/60' : ''}`}>
              <div className="flex items-start gap-2.5">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[3px] border border-amethyst/60 bg-night/70 text-gold">
                  <Icon name={def.icon as IconName} size={18} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="text-[13px] font-bold leading-tight text-silver">{def.name}</p>
                    {isCurrent && (
                      <span className="pixel-pill border-gold/60 bg-gold/10 text-gold">
                        <Icon name="check" size={10} /> Sedang dijalani
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-steel">{def.deskripsi}</p>
                  <div className="mt-1 flex flex-wrap gap-1">
                    <span className="pixel-pill border-magenta/50 bg-magenta/10 text-rose">
                      {careerSalary(def, state.character.level)} Yul / tahun
                    </span>
                    <span className="pixel-pill border-amethyst bg-night text-steel">
                      {def.gajiDasar} + {def.gajiPerLevel} / level
                    </span>
                  </div>
                  {checklist.length > 0 && (
                    <ul className="mt-1.5 flex flex-wrap gap-1">
                      {checklist.map((item) => (
                        <li
                          key={item.label}
                          className={`inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10px] font-semibold ${
                            item.met
                              ? 'border-[#7ff0bd]/50 bg-[#7ff0bd]/10 text-[#c5f0dc]'
                              : 'border-amethyst/60 bg-night/60 text-steel'
                          }`}
                        >
                          <Icon name={item.met ? 'check' : 'lock'} size={10} /> {item.label}
                        </li>
                      ))}
                    </ul>
                  )}
                  {lock && !isCurrent && <p className="mt-1 text-[10px] font-semibold text-rose/90">{lock}</p>}
                  <div className="mt-1.5">
                    <button
                      type="button"
                      className={isCurrent ? 'btn-soft !px-3 !py-1.5 !text-xs' : 'btn-primary !px-3 !py-1.5 !text-xs'}
                      disabled={lock !== null}
                      title={lock ?? (isCurrent ? `Kamu sudah menjalani karier ${def.name}` : `Jalani karier ${def.name}`)}
                      onClick={() => onChoose(def)}
                    >
                      <Icon name="swords" size={12} /> {isCurrent ? 'Sedang dijalani' : state.actions.careerId ? 'Pindah ke karier ini' : 'Jalani karier ini'}
                    </button>
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <div aria-live="polite" className="mt-3 min-h-[1.25rem]">
        {toast && (
          <p className="anim-rise rounded-[3px] border-2 border-magenta/70 bg-grape px-3 py-2 text-xs font-semibold text-rose">
            <Icon name="check" size={13} className="me-1 inline text-magenta" />
            {toast}
          </p>
        )}
      </div>

      <p className="mt-2 text-[11px] leading-relaxed text-steel">
        <Icon name="info" size={12} className="me-1 inline text-gold" />
        Gaji dibayarkan otomatis setiap kali kamu menekan Akhiri Tahun. Lembur memakai 1 AP dan hanya bisa diambil sekali per
        tahun; berganti karier tidak menghapus jatah lembur yang sudah dipakai.
      </p>
    </Modal>
  );
}
