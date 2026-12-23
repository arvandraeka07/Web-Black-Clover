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

/** Bilah atas: identitas karakter, lokasi, tahun/usia Romawi, yul, mana, dan pintasan. */
export function TopBar({ state, onToggleNav, onOpenProfile, onOpenJournal, onOpenHint, showHint = true }: TopBarProps) {
  const { character } = state;
  return (
    <header className="sticky top-0 z-30 border-b border-amethyst/40 bg-night/85 backdrop-blur-md">
      <div className="flex items-center gap-2 px-3 py-2 sm:px-4">
        <button type="button" className="btn-icon lg:hidden" onClick={onToggleNav} aria-label="Buka menu navigasi">
          <Icon name="menu" size={18} />
        </button>

        <div className="flex min-w-0 items-center gap-2">
          <Logo size={34} className="shrink-0" />
          <div className="min-w-0 leading-tight">
            <p className="truncate text-sm font-bold text-silver">{character.name || 'Tanpa Nama'}</p>
            <p className="flex items-center gap-1 truncate text-[11px] text-steel">
              <Icon name="compass" size={11} />
              Kerajaan Clover · {currentLocation(state)}
            </p>
          </div>
        </div>

        <div className="ms-auto flex items-center gap-1.5">
          <span className="chip hidden sm:inline-flex" title="Usia karakter dalam angka Romawi">
            <Icon name="clock" size={13} className="text-gold" />
            Tahun {toRoman(character.age)}
          </span>
          <span className="chip" title="Yul — mata uang dalam game">
            <Icon name="coin" size={13} className="text-gold" />
            <span className="tabular-nums">{character.stats.yul}</span>
          </span>
          <span className="chip hidden md:inline-flex" title="Mana">
            <Icon name="sparkles" size={13} className="text-[#7fd0ff]" />
            <span className="tabular-nums">
              {Math.round(character.stats.mana)}/{Math.round(character.stats.maxMana)}
            </span>
          </span>

          {showHint && (
            <button type="button" className="btn-icon" onClick={onOpenHint} aria-label="Langkah berikutnya" title="Langkah Berikutnya">
              <Icon name="info" size={17} />
            </button>
          )}
          <button type="button" className="btn-icon" onClick={onOpenJournal} aria-label="Buka Jurnal Takdir" title="Jurnal Takdir">
            <Icon name="parchment" size={17} />
          </button>
          <button type="button" className="btn-icon xl:hidden" onClick={onOpenProfile} aria-label="Buka panel karakter" title="Panel Karakter">
            <Icon name="user" size={17} />
          </button>
        </div>
      </div>
    </header>
  );
}
