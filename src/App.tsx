import { useEffect, useState } from 'react';
import type { PanelKey } from './components/Sidebar';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { ProfileCard } from './components/ProfileCard';
import { PlayerCard, RightRail } from './components/RailProfile';
import { WorldFeed } from './components/WorldFeed';
import { MobileNav } from './components/MobileNav';
import { HubPanelModal } from './components/HubPanels';
import { JournalModal } from './components/JournalModal';
import { SettingsModal } from './components/SettingsModal';
import { SaveModal } from './components/SaveModal';
import { HintModal } from './components/HintModal';
import { Icon } from './components/Icon';
import { Logo } from './components/Logo';
import { getHint } from './game/hints';
import { useGame } from './state/GameContext';
import type { NavKey } from './nav';
import { HomeScreen } from './screens/HomeScreen';
import { CreateCharacterScreen } from './screens/CreateCharacterScreen';
import { ChildhoodScreen } from './screens/ChildhoodScreen';
import { GrimoireScreen } from './screens/GrimoireScreen';
import { StoryScreen } from './screens/StoryScreen';
import { ExamScreen } from './screens/ExamScreen';
import { BattleScreen } from './screens/BattleScreen';
import { SquadScreen } from './screens/SquadScreen';
import { DashboardScreen } from './screens/DashboardScreen';
import { EpilogueScreen } from './screens/EpilogueScreen';

type GameModal = null | 'journal' | 'settings' | 'save' | 'hint';
type HubKey =
  | 'actions'
  | 'character'
  | 'status'
  | 'grimoire'
  | 'squad'
  | 'relationships'
  | 'lineage'
  | 'local'
  | 'kingdom'
  | 'chronicle'
  | 'goals'
  | 'codes'
  | 'fate'
  | 'shop';
const HUB_KEYS: HubKey[] = [
  'actions',
  'character',
  'status',
  'grimoire',
  'squad',
  'relationships',
  'lineage',
  'local',
  'kingdom',
  'chronicle',
  'goals',
  'codes',
  'fate',
  'shop',
];
function isHubKey(key: NavKey): key is HubKey {
  return (HUB_KEYS as string[]).includes(key);
}

