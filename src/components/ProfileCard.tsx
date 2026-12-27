import { getAttribute, getClan, getLineage, getNature, getOrigin, getRace, getSquad, getTrait } from '../data';
import { characterPortrait, playerSpriteKey } from '../art/assets';
import { expToNext } from '../game/progression';
import { raceName } from '../game/race';
import { rebirthCount } from '../game/rebirth';
import { MAX_WOUNDS, isFainted, vitalityCap, woundCount } from '../game/vitality';
import type { GameState } from '../types/game';
import { StatBar } from './Bars';
import { Icon, attributeGradientStyle } from './Icon';
import { AttributeIcon, PixelImage } from './PixelIcon';
import { PixelAvatar } from './PixelAvatar';
import { RarityChip } from './RarityChip';

export interface ProfileCardProps {
  state: GameState;
  onOpenSave: () => void;
  onOpenJournal: () => void;
  onOpenSettings: () => void;
  onExitHome: () => void;
  className?: string;
}

/** Kartu identitas karakter di panel kanan: potret, vital, statistik ringkas, dan pintasan. */
export function ProfileCard({ state, onOpenSave, onOpenJournal, onOpenSettings, onExitHome, className }: ProfileCardProps) {
  const c = state.character;
  const attr = getAttribute(c.attribute);
  const origin = getOrigin(c.origin);
  const nature = getNature(c.nature);
  const squad = c.squad ? getSquad(c.squad) : undefined;
  const lineage = getLineage(c.lineage.id);
  const nextExp = expToNext(c.level);
  const wounds = woundCount(state.actions);
  const fainted = isFainted(state);
  const legacy = state.legacy;
  const rebirths = rebirthCount(legacy);
  const rebirthClan = legacy.clanId ? getClan(legacy.clanId) : undefined;
  const rebirthRace = legacy.raceId ? getRace(legacy.raceId) : undefined;
  const rebirthTraits = (legacy.traits ?? []).map((id) => getTrait(id)).filter((t) => Boolean(t));

  return (
    <aside className={`panel flex flex-col gap-3 p-3 ${className ?? ''}`} aria-label="Profil karakter">
      <div className="relative overflow-hidden rounded-xl border border-amethyst/50 bg-night/70">
        <div className="absolute inset-0 opacity-20" style={attributeGradientStyle(attr.color)} />
        <div className="relative flex items-center gap-3 p-3">
          <span className="grid h-[78px] w-[78px] shrink-0 place-items-center overflow-hidden rounded-lg border border-amethyst/50 bg-night/60">
            <PixelImage
              assetKey={characterPortrait(playerSpriteKey({ gender: c.gender, appearance: c.appearance }))}
              size={78}
              alt={`Potret ${c.name || 'karakter'}`}
              style={{ objectFit: 'contain' }}
              fallback={<PixelAvatar appearance={c.appearance} gender={c.gender} size={78} accent={attr.color} attribute={c.attribute} />}
            />
          </span>
          <div className="min-w-0">
            <h2 className="truncate font-display text-2xl leading-none text-gold">{c.name || 'Tanpa Nama'}</h2>
            <p className="mt-1 flex items-center gap-1 text-[11px] text-steel">
              <AttributeIcon id={c.attribute} size={14} className="shrink-0" />
              {attr.name} · Lv {c.level}
            </p>
            <div className="mt-1 flex flex-wrap gap-1">
              <span className="chip !px-2 !py-0.5 !text-[10px]">Usia {c.age}</span>
              <span className="chip !px-2 !py-0.5 !text-[10px]">{c.rank}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <StatBar label="HP" value={c.stats.hp} max={vitalityCap(state)} tone="hp" icon="heart" size="sm" />
        {(wounds > 0 || fainted) && (
          <p className="flex flex-wrap gap-1">
            {wounds > 0 && (
              <span className="chip !border-blood/60 !bg-blood/20 !px-2 !py-0.5 !text-[10px] !text-rose">
                <Icon name="alert" size={10} /> Luka {wounds}/{MAX_WOUNDS}
              </span>
            )}
            {fainted && (
              <span className="chip !border-blood/70 !bg-blood/25 !px-2 !py-0.5 !text-[10px] !text-rose">
                <Icon name="skull" size={10} /> Pingsan
              </span>
            )}
          </p>
        )}
        <StatBar label="Mana" value={c.stats.mana} max={c.stats.maxMana} tone="mana" icon="sparkles" size="sm" />
        <StatBar label="EXP" value={c.exp} max={nextExp} tone="exp" icon="star" size="sm" />
      </div>

      <dl className="grid grid-cols-2 gap-1.5 text-[11px]">
        {[
          ['Magic', c.stats.magicPower],
          ['Strength', c.stats.strength],
          ['Defense', c.stats.defense],
          ['Speed', c.stats.speed],
          ['Intel', c.stats.intelligence],
          ['Luck', c.stats.luck],
          ['Reputasi', c.stats.reputation],
          ['Yul', c.stats.yul],
        ].map(([label, value]) => (
          <div key={label} className="stat-tile flex items-center justify-between gap-1 !px-2 !py-1">
            <dt className="truncate text-steel">{label}</dt>
            <dd className="font-semibold tabular-nums text-silver">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="space-y-1 rounded-xl border border-amethyst/40 bg-plum/40 px-2.5 py-2 text-[11px]">
        <p className="flex justify-between gap-2">
          <span className="text-steel">Asal</span>
          <span className="truncate text-silver">{origin?.name ?? c.origin}</span>
        </p>
        <p className="flex justify-between gap-2">
          <span className="text-steel">Sifat</span>
          <span className="truncate text-silver">{nature?.name ?? c.nature}</span>
        </p>
        <p className="flex justify-between gap-2">
          <span className="text-steel">Pasukan</span>
          <span className="truncate text-silver">{squad?.name ?? 'Belum ada'}</span>
        </p>
        <p className="flex justify-between gap-2">
          <span className="text-steel">Ras</span>
          <span className="truncate text-silver">{raceName(state) ?? 'Belum diundi'}</span>
        </p>
        {rebirths > 0 && (
          <>
            <p className="flex justify-between gap-2">
              <span className="text-steel">Klan</span>
              <span className="truncate text-silver">{rebirthClan?.name ?? 'Tidak diketahui'}</span>
            </p>
            <p className="flex justify-between gap-2">
              <span className="text-steel">Ras keluarga</span>
              <span className="truncate text-silver">{rebirthRace?.name ?? 'Tidak diketahui'}</span>
            </p>
            {rebirthTraits.length > 0 && (
              <p className="flex items-start justify-between gap-2">
                <span className="shrink-0 text-steel">Trait rebirth</span>
                <span className="flex min-w-0 flex-wrap justify-end gap-1">
                  {rebirthTraits.map((trait, i) => (
                    <span key={`${trait!.id}-${i}`} className="chip !border-gold/50 !bg-gold/10 !px-1.5 !py-0 !text-[9px] !text-gold">
                      {trait!.name}
                    </span>
                  ))}
                </span>
              </p>
            )}
          </>
        )}
        <p className="flex items-center justify-between gap-2">
          <span className="text-steel">Garis keturunan</span>
          <span className="flex min-w-0 items-center justify-end gap-1 text-silver">
            <span className="truncate">
              {c.lineage.hidden && !c.lineage.revealed ? '???' : (lineage?.name ?? 'Tidak diketahui')}
            </span>
            {lineage && !(c.lineage.hidden && !c.lineage.revealed) && (
              <RarityChip rarity={lineage.rarity} className="!px-1.5 !py-0 !text-[9px]" />
            )}
          </span>
        </p>
      </div>

      <div className="grid grid-cols-2 gap-1.5">
        <button type="button" className="btn-soft !px-2 !py-2 !text-[11px]" onClick={onOpenJournal}>
          <Icon name="parchment" size={14} /> Jurnal
        </button>
        <button type="button" className="btn-soft !px-2 !py-2 !text-[11px]" onClick={onOpenSave}>
          <Icon name="save" size={14} /> Simpan
        </button>
        <button type="button" className="btn-soft !px-2 !py-2 !text-[11px]" onClick={onOpenSettings}>
          <Icon name="settings" size={14} /> Setelan
        </button>
        <button type="button" className="btn-soft !px-2 !py-2 !text-[11px]" onClick={onExitHome}>
          <Icon name="home" size={14} /> Beranda
        </button>
      </div>
    </aside>
  );
}
