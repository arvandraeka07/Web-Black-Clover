import { lazy, Suspense, useEffect, useState } from 'react';
import type { PanelKey } from './components/Sidebar';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { ProfileCard } from './components/ProfileCard';
import { PlayerCard, RightRail } from './components/RailProfile';
import { WorldFeed } from './components/WorldFeed';
import { MobileNav } from './components/MobileNav';
import { Icon } from './components/Icon';
import { Logo } from './components/Logo';
import { getHint } from './game/hints';
import { useGame } from './state/GameContext';
import type { NavKey } from './nav';
import { HomeScreen } from './screens/HomeScreen';
// Layar & modal besar dimuat terpisah (code-splitting) agar bundel awal lebih ringan.
const CreateCharacterScreen = lazy(() => import('./screens/CreateCharacterScreen').then((m) => ({ default: m.CreateCharacterScreen })));
const ChildhoodScreen = lazy(() => import('./screens/ChildhoodScreen').then((m) => ({ default: m.ChildhoodScreen })));
const GrimoireScreen = lazy(() => import('./screens/GrimoireScreen').then((m) => ({ default: m.GrimoireScreen })));
const StoryScreen = lazy(() => import('./screens/StoryScreen').then((m) => ({ default: m.StoryScreen })));
const ExamScreen = lazy(() => import('./screens/ExamScreen').then((m) => ({ default: m.ExamScreen })));
const BattleScreen = lazy(() => import('./screens/BattleScreen').then((m) => ({ default: m.BattleScreen })));
const SquadScreen = lazy(() => import('./screens/SquadScreen').then((m) => ({ default: m.SquadScreen })));
const DashboardScreen = lazy(() => import('./screens/DashboardScreen').then((m) => ({ default: m.DashboardScreen })));
const EpilogueScreen = lazy(() => import('./screens/EpilogueScreen').then((m) => ({ default: m.EpilogueScreen })));
const RebirthScreen = lazy(() => import('./screens/RebirthScreen').then((m) => ({ default: m.RebirthScreen })));
const HubPanelModal = lazy(() => import('./components/HubPanels').then((m) => ({ default: m.HubPanelModal })));
const JournalModal = lazy(() => import('./components/JournalModal').then((m) => ({ default: m.JournalModal })));
const SettingsModal = lazy(() => import('./components/SettingsModal').then((m) => ({ default: m.SettingsModal })));
const SaveModal = lazy(() => import('./components/SaveModal').then((m) => ({ default: m.SaveModal })));
const HintModal = lazy(() => import('./components/HintModal').then((m) => ({ default: m.HintModal })));
const YearRecapModal = lazy(() => import('./components/YearRecapModal').then((m) => ({ default: m.YearRecapModal })));

/** Fallback ringan saat potongan layar/modal sedang dimuat. */
function LoadingPanel() {
  return (
    <div className="panel p-4 text-center text-xs text-steel" role="status">
      Memuat…
    </div>
  );
}

type GameModal = null | 'journal' | 'settings' | 'save' | 'hint';
type HubKey =
  | 'actions'
  | 'character'
  | 'status'
  | 'grimoire'
  | 'squad'
  | 'party'
  | 'relationships'
  | 'lineage'
  | 'local'
  | 'kingdom'
  | 'chronicle'
  | 'goals'
  | 'comingUp'
  | 'codes'
  | 'fate'
  | 'shop'
  | 'equipment'
  | 'career'
  | 'market'
  | 'property';
const HUB_KEYS: HubKey[] = [
  'actions',
  'character',
  'status',
  'grimoire',
  'squad',
  'party',
  'relationships',
  'lineage',
  'local',
  'kingdom',
  'chronicle',
  'goals',
  'comingUp',
  'codes',
  'fate',
  'shop',
  'equipment',
  'career',
  'market',
  'property',
];
function isHubKey(key: NavKey): key is HubKey {
  return (HUB_KEYS as string[]).includes(key);
}

/** Akar aplikasi: beranda, pembuatan karakter, atau kerangka permainan (rail kiri + panel tengah + kisah kanan). */
export default function App() {
  const { state, settings, exitToHome, yearRecap, dismissYearRecap, play } = useGame();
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
    if (creating) {
      return (
        <Suspense fallback={<LoadingPanel />}>
          <CreateCharacterScreen onCancel={() => setCreating(false)} />
        </Suspense>
      );
    }
    return <HomeScreen onNewGame={() => setCreating(true)} />;
  }
  // Tahap 17 (v18): rebirth ditampilkan penuh sebelum layar pembuatan karakter penerus.
  if (state.phase === 'rebirth') {
    return (
      <Suspense fallback={<LoadingPanel />}>
        <RebirthScreen />
      </Suspense>
    );
  }
  // Tahap 8: warisan — setelah epilog, fase 'create' membuka layar pembuatan karakter penerus.
  if (state.phase === 'create') {
    return (
      <Suspense fallback={<LoadingPanel />}>
        <CreateCharacterScreen
          onCancel={() => {
            setCreating(false);
            exitToHome();
          }}
        />
      </Suspense>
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
    panel ?? (modal === 'journal' ? 'journal' : modal === 'settings' ? 'settings' : 'life');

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
      <DashboardScreen onOpenActions={() => setPanel('actions')} onOpenComingUp={() => setPanel('comingUp')} />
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

      <div className="mx-auto flex w-full max-w-[1640px] items-start gap-3 px-2 py-3 sm:px-3">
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
          <Suspense fallback={<LoadingPanel />}>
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
          </Suspense>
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
            <div className="panel shrink-0 p-2">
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
      <Suspense fallback={null}>
        {modal === 'journal' && <JournalModal onClose={() => setModal(null)} />}
        {modal === 'settings' && <SettingsModal onClose={() => setModal(null)} />}
        {modal === 'save' && <SaveModal mode="save" onClose={() => setModal(null)} />}
        {modal === 'hint' && <HintModal title={hint.title} text={hint.text} onClose={() => setModal(null)} />}
        {yearRecap && state.phase === 'dashboard' && (
          <YearRecapModal
            recap={yearRecap}
            onClose={() => {
              play('confirm');
              dismissYearRecap();
            }}
            onOpenJournal={() => {
              play('click');
              dismissYearRecap();
              setModal('journal');
            }}
          />
        )}
      </Suspense>
    </div>
  );
}
