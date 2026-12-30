import { useEffect, useState } from 'react';
import { PARTY_COMPANIONS, SPIRITS } from '../data';
import {
  PARTY_ASSIST_KIND_LABELS,
  companionLockReason,
  companionUnlocked,
  describePartyBonus,
  hasSpiritContract,
  partyAssists,
  partyBonus,
  spiritLockReason,
  spiritUnlocked,
} from '../game/party';
import { useGame } from '../state/GameContext';
import type { PartyCompanionDef, SpiritDef } from '../types/game';
import { Icon, type IconName } from './Icon';
import { Modal } from './Modal';

export interface PartyPanelProps {
  onClose: () => void;
  inline?: boolean;
}

/** Panel Party & Roh (Tahap 36 / v30): pilih rekan seperjuangan dan ikat kontrak roh/iblis. */
export function PartyPanel({ onClose, inline = false }: PartyPanelProps) {
  const { state, dispatch, play } = useGame();
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(t);
  }, [toast]);

  if (!state) return null;
  const activeBonus = partyBonus(state);
  const bonusLines = describePartyBonus(activeBonus);
  const assists = partyAssists(state);
  const activeCompanionId = state.party.companion;
  const activeSpiritId = state.party.activeSpirit;

  const onToggleCompanion = (def: PartyCompanionDef) => {
    if (activeCompanionId === def.id) {
      dispatch({ type: 'PARTY_SET_COMPANION', companionId: null });
      play('click');
      setToast(`${def.name} beristirahat dari barisan.`);
      return;
    }
    if (!companionUnlocked(state, def)) return;
    dispatch({ type: 'PARTY_SET_COMPANION', companionId: def.id });
    play('click');
    setToast(`${def.name} bergabung sebagai rekan aktif. Bantuan ${def.bantuan.name} siap dipakai sekali per pertarungan.`);
  };

  const onContract = (def: SpiritDef) => {
    if (!spiritUnlocked(state, def) || hasSpiritContract(state, def.id)) return;
    dispatch({ type: 'SPIRIT_CONTRACT', spiritId: def.id });
    play('magic');
    setToast(`Kontrak dengan ${def.name} (${def.title}) terjalin!`);
  };

  const onToggleSpirit = (def: SpiritDef) => {
    if (activeSpiritId === def.id) {
      dispatch({ type: 'SPIRIT_SET_ACTIVE', spiritId: null });
      play('click');
      setToast(`${def.name} diistirahatkan.`);
      return;
    }
    if (!hasSpiritContract(state, def.id)) return;
    dispatch({ type: 'SPIRIT_SET_ACTIVE', spiritId: def.id });
    play('click');
    setToast(`${def.name} kini menemani pertarunganmu.`);
  };

  return (
    <Modal
      inline={inline}
      title="Party & Roh"
      subtitle="Rekan seperjuangan dan roh/iblis — bonus stat serta bantuan sekali per pertarungan"
      icon="user"
      onClose={onClose}
      size="md"
    >
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="stat-tile">
          <p className="text-[10px] uppercase tracking-wider text-steel">Rekan Aktif</p>
          <p className="truncate font-display text-base font-bold text-gold sm:text-lg">
            {activeCompanionId ? PARTY_COMPANIONS.find((c) => c.id === activeCompanionId)?.name ?? '—' : '—'}
          </p>
        </div>
        <div className="stat-tile">
          <p className="text-[10px] uppercase tracking-wider text-steel">Roh Aktif</p>
          <p className="truncate font-display text-base font-bold text-magenta sm:text-lg">
            {activeSpiritId ? SPIRITS.find((s) => s.id === activeSpiritId)?.name ?? '—' : '—'}
          </p>
        </div>
        <div className="stat-tile">
          <p className="text-[10px] uppercase tracking-wider text-steel">Kontrak</p>
          <p className="font-display text-base font-bold text-silver sm:text-lg">
            {state.party.spirits.length}/{SPIRITS.length}
          </p>
        </div>
      </div>

      {bonusLines.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {bonusLines.map((line) => (
            <span key={line} className="pixel-pill border-[#7ff0bd]/50 bg-[#7ff0bd]/10 text-[#c5f0dc]">
              {line}
            </span>
          ))}
        </div>
      )}

      <p className="section-label mb-1.5 mt-3">Rekan Seperjuangan</p>
      <ul className="space-y-2">
        {PARTY_COMPANIONS.map((def) => {
          const lock = companionLockReason(state, def);
          const active = activeCompanionId === def.id;
          return (
            <li key={def.id} className="panel-soft flex flex-wrap items-start gap-3 px-3 py-2.5 sm:flex-nowrap sm:items-center">
              <span
                className="grid h-10 w-10 shrink-0 place-items-center rounded-[3px] border-2"
                style={{ borderColor: `${def.warna}80`, backgroundColor: `${def.warna}18`, color: def.warna }}
              >
                <Icon name={def.ikon as IconName} size={21} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <p className="text-[13px] font-bold leading-tight text-silver">{def.name}</p>
                  <span className="pixel-pill border-amethyst bg-night text-steel">{def.unsur}</span>
                  {active && (
                    <span className="pixel-pill border-[#7ff0bd]/60 bg-[#7ff0bd]/10 text-[#7ff0bd]">aktif</span>
                  )}
                </div>
                <p className="text-[10px] font-semibold text-gold/90">{def.title}</p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-steel">{def.kutipan}</p>
                <div className="mt-1 flex flex-wrap gap-1">
                  {describePartyBonus(def.bonus).map((line) => (
                    <span key={line} className="pixel-pill border-magenta/50 bg-magenta/10 text-rose">
                      {line}
                    </span>
                  ))}
                  <span className="pixel-pill border-gold/50 bg-gold/10 text-gold">
                    {PARTY_ASSIST_KIND_LABELS[def.bantuan.kind]}: {def.bantuan.name}
                  </span>
                </div>
                <p className="mt-1 text-[10px] leading-relaxed text-steel">{def.bantuan.deskripsi}</p>
                {lock && <p className="mt-1 text-[10px] font-semibold text-rose/90">{lock}</p>}
              </div>
              <div className="flex w-full shrink-0 justify-end sm:w-auto">
                <button
                  type="button"
                  className={active ? 'btn-soft !px-3 !py-1.5 !text-xs' : 'btn-primary !px-3 !py-1.5 !text-xs'}
                  disabled={!active && lock !== null}
                  title={active ? `Lepas ${def.name}` : lock ?? `Pilih ${def.name} sebagai rekan aktif`}
                  onClick={() => onToggleCompanion(def)}
                >
                  <Icon name={active ? 'close' : 'user'} size={13} /> {active ? 'Lepas' : 'Pilih'}
                </button>
              </div>
            </li>
          );
        })}
      </ul>

      <p className="section-label mb-1.5 mt-3">Roh & Iblis</p>
      <ul className="space-y-2">
        {SPIRITS.map((def) => {
          const lock = spiritLockReason(state, def);
          const contracted = hasSpiritContract(state, def.id);
          const active = activeSpiritId === def.id;
          return (
            <li key={def.id} className="panel-soft flex flex-wrap items-start gap-3 px-3 py-2.5 sm:flex-nowrap sm:items-center">
              <span
                className="grid h-10 w-10 shrink-0 place-items-center rounded-[3px] border-2"
                style={{ borderColor: `${def.warna}80`, backgroundColor: `${def.warna}18`, color: def.warna }}
              >
                <Icon name={def.ikon as IconName} size={21} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <p className="text-[13px] font-bold leading-tight text-silver">{def.name}</p>
                  <span
                    className={`pixel-pill ${
                      def.jenis === 'iblis'
                        ? 'border-rose/60 bg-rose/10 text-rose'
                        : 'border-sky/60 bg-sky/10 text-sky'
                    }`}
                  >
                    {def.jenis === 'iblis' ? 'Iblis' : 'Roh Alam'}
                  </span>
                  {contracted && (
                    <span className="pixel-pill border-[#7ff0bd]/60 bg-[#7ff0bd]/10 text-[#7ff0bd]">terkontrak</span>
                  )}
                  {active && <span className="pixel-pill border-gold/60 bg-gold/10 text-gold">aktif</span>}
                </div>
                <p className="text-[10px] font-semibold text-gold/90">{def.title}</p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-steel">{def.deskripsi}</p>
                <div className="mt-1 flex flex-wrap gap-1">
                  {describePartyBonus(def.bonus).map((line) => (
                    <span key={line} className="pixel-pill border-magenta/50 bg-magenta/10 text-rose">
                      {line}
                    </span>
                  ))}
                  <span className="pixel-pill border-gold/50 bg-gold/10 text-gold">
                    {PARTY_ASSIST_KIND_LABELS[def.bantuan.kind]}: {def.bantuan.name}
                  </span>
                </div>
                <p className="mt-1 text-[10px] leading-relaxed text-steel">{def.bantuan.deskripsi}</p>
                {!contracted && lock && <p className="mt-1 text-[10px] font-semibold text-rose/90">{lock}</p>}
              </div>
              <div className="flex w-full shrink-0 justify-end gap-2 sm:w-auto">
                {!contracted ? (
                  <button
                    type="button"
                    className="btn-primary !px-3 !py-1.5 !text-xs"
                    disabled={lock !== null}
                    title={lock ?? `Ikat kontrak dengan ${def.name}`}
                    onClick={() => onContract(def)}
                  >
                    <Icon name="sparkles" size={13} /> Kontrak
                  </button>
                ) : (
                  <button
                    type="button"
                    className={active ? 'btn-soft !px-3 !py-1.5 !text-xs' : 'btn-primary !px-3 !py-1.5 !text-xs'}
                    title={active ? `Istirahatkan ${def.name}` : `Aktifkan ${def.name}`}
                    onClick={() => onToggleSpirit(def)}
                  >
                    <Icon name={active ? 'close' : 'sparkles'} size={13} /> {active ? 'Istirahat' : 'Aktifkan'}
                  </button>
                )}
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
        Rekan aktif dan roh aktif masing-masing memberi satu bantuan yang bisa dipakai sekali per pertarungan
        {assists.length > 0 ? ` (saat ini: ${assists.map((a) => a.name).join(', ')})` : ''}. Bonus stat berlaku untuk
        pertarungan misi mematikan dan duel ujian.
      </p>
    </Modal>
  );
}
