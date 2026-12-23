import { useEffect, useState } from 'react';
import type { PanelKey } from './components/Sidebar';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { ProfileCard } from './components/ProfileCard';
import { HubPanelModal } from './components/HubPanels';
import { JournalModal } from './components/JournalModal';
import { SettingsModal } from './components/SettingsModal';
import { SaveModal } from './components/SaveModal';
import { HintModal } from './components/HintModal';
import { Icon } from './components/Icon';
import { Logo } from './components/Logo';
import { getHint } from './game/hints';
import { useGame } from './state/GameContext';
import { HomeScreen } from './screens/HomeScreen';
import { CreateCharacterScreen } from './screens/CreateCharacterScreen';
import { ChildhoodScreen } from './screens/ChildhoodScreen';
import { GrimoireScreen } from './screens/GrimoireScreen';
import { StoryScreen } from './screens/StoryScreen';
import { ExamScreen } from './screens/ExamScreen';
import { BattleScreen } from './screens/BattleScreen';
import { SquadScreen } from './screens/SquadScreen';
import { DashboardScreen } from './screens/DashboardScreen';

type GameModal = null | 'journal' | 'settings' | 'save' | 'hint';
type NavKey = PanelKey | 'life';
type HubKey = 'character' | 'status' | 'grimoire' | 'squad' | 'relationships' | 'lineage' | 'local' | 'goals';
const HUB_KEYS: HubKey[] = ['character', 'status', 'grimoire', 'squad', 'relationships', 'lineage', 'local', 'goals'];
function isHubKey(key: NavKey): key is HubKey {
  return (HUB_KEYS as string[]).includes(key);
}

/** Akar aplikasi: beranda, pembuatan karakter, atau kerangka permainan (bilah atas + sidebar + tengah + profil). */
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

  if (!state) {
    if (creating) return <CreateCharacterScreen onCancel={() => setCreating(false)} />;
    return <HomeScreen onNewGame={() => setCreating(true)} />;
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

  const activeNav: NavKey | null = panel ?? (modal === 'journal' ? 'journal' : modal === 'settings' ? 'settings' : null);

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
    ) : (
      <DashboardScreen />
    );

  const hint = getHint(state);

  return (
    <div className="relative min-h-screen">
      <div className="ambient" aria-hidden="true" />

      <TopBar
        state={state}
        onToggleNav={() => setNavOpen(true)}
        onOpenProfile={() => setProfileOpen(true)}
        onOpenJournal={() => setModal('journal')}
        onOpenHint={() => setModal('hint')}
        showHint={settings.showHints}
      />

      <div className="mx-auto flex w-full max-w-[1560px] items-start gap-4 px-3 py-4 sm:px-4">
        {/* Sidebar desktop */}
        <aside className="sticky top-16 hidden max-h-[calc(100vh-5rem)] w-56 shrink-0 overflow-y-auto lg:block" aria-label="Navigasi samping">
          <div className="panel p-2">
            <Sidebar active={activeNav} onSelect={onSelect} />
          </div>
        </aside>

        {/* Area tengah */}
        <main className="min-w-0 flex-1 pb-10">{screen}</main>

        {/* Panel kanan desktop */}
        <div className="sticky top-16 hidden max-h-[calc(100vh-5rem)] w-72 shrink-0 overflow-y-auto xl:block">
          <ProfileCard
            state={state}
            onOpenSave={() => setModal('save')}
            onOpenJournal={() => setModal('journal')}
            onOpenSettings={() => setModal('settings')}
            onExitHome={goHome}
          />
        </div>
      </div>

      {/* Drawer navigasi (tablet/mobile) */}
      {navOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="presentation">
          <div className="absolute inset-0 bg-night/80 backdrop-blur-sm" onClick={() => setNavOpen(false)} />
          <div
            className="anim-rise absolute inset-y-0 left-0 flex w-[290px] max-w-[86vw] flex-col overflow-y-auto border-r border-amethyst/50 bg-abyss/95 p-3 shadow-2xl"
            role="dialog"
            aria-modal="true"
            aria-label="Menu navigasi"
          >
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Logo size={34} />
                <span className="font-display text-xl text-gold">Kitab Takdirku</span>
              </div>
              <button type="button" className="btn-icon" onClick={() => setNavOpen(false)} aria-label="Tutup menu navigasi">
                <Icon name="close" size={18} />
              </button>
            </div>
            <Sidebar active={activeNav} onSelect={onSelect} onNavigate={() => setNavOpen(false)} />
          </div>
        </div>
      )}

      {/* Drawer profil (mobile/tablet) */}
      {profileOpen && (
        <div className="fixed inset-0 z-50 xl:hidden" role="presentation">
          <div className="absolute inset-0 bg-night/80 backdrop-blur-sm" onClick={() => setProfileOpen(false)} />
          <div className="anim-rise absolute inset-y-0 right-0 w-[330px] max-w-[92vw] overflow-y-auto p-3" role="dialog" aria-modal="true" aria-label="Panel karakter">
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
      {panel && <HubPanelModal panel={panel} onClose={() => setPanel(null)} />}
    </div>
  );
}
