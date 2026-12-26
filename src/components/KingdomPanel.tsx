import { useState } from 'react';
import { WORLD_KINGDOMS, getKingdom } from '../data';
import {
  DANGER_LABELS,
  DANGER_TINT,
  currentLocationDef,
  gateChecklist,
  hasVisited,
  locationBonusLabels,
  locationsOfKingdom,
  travelApCost,
  travelLockReason,
} from '../game/travel';
import { useGame } from '../state/GameContext';
import type { WorldKingdomDef, WorldLocationDef } from '../types/game';
import { backgroundAssetKey, pixelAssetUrl, worldMapKey } from '../art/assets';
import { GrimoireKingdomArt, PixelImage } from './PixelIcon';
import { Icon, type IconName } from './Icon';
import { Modal } from './Modal';

export interface KingdomPanelProps {
  onClose: () => void;
  inline?: boolean;
}

type Scope = 'dunia' | 'klover' | 'anda';

const SCOPE_LABELS: Record<Scope, string> = {
  dunia: 'Dunia',
  klover: 'Clover',
  anda: 'Anda',
};

/** Kelas warna per kerajaan (Heart memakai `emerald` di data; dipetakan ke rose). */
const KINGDOM_TINT: Record<string, { chip: string; pin: string; ring: string }> = {
  gold: { chip: 'text-gold border-gold/60 bg-gold/10', pin: '#f2c96b', ring: 'border-gold/70' },
  silver: { chip: 'text-silver border-silver/50 bg-silver/10', pin: '#cfd8d4', ring: 'border-silver/60' },
  emerald: { chip: 'text-rose border-rose/60 bg-rose/10', pin: '#7ff0bd', ring: 'border-rose/70' },
  violet: { chip: 'text-violet border-violet/60 bg-violet/10', pin: '#d9a62e', ring: 'border-violet/70' },
};

function tintOf(def: WorldKingdomDef) {
  return KINGDOM_TINT[def.warna] ?? KINGDOM_TINT.gold!;
}

/** Kartu tempat sesuai referensi: nama, kerajaan · wilayah, bahaya, bonus, biaya, tombol Perjalanan. */
function PlaceCard({
  def,
  onTravel,
}: {
  def: WorldLocationDef;
  onTravel: (id: string) => void;
}) {
  const { state } = useGame();
  if (!state) return null;
  const kingdom = getKingdom(def.kingdom);
  const here = state.world.locationId === def.id;
  const lock = travelLockReason(state, def.id);
  const ap = travelApCost(state, def);
  const gate = gateChecklist(state, def);
  const bonus = locationBonusLabels(def);

  return (
    <div className="panel-soft overflow-hidden">
      <div className="flex items-start gap-2.5 border-b border-amethyst/40 bg-night/60 px-3 py-2">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 border-amethyst bg-plum text-gold">
          <Icon name={def.ikon as IconName} size={15} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-[15px] font-bold text-silver">{def.name}</p>
          <p className="truncate text-[11px] text-steel">
            {kingdom?.name ?? def.kingdom}
            {def.realm ? ` · ${def.realm}` : ''}
          </p>
        </div>
        {hasVisited(state, def.id) && (
          <span className="chip !px-1.5 !py-0.5 !text-[9px] !border-rose/50 !text-rose">Dikunjungi</span>
        )}
      </div>

      <div className="space-y-1.5 px-3 py-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className={`rounded-[4px] border px-1.5 py-0.5 text-[10px] font-bold ${DANGER_TINT[def.bahaya]}`}>
            Bahaya: {DANGER_LABELS[def.bahaya]}
          </span>
          {bonus.map((label) => (
            <span key={label} className="rounded-[4px] border border-[#7ff0bd]/50 bg-[#7ff0bd]/10 px-1.5 py-0.5 text-[10px] font-bold text-rose">
              {label}
            </span>
          ))}
          <span className="rounded-[4px] border border-amethyst/60 bg-night/60 px-1.5 py-0.5 text-[10px] font-semibold text-steel">
            {def.sumber}
          </span>
        </div>

        <p className="text-[11px] leading-relaxed text-steel">{def.deskripsi}</p>

        {gate.length > 0 && (
          <ul className="flex flex-wrap gap-1">
            {gate.map((item) => (
              <li
                key={item.label}
                className={`inline-flex items-center gap-1 rounded-[4px] border px-1.5 py-0.5 text-[10px] font-semibold ${
                  item.met ? 'border-[#7ff0bd]/45 bg-[#7ff0bd]/10 text-[#c5f0dc]' : 'border-blood/50 bg-blood/10 text-rose'
                }`}
              >
                <Icon name={item.met ? 'check' : 'lock'} size={10} />
                {item.label}
              </li>
            ))}
          </ul>
        )}

        <div className="flex flex-wrap items-center gap-2 pt-0.5">
          <button
            type="button"
            className={here ? 'btn-soft !px-3 !py-1.5 !text-xs' : 'btn-primary !px-3 !py-1.5 !text-xs'}
            disabled={here || lock !== null}
            title={lock ?? undefined}
            aria-label={`Perjalanan ke ${def.name}`}
            onClick={() => onTravel(def.id)}
          >
            <Icon name={here ? 'home' : 'footprints'} size={13} />
            {here ? 'Kamu di sini' : 'Perjalanan'}
            {!here && (
              <>
                <span className="inline-flex items-center gap-0.5 border-s border-white/30 ps-2 text-[11px] tabular-nums">
                  <Icon name="coin" size={11} /> {def.biaya.yul}
                </span>
                {ap > 0 && (
                  <span className="inline-flex items-center gap-0.5 text-[11px] tabular-nums">
                    <Icon name="bolt" size={11} /> {ap}
                  </span>
                )}
              </>
            )}
          </button>
          {!here && lock && <span className="text-[10px] font-semibold leading-snug text-rose/90">{lock}</span>}
        </div>
      </div>
    </div>
  );
}

