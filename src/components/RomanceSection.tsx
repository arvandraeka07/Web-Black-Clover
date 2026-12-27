import { useMemo, useState } from 'react';
import {
  COURTSHIP_AP_COST,
  MAX_CHILDREN,
  MARRY_AP_COST,
  ROMANCE_MAX,
  TRAIN_CHILD_AP_COST,
  childBonusLabel,
  childNameError,
  childTrainLockReason,
  courtshipLockReason,
  courtshipOf,
  marriageLockReason,
  partnerAttitude,
  partnerList,
  partnerLockReason,
  romancePartner,
  trainPreview,
} from '../game/romance';
import { locationName } from '../game/travel';
import { useGame } from '../state/GameContext';
import type { PartnerDef } from '../types/game';
import { Icon, type IconName } from './Icon';

interface MeterProps {
  label: string;
  value: number;
  max: number;
}

function Meter({ label, value, max }: MeterProps) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div>
      <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-steel">
        <span>{label}</span>
        <span className="tabular-nums text-silver">
          {value}/{max}
        </span>
      </div>
      <div className="mt-0.5 h-1.5 overflow-hidden rounded-full bg-night/80">
        <div className="h-full rounded-full bg-gradient-to-r from-rose to-magenta" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

/** Bagian Romansa pada panel Relationships: kandidat pasangan, pendekatan, dan lamaran. */
export function RomanceSection() {
  const { state, dispatch, play } = useGame();
  const candidates = useMemo(() => partnerList(), []);
  if (!state) return null;
  const partner = romancePartner(state);
  const atLocation = state.world.locationId;

  const act = (fn: () => void) => {
    fn();
    play('confirm');
  };

  return (
    <div className="mt-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="section-label">Romansa</p>
        <span className="chip">
          <Icon name="heart" size={12} className="text-rose" /> {state.actions.ap}/{state.actions.apMax} AP
        </span>
      </div>

      {partner ? (
        <div className="panel-soft mt-2 px-3 py-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-[13px] font-bold text-silver">{partner.name}</p>
            <span className="rounded-full border border-rose/50 bg-rose/10 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-rose">
              {state.romance.marriedYear ? 'Menikah' : 'Pasangan'}
            </span>
            <span className="text-[10px] text-steel">{partner.peran}</span>
          </div>
          <p className="mt-1 text-[11px] italic leading-relaxed text-rose/90">“{partner.kutipan}”</p>
          {!state.romance.marriedYear && (
            <div className="mt-2">
              <button
                type="button"
                className="btn-primary !px-3 !py-1.5 !text-xs"
                disabled={marriageLockReason(state) !== null}
                title={marriageLockReason(state) ?? `Menikah (${MARRY_AP_COST} AP)`}
                onClick={() => act(() => dispatch({ type: 'MARRY_PARTNER' }))}
              >
                <Icon name="heart" size={13} /> Menikah ({MARRY_AP_COST} AP)
              </button>
              {marriageLockReason(state) && (
                <p className="mt-1 text-[10px] font-semibold text-rose/90">{marriageLockReason(state)}</p>
              )}
            </div>
          )}
        </div>
      ) : (
        <p className="mt-1 text-[11px] leading-relaxed text-steel">
          Belum ada pasangan. Dekati salah satu kandidat di lokasinya, lalu resmikan hubungan setelah kedekatan dan
          kepercayaan cukup.
        </p>
      )}

      <ul className="mt-2 space-y-2">
        {candidates.map((def: PartnerDef) => {
          const entry = courtshipOf(state, def.id);
          const attitude = partnerAttitude(state, def);
          const courtLock = courtshipLockReason(state, def.id);
          const chooseLock = partnerLockReason(state, def.id);
          const here = def.lokasi.includes(atLocation);
          const icon = def.icon as IconName;
          return (
            <li key={def.id} className="panel-soft px-3 py-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full border border-amethyst/60 bg-night/70 ${def.warna}`}>
                  <Icon name={icon} size={15} />
                </span>
                <p className="text-[13px] font-bold leading-tight text-silver">{def.name}</p>
                <span className="rounded-full border border-amethyst bg-night px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-steel">
                  {def.peran}
                </span>
                {here && (
                  <span className="rounded-full border border-leaf/50 bg-leaf/10 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-leaf">
                    Di sini
                  </span>
                )}
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-steel">{def.deskripsi}</p>
              <p className="mt-1 text-[11px] italic leading-relaxed text-rose/80">“{def.kutipan}”</p>

              {entry.met && (
                <div className="mt-1.5 grid gap-1 sm:grid-cols-2">
                  <Meter label="Kedekatan" value={entry.affinity} max={ROMANCE_MAX} />
                  <Meter label="Kepercayaan" value={entry.trust} max={ROMANCE_MAX} />
                </div>
              )}

              <div className="mt-1 flex flex-wrap gap-1">
                {attitude.suka.map((tag) => (
                  <span key={tag} className="rounded-full border border-leaf/40 bg-leaf/10 px-1.5 py-0.5 text-[10px] font-semibold text-leaf">
                    cocok: {tag.replace(/^(sifat|asal|pasukan):/, '')}
                  </span>
                ))}
                {attitude.tidakSuka.map((tag) => (
                  <span key={tag} className="rounded-full border border-blood/40 bg-blood/10 px-1.5 py-0.5 text-[10px] font-semibold text-blood">
                    kurang cocok: {tag.replace(/^(sifat|asal|pasukan):/, '')}
                  </span>
                ))}
                <span className="rounded-full border border-amethyst/40 bg-night/70 px-1.5 py-0.5 text-[10px] font-semibold text-steel">
                  {def.lokasi.map(locationName).join(', ')}
                </span>
              </div>

              <div className="mt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  className="btn-soft !px-2.5 !py-1 !text-[11px]"
                  disabled={courtLock !== null}
                  title={courtLock ?? `Dekati ${def.name} (${COURTSHIP_AP_COST} AP)`}
                  onClick={() => act(() => dispatch({ type: 'COURT_PARTNER', partnerId: def.id }))}
                >
                  <Icon name="heart" size={12} /> Dekati ({COURTSHIP_AP_COST} AP)
                </button>
                <button
                  type="button"
                  className="btn-primary !px-2.5 !py-1 !text-[11px]"
                  disabled={chooseLock !== null}
                  title={chooseLock ?? `Jadikan ${def.name} pasangan`}
                  onClick={() => act(() => dispatch({ type: 'CHOOSE_PARTNER', partnerId: def.id }))}
                >
                  <Icon name="sparkles" size={12} /> Resmikan
                </button>
              </div>
              {state.romance?.partnerId !== def.id && (courtLock || chooseLock) && (
                <p className="mt-1 text-[10px] font-semibold text-steel">{chooseLock ?? courtLock}</p>
              )}
            </li>
          );
        })}
      </ul>
      <p className="mt-2 text-[11px] leading-relaxed text-steel">
        <Icon name="info" size={12} className="me-1 inline text-gold" />
        Satu kunjungan per kandidat per tahun. Kedekatan naik bila sifat/asalmu cocok dengan kesukaannya. Keluarga
        (pernikahan &amp; anak) diatur di panel Lineage.
      </p>
    </div>
  );
}

