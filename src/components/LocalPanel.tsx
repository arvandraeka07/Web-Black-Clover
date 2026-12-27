import { getKingdom, getLocation, getSquad } from '../data';
import { activityLockReason, ACTIVITY_CATEGORY_LABELS, missionLockReason } from '../game/actions';
import {
  DANGER_LABELS,
  DANGER_TINT,
  currentLocationDef,
  localActivities,
  localMissions,
  locationBonusLabels,
  locationName,
  travelLockReason,
} from '../game/travel';
import { formatEffectSummary } from '../game/progression';
import { rankName } from '../game/ranks';
import { bendaKey, buildingKey, locationBackgroundKey, locationScene, npcIdleSprite } from '../art/assets';
import { describeWargaEffects, wargaForLocation, wargaLockReason, wargaMetThisYear } from '../game/warga';
import { useGame } from '../state/GameContext';
import type { PanelKey } from './Sidebar';
import { Icon, type IconName } from './Icon';
import { NpcPortraitImage, PixelImage, UiIcon } from './PixelIcon';
import { PixelSprite } from '../art/PixelSprite';
import { Modal } from './Modal';
import { MonthlyEventCard } from './MonthlyEventCard';

export interface LocalPanelProps {
  onClose: () => void;
  inline?: boolean;
  /** Buka panel lain (mis. Peta Dunia) dari dalam panel ini. */
  onNavigate?: (panel: PanelKey) => void;
}

const CATEGORY_ICON: Record<string, IconName> = {
  latihan: 'bolt',
  pekerjaan: 'coin',
  istirahat: 'moon',
  belajar: 'bookOpen',
};

const CATEGORY_LABEL: Record<string, string> = ACTIVITY_CATEGORY_LABELS;