function Pin({
  def,
  active,
  visited,
  here,
  onSelect,
}: {
  def: WorldLocationDef;
  active: boolean;
  visited: boolean;
  /** Pin lokasi tempat pemain berada sekarang — selalu menampilkan label. */
  here: boolean;
  onSelect: () => void;
}) {
  const kingdom = getKingdom(def.kingdom);
  const tint = kingdom ? tintOf(kingdom) : KINGDOM_TINT.gold!;
  // Label di atas pin untuk lokasi selatan (y besar) supaya tidak menutupi pin lain.
  const labelAbove = def.peta.y >= 55;
  return (
    <button
      type="button"
      onClick={onSelect}
      className="group absolute -translate-x-1/2 -translate-y-1/2 focus:outline-none"
      style={{ left: `${def.peta.x}%`, top: `${def.peta.y}%` }}
      aria-label={def.name}
      title={def.name}
    >
      <span
        className={`grid h-6 w-6 place-items-center rounded-full border-2 bg-[#07110e] transition-transform sm:h-8 sm:w-8 ${
          active ? 'scale-110' : 'group-hover:scale-105'
        } ${visited ? 'opacity-100' : 'opacity-70'} ${tint.ring} ${here ? 'ring-2 ring-gold/70' : ''}`}
        style={{ boxShadow: active ? `0 0 0 3px ${tint.pin}55, 0 3px 0 #04100d` : '0 3px 0 #04100d' }}
      >
        <Icon name={def.ikon as IconName} size={12} style={{ color: tint.pin }} />
      </span>
      <span
        className={`pointer-events-none absolute left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded border bg-[#04100d]/95 px-1.5 py-0.5 text-[9px] font-semibold leading-none shadow-[0_2px_0_#04100d] transition-opacity ${
          labelAbove ? 'bottom-full mb-1' : 'top-full mt-1'
        } ${here ? 'border-gold/70 text-gold' : 'border-amethyst/60 text-silver'} ${
          active ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100'
        } ${here && !active ? 'sm:opacity-100' : ''}`}
      >
        {def.name}
      </span>
    </button>
  );
}