/** Akar aplikasi: beranda, pembuatan karakter, atau kerangka permainan (rail kiri + panel tengah + kisah kanan). */
export default function App() {
  const { state, settings, exitToHome } = useGame();
  const [creating, setCreating] = useState(false);
  const [modal, setModal] = useState<GameModal>(null);
  const [panel, setPanel] = useState<HubKey | null>(null);
  const [navOpen, setNavOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  // Tutup drawer dengan Esc.
  useEffect(() => {
    if (!navOpen && !profileOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setNavOpen(false);
        setProfileOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navOpen, profileOpen]);

  // Kembali ke atas saat berpindah panel.
  useEffect(() => {
    if (panel) window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [panel]);

  if (!state) {
    if (creating) return <CreateCharacterScreen onCancel={() => setCreating(false)} />;
    return <HomeScreen onNewGame={() => setCreating(true)} />;
  }
  // Tahap 8: warisan — setelah epilog, fase 'create' membuka layar pembuatan karakter penerus.
  if (state.phase === 'create') {
    return (
      <CreateCharacterScreen
        onCancel={() => {
          setCreating(false);
          exitToHome();
        }}
      />
    );
  }

  const onSelect = (key: NavKey) => {
    if (key === 'life') {
      setPanel(null);
      return;
    }
    if (key === 'journal') {
      setPanel(null);
      setModal('journal');
      return;
    }
    if (key === 'settings') {
      setPanel(null);
      setModal('settings');
      return;
    }
    if (isHubKey(key)) setPanel(key);
  };

  const goHome = () => {
    setModal(null);
    setPanel(null);
    setNavOpen(false);
    setProfileOpen(false);
    setCreating(false);
    exitToHome();
  };

  const activeNav: PanelKey | 'life' | null =
    panel ?? (modal === 'journal' ? 'journal' : modal === 'settings' ? 'settings' : null);

  const screen =
    state.phase === 'childhood' ? (
      <ChildhoodScreen />
    ) : state.phase === 'grimoire' ? (
      <GrimoireScreen />
    ) : state.phase === 'story' ? (
      <StoryScreen />
    ) : state.phase === 'exam' ? (
      <ExamScreen />
    ) : state.phase === 'battle' ? (
      <BattleScreen />
    ) : state.phase === 'squad' ? (
      <SquadScreen />
    ) : state.phase === 'epilogue' ? (
      <EpilogueScreen />
    ) : (
      <DashboardScreen onOpenActions={() => setPanel('actions')} />
    );

  const hint = getHint(state);

  return (
    <div className="relative min-h-screen">
      <TopBar
        state={state}
        onToggleNav={() => setNavOpen(true)}
        onOpenProfile={() => setProfileOpen(true)}
        onOpenJournal={() => setModal('journal')}
        onOpenHint={() => setModal('hint')}
        onOpenSave={() => setModal('save')}
        onOpenSettings={() => setModal('settings')}
        showHint={settings.showHints}
      />

      <div className="mx-auto flex w-full max-w-[1640px] items-start gap-3 px-2 py-2.5 sm:px-3">
        {/* Rail kiri desktop: merek + navigasi datar */}
        <aside
          className="sticky top-[56px] hidden max-h-[calc(100vh-4.25rem)] w-[204px] shrink-0 flex-col overflow-y-auto pb-6 [scrollbar-width:none] lg:flex [&::-webkit-scrollbar]:hidden"
          aria-label="Navigasi samping"
        >
          <Sidebar active={activeNav} onSelect={onSelect} />
        </aside>

        {/* Area tengah */}
        <main className="min-w-0 flex-1 pb-mobilenav lg:pb-10">
          {/* Pertarungan & epilog selalu tampil penuh, menutupi panel hub yang sedang terbuka. */}
          {panel && state.phase !== 'battle' && state.phase !== 'epilogue' ? (
            <HubPanelModal
              panel={panel}
              inline
              onClose={() => setPanel(null)}
              onNavigate={(key) => setPanel(isHubKey(key) ? key : null)}
            />
          ) : (
            <div className="anim-fade">{screen}</div>
          )}
        </main>

        {/* Kolom kanan desktop: Akhiri Bulan, kartu karakter, kronik */}
        <div className="sticky top-[56px] hidden max-h-[calc(100vh-4.25rem)] w-[292px] shrink-0 flex-col gap-2.5 overflow-y-auto pb-6 [scrollbar-width:none] xl:flex [&::-webkit-scrollbar]:hidden">
          <RightRail
            state={state}
            onOpenActions={() => setPanel('actions')}
            onOpenCharacter={() => setPanel('character')}
            onOpenSquad={() => setPanel('squad')}
            onOpenCodes={() => setPanel('codes')}
          />
          <WorldFeed state={state} onOpenJournal={() => setModal('journal')} />
        </div>
      </div>

      {/* Navigasi bawah (mobile/tablet) */}
      <MobileNav
        active={activeNav ?? 'life'}
        onSelect={(key) => {
          setNavOpen(false);
          onSelect(key);
        }}
        onOpenMenu={() => setNavOpen(true)}
      />

      {/* Drawer navigasi */}
      {navOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="presentation">
          <div className="absolute inset-0 bg-black/80" onClick={() => setNavOpen(false)} />
          <div
            className="anim-rise absolute inset-y-0 left-0 flex w-[290px] max-w-[86vw] flex-col gap-3 overflow-y-auto border-r border-amethyst/50 bg-abyss/95 p-3 shadow-2xl"
            role="dialog"
            aria-modal="true"
            aria-label="Menu navigasi"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Logo size={34} />
                <span className="font-display text-xl text-gold">Kitab Takdirku</span>
              </div>
              <button type="button" className="btn-icon" onClick={() => setNavOpen(false)} aria-label="Tutup menu navigasi">
                <Icon name="close" size={18} />
              </button>
            </div>
            <PlayerCard
              state={state}
              onOpenCharacter={() => {
                setPanel('character');
                setNavOpen(false);
              }}
            />
            <div className="panel p-1.5">
              <Sidebar active={activeNav} onSelect={onSelect} onNavigate={() => setNavOpen(false)} brand={false} />
            </div>
          </div>
        </div>
      )}

      {/* Drawer profil (semua ukuran saat dipanggil dari bilah atas) */}
      {profileOpen && (
        <div className="fixed inset-0 z-50" role="presentation">
          <div className="absolute inset-0 bg-black/80" onClick={() => setProfileOpen(false)} />
          <div
            className="anim-rise absolute inset-y-0 right-0 w-[330px] max-w-[92vw] overflow-y-auto p-3"
            role="dialog"
            aria-modal="true"
            aria-label="Panel karakter"
          >
            <div className="mb-2 flex justify-end">
              <button type="button" className="btn-icon" onClick={() => setProfileOpen(false)} aria-label="Tutup panel karakter">
                <Icon name="close" size={18} />
              </button>
            </div>
            <ProfileCard
              state={state}
              onOpenSave={() => {
                setProfileOpen(false);
                setModal('save');
              }}
              onOpenJournal={() => {
                setProfileOpen(false);
                setModal('journal');
              }}
              onOpenSettings={() => {
                setProfileOpen(false);
                setModal('settings');
              }}
              onExitHome={goHome}
            />
          </div>
        </div>
      )}

      {/* Modal & panel */}
      {modal === 'journal' && <JournalModal onClose={() => setModal(null)} />}
      {modal === 'settings' && <SettingsModal onClose={() => setModal(null)} />}
      {modal === 'save' && <SaveModal mode="save" onClose={() => setModal(null)} />}
      {modal === 'hint' && <HintModal title={hint.title} text={hint.text} onClose={() => setModal(null)} />}
    </div>
  );
}