/** Panel Local: tempat pemain sekarang, misi khusus tempat ini, aktivitas lokal, dan bonus tempat. */
export function LocalPanel({ onClose, inline = false, onNavigate }: LocalPanelProps) {
  const { state, dispatch, play, settings } = useGame();
  if (!state) return null;

  const def = currentLocationDef(state);
  const kingdom = getKingdom(def.kingdom);
  const squad = state.character.squad ? getSquad(state.character.squad) : undefined;
  const missions = localMissions(def);
  const activities = localActivities(def);
  const bonus = locationBonusLabels(def);
  const heroImg = def.bahaya === 'tinggi' ? 'skull' : def.bahaya === 'sedang' ? 'alert' : 'home';
  const scene = locationScene(def.id);
  const lokasiBg = locationBackgroundKey(def.id);
  const warga = wargaForLocation(def.id);

  const travelTo = (id: string) => {
    if (travelLockReason(state, id)) return;
    dispatch({ type: 'TRAVEL', locationId: id });
    play('confirm');
  };

  /** Tempat lain yang pernah dikunjungi, untuk pintasan perjalanan cepat. */
  const quickTravel = (state.world.visitedLocations ?? [])
    .filter((id) => id !== def.id && getLocation(id))
    .slice(0, 6);

  return (
    <Modal
      inline={inline}
      title="Local"
      subtitle={`${def.name}${def.realm ? ` · ${def.realm}` : ''} — ${kingdom?.name ?? def.kingdom}`}
      icon="footprints"
      onClose={onClose}
      size="lg"
    >
      {/* Peristiwa yang menunggu jawaban (termasuk encounter perjalanan setelah tiba di lokasi baru) */}
      <div className="mb-3 first:mt-0 empty:hidden">
        <MonthlyEventCard />
      </div>

      {/* Kepala tempat */}
      <div className="panel-gold overflow-hidden">
        <div className="flex items-start gap-3 px-3 py-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[6px] border-2 border-parchdark bg-night/70 text-gold">
            <Icon name={def.ikon as IconName} size={20} />
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="font-display text-2xl leading-tight text-gold">{def.name}</h3>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-steel">
              {kingdom?.name ?? def.kingdom}
              {def.realm ? ` · ${def.realm}` : ''}
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-silver/90">{def.deskripsi}</p>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <span className={`rounded-[4px] border px-1.5 py-0.5 text-[10px] font-bold ${DANGER_TINT[def.bahaya]}`}>
                {DANGER_LABELS[def.bahaya]}
              </span>
              {bonus.map((label) => (
                <span
                  key={label}
                  className="rounded-[4px] border border-[#7ff0bd]/50 bg-[#7ff0bd]/10 px-1.5 py-0.5 text-[10px] font-bold text-rose"
                >
                  {label}
                </span>
              ))}
              <span className="rounded-[4px] border border-amethyst/60 bg-night/60 px-1.5 py-0.5 text-[10px] font-semibold text-steel">
                {def.sumber}
              </span>
            </div>
          </div>
          <span className="hidden shrink-0 text-gold/40 sm:block">
            <Icon name={heroImg} size={34} />
          </span>
        </div>
        {/* Latar lokasi pixel-art (backgrounds/lokasi/{id}.png); tidak tampil bila berkas tidak ada */}
        {lokasiBg && (
          <div className="border-t border-parchdark/60 bg-[#0b1c18] p-1.5">
            <PixelImage
              assetKey={lokasiBg}
              size={120}
              alt={`Latar ${def.name}`}
              style={{ width: '100%', height: 120, objectFit: 'cover', borderRadius: 3 }}
            />
          </div>
        )}
        {/* Suasana tempat: bangunan & benda pixel-art (public/pixel-assets/bangunan & benda) */}
        <div className="flex flex-wrap items-end gap-2 border-t border-parchdark/60 bg-[#0b1c18] px-3 py-2" aria-hidden="true">
          <PixelImage assetKey={buildingKey(scene.building)} size={56} alt="" style={{ objectFit: 'contain' }} />
          {scene.objects.map((obj) => (
            <PixelImage key={obj} assetKey={bendaKey(obj)} size={34} alt="" style={{ objectFit: 'contain' }} />
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2 border-t border-parchdark/60 bg-night/60 px-3 py-2">
          <span className="chip">
            <UiIcon name="time" size={12} fallbackIcon="clock" className="text-gold" /> Tahun {state.actions.year}
          </span>
          <span className="chip">
            <Icon name="bolt" size={12} className="text-gold" /> {state.actions.ap}/{state.actions.apMax} AP
          </span>
          <span className="chip">
            <Icon name="flag" size={12} className="text-gold" /> {squad?.name ?? 'Belum ada pasukan'}
          </span>
          {onNavigate && (
            <button
              type="button"
              className="btn-soft ms-auto !px-2.5 !py-1 !text-[11px]"
              onClick={() => {
                play('click');
                onNavigate('kingdom');
              }}
            >
              <Icon name="compass" size={13} /> Buka Peta Dunia
            </button>
          )}
        </div>
      </div>

      {/* Warga sekitar (NPC per peran: potret & idle pixel-art) */}
      {warga.length > 0 && (
        <div className="mt-3">
          <p className="section-label mb-1.5">Warga di Tempat Ini</p>
          <ul className="grid gap-2 sm:grid-cols-2">
            {warga.map((w) => {
              const lock = wargaLockReason(state, w.role);
              const met = wargaMetThisYear(state, w.role);
              const idle = npcIdleSprite(w.role);
              return (
                <li key={w.role} className="panel-soft flex items-start gap-2.5 px-3 py-2.5">
                  <span className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-[4px] border border-amethyst/50 bg-night/60">
                    <NpcPortraitImage role={w.role} size={40} fallback={<Icon name="user" size={18} />} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1">
                      <p className="text-[13px] font-bold leading-tight text-silver">{w.name}</p>
                      <span className="rounded-full border border-amethyst/60 bg-night/60 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-steel">
                        {w.title}
                      </span>
                      {met && (
                        <span className="rounded-full border border-gold/50 bg-gold/10 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-gold">
                          Sudah ditemui
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-steel">{w.deskripsi}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-1">
                      {describeWargaEffects(w).map((line) => (
                        <span key={line} className="rounded-full border border-magenta/45 bg-night/70 px-1.5 py-0.5 text-[10px] font-semibold text-rose">
                          {line}
                        </span>
                      ))}
                      {idle && <PixelSprite sprite={idle} scale={1} loop playKey={`warga-${w.role}`} label={`NPC ${w.name}`} />}
                    </div>
                    {lock && <p className="mt-1 text-[10px] font-semibold text-rose/90">{lock}</p>}
                    <button
                      type="button"
                      className="btn-soft mt-1.5 !px-2.5 !py-1 !text-[11px]"
                      disabled={lock !== null}
                      title={lock ?? `Temui ${w.name} (1 AP)`}
                      onClick={() => {
                        dispatch({ type: 'MEET_WARGA', role: w.role });
                        play('confirm');
                      }}
                    >
                      <Icon name="user" size={12} /> Temui · 1 AP
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {/* Misi lokal */}
      <div className="mt-3">
        <p className="section-label mb-1.5">Misi di Tempat Ini</p>
        {missions.length === 0 ? (
          <p className="rounded-[10px] border border-dashed border-amethyst/50 bg-night/40 px-3 py-2.5 text-[11px] leading-relaxed text-steel">
            Tidak ada misi khusus di {def.name}. Cari tempat lain di Peta Dunia, atau jalankan aktivitas lokal di bawah.
          </p>
        ) : (
          <ul className="space-y-2">
            {missions.map((mission) => {
              const lock = missionLockReason(state, mission.id);
              const rewards = formatEffectSummary(mission.effects);
              return (
                <li key={mission.id} className="panel-soft flex flex-wrap items-start gap-2.5 px-3 py-2.5 sm:flex-nowrap">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[6px] border border-amethyst/50 bg-night/60 text-gold">
                    {mission.icon === 'swords' ? (
                      <UiIcon name="attack" size={15} fallbackIcon="swords" />
                    ) : (
                      <Icon name={mission.icon as IconName} size={15} />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="text-[13px] font-bold text-silver">{mission.name}</p>
                      <span className="rounded-[4px] border border-amethyst/60 bg-night/60 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-steel">
                        {rankName(mission.minRank)}
                      </span>
                      <span className="rounded-[4px] border border-gold/50 bg-gold/10 px-1.5 py-0.5 text-[9px] font-bold text-gold">
                        {mission.apCost} AP
                      </span>
                      {mission.lethal && (
                        <span className="inline-flex items-center gap-1 rounded-[4px] border border-blood/70 bg-blood/20 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-rose">
                          <Icon name="skull" size={9} /> Mematikan
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-steel">{mission.description}</p>
                    {mission.lethal && (
                      <p className="mt-1 rounded-[3px] border border-blood/60 bg-blood/10 px-2 py-1 text-[10px] font-semibold leading-relaxed text-rose">
                        Peringatan: pertarungan mematikan.{' '}
                        {settings.deathRisk === 'safe'
                          ? 'Mode Aman aktif — kalah hanya membuat pingsan.'
                          : 'Kalah berarti gugur (matikan di Pengaturan → Mode Aman untuk menonaktifkan permadeath).'}
                      </p>
                    )}
                    {rewards.length > 0 && (
                      <div className="mt-1 flex flex-wrap gap-1">
                        {rewards.map((line) => (
                          <span
                            key={line}
                            className="rounded-full border border-magenta/45 bg-night/70 px-1.5 py-0.5 text-[10px] font-semibold text-rose"
                          >
                            {line}
                          </span>
                        ))}
                      </div>
                    )}
                    {lock && <p className="mt-1 text-[10px] font-semibold text-rose/90">{lock}</p>}
                  </div>
                  <button
                    type="button"
                    className="btn-primary w-full shrink-0 !px-3 !py-1.5 !text-xs sm:w-auto"
                    disabled={lock !== null}
                    title={lock ?? `Jalankan ${mission.name} (${mission.apCost} AP)`}
                    onClick={() => {
                      dispatch({ type: 'DO_MISSION', missionId: mission.id });
                      play('levelup');
                    }}
                  >
                    {mission.lethal ? (
                      <Icon name="skull" size={13} />
                    ) : (
                      <UiIcon name="attack" size={13} fallbackIcon="swords" />
                    )}{' '}
                    {mission.lethal ? 'Masuk Pertarungan' : 'Jalankan'}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Aktivitas lokal */}
      <div className="mt-3">
        <p className="section-label mb-1.5">Aktivitas di Tempat Ini</p>
        {activities.length === 0 ? (
          <p className="rounded-[10px] border border-dashed border-amethyst/50 bg-night/40 px-3 py-2.5 text-[11px] leading-relaxed text-steel">
            Tempat ini tidak punya aktivitas khusus. Semua aktivitas dasar tetap tersedia di panel Actions.
          </p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {activities.map((activity) => {
              const lock = activityLockReason(state, activity.id);
              const rewards = formatEffectSummary(activity.effects);
              return (
                <div key={activity.id} className="panel-soft px-3 py-2.5">
                  <div className="flex items-start gap-2">
                    <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-[6px] border border-amethyst/50 bg-night/60 text-gold">
                      <Icon name={CATEGORY_ICON[activity.category] ?? 'bolt'} size={14} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-bold leading-tight text-silver">{activity.name}</p>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-steel">
                        {CATEGORY_LABEL[activity.category] ?? activity.category} · 1 AP
                      </p>
                    </div>
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-steel">{activity.description}</p>
                  {rewards.length > 0 && (
                    <div className="mt-1 flex flex-wrap gap-1">
                      {rewards.map((line) => (
                        <span
                          key={line}
                          className="rounded-full border border-magenta/45 bg-night/70 px-1.5 py-0.5 text-[10px] font-semibold text-rose"
                        >
                          {line}
                        </span>
                      ))}
                    </div>
                  )}
                  {lock && <p className="mt-1 text-[10px] font-semibold text-rose/90">{lock}</p>}
                  <button
                    type="button"
                    className="btn-soft mt-2 w-full !px-3 !py-1.5 !text-xs"
                    disabled={lock !== null}
                    title={lock ?? `Lakukan ${activity.name} (1 AP)`}
                    onClick={() => {
                      dispatch({ type: 'DO_ACTIVITY', activityId: activity.id });
                      play('confirm');
                    }}
                  >
                    <Icon name="play" size={12} /> Lakukan
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Pintasan perjalanan cepat */}
      <div className="mt-3">
        <p className="section-label mb-1.5">Perjalanan Cepat</p>
        <div className="flex flex-wrap gap-1.5">
          {quickTravel.map((id) => {
            const lock = travelLockReason(state, id);
            const target = getLocation(id);
            return (
              <button
                key={id}
                type="button"
                className="btn-soft !px-2.5 !py-1 !text-[11px]"
                disabled={lock !== null}
                title={lock ?? `Perjalanan ke ${target?.name ?? id}`}
                onClick={() => travelTo(id)}
              >
                <Icon name="footprints" size={12} /> {locationName(id)}
              </button>
            );
          })}
          {quickTravel.length === 0 && (
            <p className="text-[11px] text-steel">
              Belum ada tempat lain yang dikunjungi. Buka Peta Dunia untuk perjalanan pertama.
            </p>
          )}
        </div>
      </div>

      <p className="mt-3 text-[11px] leading-relaxed text-steel">
        <Icon name="info" size={12} className="me-1 inline text-gold" />
        Perjalanan di dalam kerajaan yang sama tidak memakai AP, tetapi selalu memakai Yul. Menyeberang kerajaan memakai
        AP tambahan.
      </p>
    </Modal>
  );
}
