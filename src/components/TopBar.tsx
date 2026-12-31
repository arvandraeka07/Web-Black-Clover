import { CHAPTER1, CHAPTER2, CHAPTER3, CHAPTER4, CHAPTER5, CHAPTER6, CHAPTER7, CHAPTER8, CHAPTER9, CHAPTER10, CHAPTER11 } from '../data';
import { toRoman } from '../game/roman';
import { isSandbox } from '../game/sandbox';
import { currentLocationDef, kingdomOf } from '../game/travel';
import type { GameState } from '../types/game';
import { Icon } from './Icon';
import { Logo } from './Logo';
import { UiIcon } from './PixelIcon';

export interface TopBarProps {
  state: GameState;
  onToggleNav: () => void;
  onOpenProfile: () => void;
  onOpenJournal: () => void;
  onOpenHint: () => void;
  onOpenSave: () => void;
  onOpenSettings: () => void;
  showHint?: boolean;
}

/**
 * Lokasi dunia saat ini berdasarkan fase permainan. Fase kehidupan membaca
 * `world.locationId` (Tahap 6) sehingga label topbar ikut perjalanan pemain.
 */
export function currentLocation(state: GameState): string {
  switch (state.phase) {
    case 'create':
      return 'Kerajaan Clover';
    case 'grimoire':
      return 'Menara Grimoire';
    case 'story': {
      const chapter =
        state.story.chapter === 11
          ? CHAPTER11
          : state.story.chapter === 10
          ? CHAPTER10
          : state.story.chapter === 9
          ? CHAPTER9
          : state.story.chapter === 8
          ? CHAPTER8
          : state.story.chapter === 7
            ? CHAPTER7
            : state.story.chapter === 6
            ? CHAPTER6
            : state.story.chapter === 5
              ? CHAPTER5
              : state.story.chapter === 4
                ? CHAPTER4
                : state.story.chapter === 3
                  ? CHAPTER3
                  : state.story.chapter === 2
                    ? CHAPTER2
                    : CHAPTER1;
      return chapter.scenes[state.story.sceneIndex]?.title ?? 'Kerajaan Clover';
    }
    case 'exam':
      return 'Akademi Magic Knights';
    case 'battle':
      return state.battle?.context === 'lethal-encounter' ? currentLocationDef(state).name : 'Arena Ujian';
    case 'squad':
      return 'Balkon Pasukan';
    case 'childhood':
    case 'dashboard':
      return currentLocationDef(state).name;
    case 'epilogue':
      return 'Kronik Warisan';
    case 'rebirth':
      return 'Ruang Rebirth';
  }
}

/** Nama kerajaan tempat pemain berada, untuk label topbar. */
export function currentKingdomName(state: GameState): string {
  return kingdomOf(currentLocationDef(state).id)?.name ?? 'Kerajaan Clover';
}

function Pip({ icon, value, max, color }: { icon: 'bolt' | 'sparkles'; value: number; max: number; color: string }) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return (
    <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-silver">
      {icon === 'sparkles' ? (
        <UiIcon name="mana" size={12} fallbackIcon="sparkles" className="shrink-0 text-magenta" />
      ) : (
        <Icon name={icon} size={12} className="shrink-0 text-magenta" />
      )}
      <span className="h-[6px] w-14 overflow-hidden rounded-[1px] border border-amethyst bg-black/70 sm:w-20">
        <span className="block h-full" style={{ width: `${pct}%`, backgroundColor: color }} />
      </span>
      <span className="tabular-nums">
        {Math.round(value)}/{Math.round(max)}
      </span>
    </span>
  );
}

