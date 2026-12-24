import { CHAPTER1, getSquad } from '../data';
import { toRoman } from '../game/roman';
import type { GameState } from '../types/game';
import { Icon } from './Icon';
import { Logo } from './Logo';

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

/** Lokasi dunia saat ini berdasarkan fase permainan. */
export function currentLocation(state: GameState): string {
  switch (state.phase) {
    case 'create':
      return 'Kerajaan Clover';
    case 'childhood':
      return 'Desa Hage';
    case 'grimoire':
      return 'Menara Grimoire';
    case 'story':
      return CHAPTER1.scenes[state.story.sceneIndex]?.title ?? 'Kerajaan Clover';
    case 'exam':
      return 'Akademi Magic Knights';
    case 'battle':
      return 'Arena Ujian';
    case 'squad':
      return 'Balkon Pasukan';
    case 'dashboard':
      return state.character.squad ? `Markas ${getSquad(state.character.squad)?.name ?? 'Pasukan'}` : 'Kerajaan Clover';
  }
}

/** Bilah atas: logo, jam dunia (kalender & usia), AP, Yul, Mana, dan pintasan. */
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
  const { year, month, ap, apMax } = state.actions;
  return (
    <header className="sticky top-0 z-30 border-b border-amethyst/60 bg-night/90 backdrop-blur-md">
      <div className="flex items-center gap-2 px-3 py-2 sm:px-4">
        <button type="button" className="btn-icon lg:hidden" onClick={onToggleNav} aria-label="Buka menu navigasi">
          <Icon name="menu" size={18} />
        </button>

        <div className="flex min-w-0 items-center gap-2">
          <Logo size={34} className="shrink-0" />
          <div className="hidden min-w-0 leading-tight md:block">
            <p className="truncate text-sm font-bold text-silver">Kitab Takdirku</p>
            <p className="flex items-center gap-1 truncate text-[11px] text-steel">
              <Icon name="compass" size={11} />
              Kerajaan Clover · {currentLocation(state)}
            </p>
          </div>
        </div>

        {/* Jam dunia */}
        <div className="ms-2 flex min-w-0 items-center gap-2">
          {inLife ? (
            <button
              type="button"
              className="chip !border-magenta/45 !bg-grape/60 !text-rose"
              onClick={onOpenJournal}
              title="Kalender takdir — buka jurnal"
            >
              <Icon name="clock" size={13} className="text-magenta" />
              <span className="truncate tabular-nums">
                Tahun {year} · Bulan {month}
              </span>
              <span className="hidden text-steel sm:inline">· Usia {character.age}</span>
            </button>
          ) : (
            <span className="chip" title={`${character.name || 'Karakter'} — usia`}>
              <Icon name="clock" size={13} className="text-magenta" />
              {character.name || 'Tanpa Nama'} · Usia {character.age}
            </span>
          )}
        </div>

        <div className="ms-auto flex items-center gap-1.5">
          {inLife && (
            <span
              className={`chip !border-magenta/40 ${ap > 0 ? '!bg-magenta/10 !text-rose' : '!border-amethyst/60 !text-steel'}`}
              title="Poin aksi bulan ini — habiskan di Actions, isi ulang lewat Akhiri Bulan"
            >
              <Icon name="bolt" size={12} className="text-magenta" />
              <span className="tabular-nums">
                AP {ap}/{apMax}
              </span>
            </span>
          )}
          <span className="chip" title="Yul — mata uang dalam game">
            <Icon name="coin" size={13} className="text-gold" />
            <span className="tabular-nums">{character.stats.yul}</span>
          </span>
          <span className="chip hidden md:inline-flex" title="Mana">
            <Icon name="sparkles" size={13} className="text-[#76bed7]" />
            <span className="tabular-nums">
              {Math.round(character.stats.mana)}/{Math.round(character.stats.maxMana)}
            </span>
          </span>
          <span className="hidden text-[10px] text-steel xl:inline" title="Usia dalam angka Romawi">
            Tahun {toRoman(character.age)}
          </span>

          {showHint && (
            <button type="button" className="btn-icon" onClick={onOpenHint} aria-label="Langkah berikutnya" title="Langkah Berikutnya">
              <Icon name="info" size={17} />
            </button>
          )}
          <button type="button" className="btn-icon" onClick={onOpenJournal} aria-label="Buka Jurnal Takdir" title="Jurnal Takdir">
            <Icon name="parchment" size={17} />
          </button>
          <button type="button" className="btn-icon hidden sm:inline-flex" onClick={onOpenSave} aria-label="Simpan atau muat permainan" title="Simpan / Muat">
            <Icon name="save" size={17} />
          </button>
          <button type="button" className="btn-icon hidden sm:inline-flex" onClick={onOpenSettings} aria-label="Pengaturan" title="Pengaturan">
            <Icon name="settings" size={17} />
          </button>
          <button type="button" className="btn-icon xl:hidden" onClick={onOpenProfile} aria-label="Buka panel karakter" title="Panel Karakter">
            <Icon name="user" size={17} />
          </button>
        </div>
      </div>
    </header>
  );
}