/** Panel Kingdom / Peta Dunia: peta SVG, pin lokasi, tab cakupan, zoom, dan kartu tempat. */
export function KingdomPanel({ onClose, inline = false }: KingdomPanelProps) {
  const { state, dispatch, play } = useGame();
  const [scope, setScope] = useState<Scope>('dunia');
  const [zoom, setZoom] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  if (!state) return null;
  const here = currentLocationDef(state);

  const locations = WORLD_KINGDOMS.flatMap((k) => locationsOfKingdom(k.id));
  const visited = locations.filter((l) => hasVisited(state, l.id)).length;
  const visible =
    scope === 'klover'
      ? locationsOfKingdom('clover')
      : scope === 'anda'
        ? locations.filter((l) => hasVisited(state, l.id))
        : locations;
  const current = selectedId ? locations.find((l) => l.id === selectedId) : undefined;

  const onTravel = (id: string) => {
    if (travelLockReason(state, id)) return;
    dispatch({ type: 'TRAVEL', locationId: id });
    play('confirm');
  };

  const onSelect = (id: string) => {
    setSelectedId(id);
    play('click');
  };

  return (
    <Modal
      inline={inline}
      title="Peta Dunia"
      subtitle={`Kamu di ${here?.name ?? '—'} · ${visited}/${locations.length} tempat dikunjungi`}
      icon="compass"
      onClose={onClose}
      size="xl"
    >
      {/* Tab cakupan peta */}
      <div className="flex flex-wrap items-center gap-1.5">
        {(Object.keys(SCOPE_LABELS) as Scope[]).map((key) => (
          <button
            key={key}
            type="button"
            className={`pixel-tab ${scope === key ? 'pixel-tab-active' : ''}`}
            aria-pressed={scope === key}
            onClick={() => {
              setScope(key);
              play('click');
            }}
          >
            <Icon name={key === 'dunia' ? 'compass' : key === 'klover' ? 'clover' : 'footprints'} size={13} />
            {SCOPE_LABELS[key]}
          </button>
        ))}
        <span className="ms-auto chip">
          <Icon name="bolt" size={12} className="text-gold" /> {state.actions.ap}/{state.actions.apMax} AP ·{' '}
          <Icon name="coin" size={12} className="text-gold" /> {state.character.stats.yul} Yul
        </span>
      </div>

      {/* Lambang grimoire tiap kerajaan (grimoires/kingdoms/<kerajaan>/<kelangkaan>.png) */}
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        {(
          [
            ['clover', 'umum'],
            ['diamond', 'epik'],
            ['heart', 'legendaris'],
            ['spade', 'mitos'],
          ] as const
        ).map(([kingdomId, rarity]) => {
          const kd = getKingdom(kingdomId);
          return (
            <span
              key={kingdomId}
              className="inline-flex items-center gap-1.5 rounded-[6px] border border-amethyst/50 bg-night/60 px-2 py-1 text-[10px] font-semibold text-silver"
            >
              <GrimoireKingdomArt kingdom={kingdomId} rarity={rarity} size={26} />
              {kd?.name ?? kingdomId}
            </span>
          );
        })}
      </div>

      {/* Peta */}
      <div className="relative mt-2 overflow-hidden rounded-[10px] border-2 border-amethyst bg-[#0a1c22]">
        <div className="pointer-events-none absolute left-2 top-2 z-10 flex flex-col gap-1">
          <button
            type="button"
            className="btn-icon pointer-events-auto !h-7 !w-7 !text-sm"
            aria-label="Perbesar peta"
            disabled={zoom >= 1.6}
            onClick={() => setZoom((z) => Math.min(1.6, Number((z + 0.2).toFixed(1))))}
          >
            <Icon name="plus" size={13} />
          </button>
          <button
            type="button"
            className="btn-icon pointer-events-auto !h-7 !w-7 !text-sm"
            aria-label="Perkecil peta"
            disabled={zoom <= 1}
            onClick={() => setZoom((z) => Math.max(1, Number((z - 0.2).toFixed(1))))}
          >
            <Icon name="close" size={13} />
          </button>
        </div>

        <div className="relative aspect-[4/3] w-full sm:aspect-[16/9]">
          <div
            className="absolute inset-0 origin-center transition-transform duration-300"
            style={{ transform: `scale(${zoom})` }}
          >
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden="true">
              <defs>
                <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0d3040" />
                  <stop offset="100%" stopColor="#071a24" />
                </linearGradient>
                <linearGradient id="land" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#1f5138" />
                  <stop offset="55%" stopColor="#173f2c" />
                  <stop offset="100%" stopColor="#102b20" />
                </linearGradient>
              </defs>
              <rect width="100" height="100" fill="url(#sea)" />
              {/* Daratan utama: Clover di selatan, Diamond di timur, Spade di utara */}
              <path
                d="M26 8 L44 5 L58 9 L70 16 L78 28 L86 36 L84 50 L80 62 L72 72 L66 84 L56 94 L42 96 L32 90 L24 82 L18 72 L20 58 L14 46 L18 32 L22 20 Z"
                fill="url(#land)"
                stroke="#2f8f74"
                strokeWidth="0.5"
                strokeOpacity="0.55"
              />
              {/* Kepulauan Heart di barat */}
              <path
                d="M4 42 L14 38 L22 44 L24 54 L20 64 L14 70 L7 66 L3 56 Z"
                fill="url(#land)"
                stroke="#2f8f74"
                strokeWidth="0.5"
                strokeOpacity="0.55"
              />
              {/* Jalan antar lokasi utama */}
              <g stroke="#f2c96b" strokeOpacity="0.22" strokeWidth="0.6" fill="none">
                <path d="M38 86 L50 80 L57 70 L57 62" />
                <path d="M38 86 L31 76 L45 73" />
                <path d="M50 80 L64 79 L69 71" />
                <path d="M57 70 L64 79" />
                <path d="M45 91 L45 73" />
                <path d="M67 53 L79 43" />
                <path d="M57 62 L67 53" />
                <path d="M38 20 L67 53" />
                <path d="M14 55 L31 76" />
              </g>
            </svg>

            {/* Peta dunia pixel-art (maps/dunia.png) di atas peta SVG; bila gagal dimuat, SVG tetap tampil. */}
            {worldMapKey() && (
              <img
                src={pixelAssetUrl(worldMapKey()!)}
                alt=""
                aria-hidden="true"
                draggable={false}
                className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-80"
                style={{ imageRendering: 'pixelated' }}
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
            )}

            {visible.map((def) => (
              <Pin
                key={def.id}
                def={def}
                active={selectedId === def.id}
                visited={hasVisited(state, def.id)}
                here={state.world.locationId === def.id}
                onSelect={() => onSelect(def.id)}
              />
            ))}
          </div>
        </div>

        <p className="border-t border-amethyst/40 bg-night/80 px-2 py-1 text-[10px] leading-snug text-steel">
          <Icon name="info" size={11} className="me-1 inline text-gold" />
          Pin terang = sudah dikunjungi · pin redup = belum. Tekan pin untuk melihat rincian tempat.
        </p>
      </div>

      {/* Kartu tempat terpilih */}
      {current && (
        <div className="mt-2">
          <PlaceCard def={current} onTravel={onTravel} />
        </div>
      )}

      {/* Daftar kartu per kerajaan */}
      <div className="mt-3 space-y-3">
        {WORLD_KINGDOMS.map((kingdom) => {
          const list = locationsOfKingdom(kingdom.id).filter((l) => visible.some((v) => v.id === l.id));
          if (list.length === 0) return null;
          const tint = tintOf(kingdom);
          return (
            <section key={kingdom.id}>
              <div className="mb-1.5 flex flex-wrap items-center gap-2">
                <span className={`rounded-[4px] border px-2 py-0.5 font-display text-[12px] font-bold ${tint.chip}`}>
                  {kingdom.name}
                </span>
                <span className="text-[10px] uppercase tracking-wider text-steel">{kingdom.semboyan}</span>
                <span className="ms-auto text-[10px] tabular-nums text-steel">
                  {list.filter((l) => hasVisited(state, l.id)).length}/{list.length} dikunjungi
                </span>
              </div>
              <p className="mb-1.5 text-[11px] leading-relaxed text-steel">{kingdom.ringkasan}</p>
              {backgroundAssetKey(kingdom.id) && (
                <div className="mb-2 h-20 overflow-hidden rounded-lg border border-amethyst/50 bg-night/70 sm:h-24">
                  <PixelImage
                    assetKey={backgroundAssetKey(kingdom.id)}
                    size={96}
                    alt=""
                    className="pointer-events-none"
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                </div>
              )}
              <div className="grid gap-2 sm:grid-cols-2">
                {list.map((def) => (
                  <PlaceCard key={def.id} def={def} onTravel={onTravel} />
                ))}
              </div>
            </section>
          );
        })}
      </div>

      {visible.length === 0 && (
        <p className="mt-3 rounded-[10px] border border-dashed border-amethyst/50 bg-night/40 px-3 py-3 text-[11px] text-steel">
          Belum ada tempat yang dikunjungi pada saringan ini. Pilih cakupan Dunia untuk melihat seluruh peta.
        </p>
      )}
    </Modal>
  );
}