/** Bilah atas ala BitGrimoire: lambang, nama & lokasi, pip AP/Mana, kalender, Yul, dan pintasan. */
export function TopBar({
  state,
  onToggleNav,
  onOpenProfile,
  onOpenJournal,
  onOpenHint,
  onOpenSave,
  onOpenSettings,
  showHint = true,
}: TopBarProps) {
  const { character } = state;
  const inLife = state.phase === 'dashboard';
  const { year, ap, apMax } = state.actions;
  const name = character.name || 'Tanpa Nama';
  return (
    <header className="sticky top-0 z-30 border-b-2 border-magenta/60 bg-[#06100d]/95 shadow-[0_8px_22px_-12px_rgba(0,0,0,0.9)] backdrop-blur-sm">
      <div className="mx-auto flex w-full max-w-[1640px] items-center gap-1.5 px-1.5 py-2 sm:gap-2 sm:px-3">
        <button type="button" className="btn-icon lg:hidden" onClick={onToggleNav} aria-label="Buka menu navigasi">
          <Icon name="menu" size={16} />
        </button>

        <Logo size={36} className="shrink-0 border border-magenta/70" />
        <div className="hidden min-w-0 leading-tight sm:block">
          <p className="truncate font-display text-[15px] font-bold leading-none text-gold">{name}</p>
          <p className="mt-1 truncate text-[10px] text-steel">
            {currentKingdomName(state)} · <span className="text-rose">{currentLocation(state)}</span>
          </p>
        </div>

        {/* Pip AP & Mana */}
        <div className="ms-2 hidden flex-col gap-1 md:flex">
          <Pip icon="bolt" value={ap} max={apMax} color="#7ff0bd" />
          <Pip icon="sparkles" value={character.stats.mana} max={character.stats.maxMana} color="#e06aa0" />
        </div>

        <div className="ms-auto flex min-w-0 items-center gap-1 sm:gap-1.5">
          {isSandbox(state) && (
            <span
              className="pixel-pill hidden border-gold/80 bg-gold/15 px-2 py-1 text-[11px] text-gold sm:inline-flex"
              title="Mode Sandbox — simpanan terpisah dari permainan utama"
            >
              <Icon name="flag" size={12} /> SANDBOX
            </span>
          )}
          {inLife ? (
            <button
              type="button"
              className="pixel-pill min-w-0 border-gold/80 bg-gold/10 px-1.5 py-1 text-[11px] text-gold sm:px-2"
              onClick={onOpenJournal}
              title="Kalender takdir — buka jurnal"
            >
              <UiIcon name="time" size={13} fallbackIcon="clock" className="shrink-0" />
              <span className="truncate tabular-nums">
                Tahun {year}
              </span>
            </button>
          ) : (
            <span className="pixel-pill min-w-0 border-gold/80 bg-gold/10 px-2 py-1 text-[11px] text-gold">
              <UiIcon name="time" size={12} fallbackIcon="clock" className="shrink-0" />
              <span className="truncate">
                {name} · Usia {character.age}
              </span>
            </span>
          )}

          {/* Di layar sempit (< sm) pill Yul disembunyikan; Yul tetap tampil di kartu dasbor. */}
          <span className="pixel-pill hidden border-gold/70 bg-gold/10 px-2 py-1 text-[11px] text-gold sm:inline-flex" title="Yul — mata uang dalam game">
            <Icon name="coin" size={12} />
            <span className="tabular-nums">{character.stats.yul}</span>
          </span>

          <span className="pixel-pill hidden border-magenta/70 bg-magenta/10 px-2 py-1 text-[11px] text-rose lg:inline-flex" title="Usia dalam angka Romawi">
            <Icon name="user" size={12} />
            Usia {toRoman(character.age)}
          </span>

          {inLife && (
            <span
              className={`pixel-pill px-2 py-1 text-[11px] md:hidden ${
                ap > 0 ? 'border-magenta/80 bg-magenta/10 text-rose' : 'border-amethyst bg-abyss text-steel'
              }`}
              title="Poin aksi tahun ini"
            >
              <Icon name="bolt" size={12} />
              <span className="tabular-nums">
                {ap}/{apMax}
              </span>
            </span>
          )}

          {showHint && (
            <button type="button" className="btn-icon" onClick={onOpenHint} aria-label="Langkah berikutnya" title="Langkah Berikutnya">
              <Icon name="info" size={16} />
            </button>
          )}
          {/* Di layar sempit (< sm) tombol jurnal disembunyikan karena pill kalender membuka jurnal yang sama. */}
          <button type="button" className="btn-icon hidden sm:inline-flex" onClick={onOpenJournal} aria-label="Buka Jurnal Takdir" title="Jurnal Takdir">
            <Icon name="parchment" size={16} />
          </button>
          <button type="button" className="btn-icon hidden sm:inline-flex" onClick={onOpenSave} aria-label="Simpan atau muat permainan" title="Simpan / Muat">
            <Icon name="save" size={16} />
          </button>
          <button type="button" className="btn-icon hidden sm:inline-flex" onClick={onOpenSettings} aria-label="Pengaturan" title="Pengaturan">
            <Icon name="settings" size={16} />
          </button>
          <button type="button" className="btn-icon xl:hidden" onClick={onOpenProfile} aria-label="Buka panel karakter" title="Panel Karakter">
            <Icon name="user" size={16} />
          </button>
        </div>
      </div>
    </header>
  );
}