/** Bagian keluarga pada panel Lineage: pasangan, anak, latihan, dan pohon keluarga. */
export function FamilySection() {
  const { state, dispatch, play } = useGame();
  const [name, setName] = useState('');
  if (!state) return null;
  const partner = romancePartner(state);
  const romance = state.romance;
  const children = romance?.children ?? [];
  const married = Boolean(romance?.marriedYear);
  const lock = childNameError(name);

  const onBirth = () => {
    if (lock) return;
    dispatch({ type: 'HAVE_CHILD', name: name.trim() || undefined });
    play('confirm');
    setName('');
  };

  return (
    <div className="mt-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="section-label">Keluarga</p>
        <span className="chip">
          <Icon name="heart" size={12} className="text-rose" /> {children.length}/{MAX_CHILDREN} anak
        </span>
      </div>

      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        <div className="panel-soft px-3 py-2.5">
          <p className="text-[10px] font-bold uppercase tracking-wider text-steel">Pasangan</p>
          <p className="mt-0.5 text-sm text-silver">{partner?.name ?? 'Belum ada'}</p>
          <p className="mt-0.5 text-[11px] leading-relaxed text-steel">
            {partner
              ? `${partner.peran}${married ? ' · sudah menikah' : ' · belum menikah'}`
              : 'Dekati kandidat di panel Relationships untuk memulai.'}
          </p>
        </div>
        <div className="panel-soft px-3 py-2.5">
          <p className="text-[10px] font-bold uppercase tracking-wider text-steel">Status Keluarga</p>
          <p className="mt-0.5 text-sm text-silver">
            {married ? 'Suami-istri' : partner ? 'Pasangan' : 'Lajang'}
          </p>
          <p className="mt-0.5 text-[11px] leading-relaxed text-steel">
            {married
              ? 'Tiap tahun keluarga memberi tambahan kebahagiaan dan sedikit EXP.'
              : 'Menikah membuka kemungkinan punya anak.'}
          </p>
        </div>
      </div>

      {married && (
        <div className="panel-soft mt-2 px-3 py-2.5">
          <p className="text-[10px] font-bold uppercase tracking-wider text-steel">Anak Baru</p>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={name}
              maxLength={16}
              placeholder="Nama anak (opsional)"
              aria-label="Nama anak"
              onChange={(e) => setName(e.target.value)}
              className="min-w-0 flex-1 rounded-lg border border-amethyst bg-night px-2 py-1.5 text-[12px] text-silver placeholder:text-steel/70"
            />
            <button
              type="button"
              className="btn-primary !px-3 !py-1.5 !text-xs"
              onClick={onBirth}
              disabled={Boolean(lock)}
              title={lock ?? 'Lahirkan anak (1 AP)'}
            >
              <Icon name="plus" size={13} /> Lahirkan
            </button>
          </div>
          {lock && <p className="mt-1 text-[10px] font-semibold text-blood">{lock}</p>}
          {children.length >= MAX_CHILDREN && (
            <p className="mt-1 text-[10px] font-semibold text-steel">Batas {MAX_CHILDREN} anak sudah tercapai.</p>
          )}
        </div>
      )}

      {children.length > 0 ? (
        <ul className="mt-2 space-y-2">
          {children.map((child, index) => {
            const trainLock = childTrainLockReason(state, index);
            return (
              <li key={child.id} className="panel-soft px-3 py-2.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-gold/50 bg-gold/10 text-gold">
                    <Icon name="user" size={15} />
                  </span>
                  <p className="text-[13px] font-bold leading-tight text-silver">{child.name}</p>
                  <span className="rounded-full border border-amethyst bg-night px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-steel">
                    lahir Tahun {child.bornYear}
                  </span>
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-steel">{child.sifat} · {child.warisan}</p>
                <div className="mt-1 flex flex-wrap gap-1">
                  {trainPreview(child.bonus).map((line) => (
                    <span key={line} className="rounded-full border border-gold/40 bg-gold/10 px-1.5 py-0.5 text-[10px] font-semibold text-gold">
                      {line}
                    </span>
                  ))}
                  <span className="rounded-full border border-amethyst/40 bg-night/70 px-1.5 py-0.5 text-[10px] font-semibold text-steel">
                    latihan {child.latihan}
                  </span>
                </div>
                <div className="mt-2">
                  <button
                    type="button"
                    className="btn-soft !px-2.5 !py-1 !text-[11px]"
                    disabled={trainLock !== null}
                    title={trainLock ?? `Latih ${child.name} (${TRAIN_CHILD_AP_COST} AP)`}
                    onClick={() => {
                      dispatch({ type: 'TRAIN_CHILD', childIndex: index });
                      play('confirm');
                    }}
                  >
                    <Icon name="swords" size={12} /> Latih ({TRAIN_CHILD_AP_COST} AP)
                  </button>
                  {trainLock && <p className="mt-1 text-[10px] font-semibold text-steel">{trainLock}</p>}
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-2 rounded-xl border border-amethyst/40 bg-night/50 px-3 py-2 text-[11px] leading-relaxed text-steel">
          <Icon name="info" size={12} className="me-1 inline text-gold" />
          Belum ada anak. Setelah menikah, kamu bisa memberi nama dan melatih anak; warisan mereka dibawa ke generasi
          berikutnya.
        </p>
      )}

      <div className="panel-soft mt-3 px-3 py-2.5">
        <p className="section-label mb-2">Pohon Keluarga</p>
        <div className="flex flex-col items-center gap-1 text-center">
          <span className="rounded-full border border-gold/50 bg-gold/10 px-2.5 py-1 text-[11px] font-bold text-gold">
            {state.character.name}
          </span>
          <span className="h-3 w-px bg-amethyst/70" aria-hidden />
          {partner ? (
            <span className="rounded-full border border-rose/50 bg-rose/10 px-2.5 py-1 text-[11px] font-bold text-rose">
              {partner.name}
            </span>
          ) : (
            <span className="rounded-full border border-dashed border-amethyst/60 px-2.5 py-1 text-[11px] text-steel">
              belum ada pasangan
            </span>
          )}
          <span className="h-3 w-px bg-amethyst/70" aria-hidden />
          {children.length > 0 ? (
            <div className="flex flex-wrap justify-center gap-1.5">
              {children.map((child) => (
                <span
                  key={child.id}
                  className="rounded-full border border-leaf/50 bg-leaf/10 px-2.5 py-1 text-[11px] font-bold text-leaf"
                >
                  {child.name}
                </span>
              ))}
            </div>
          ) : (
            <span className="rounded-full border border-dashed border-amethyst/60 px-2.5 py-1 text-[11px] text-steel">
              belum ada anak
            </span>
          )}
        </div>
        {children.length > 0 && (
          <p className="mt-2 text-center text-[10px] text-steel">
            Total warisan anak: {childBonusLabel(
              children.reduce(
                (acc, c) => ({
                  maxHp: acc.maxHp + c.bonus.maxHp,
                  maxMana: acc.maxMana + c.bonus.maxMana,
                  magicPower: acc.magicPower + c.bonus.magicPower,
                  luck: acc.luck + c.bonus.luck,
                }),
                { maxHp: 0, maxMana: 0, magicPower: 0, luck: 0 },
              ),
            )}
          </p>
        )}
      </div>
    </div>
  );
}
