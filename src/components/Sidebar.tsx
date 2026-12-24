import { Icon, type IconName } from './Icon';

export type PanelKey =
  | 'character'
  | 'grimoire'
  | 'squad'
  | 'relationships'
  | 'lineage'
  | 'local'
  | 'journal'
  | 'settings'
  | 'goals'
  | 'save'
  | 'equipment'
  | 'status'
  | 'career'
  | 'kingdom'
  | 'market'
  | 'actions';

interface NavEntry {
  key: PanelKey | 'life';
  label: string;
  icon: IconName;
  stage: 1 | 2;
}

const SECTIONS: { title: string; items: NavEntry[] }[] = [
  {
    title: 'Kehidupan',
    items: [
      { key: 'life', label: 'Life', icon: 'home', stage: 1 },
      { key: 'actions', label: 'Actions', icon: 'bolt', stage: 1 },
    ],
  },
  {
    title: 'Karakter',
    items: [
      { key: 'character', label: 'Character', icon: 'user', stage: 1 },
      { key: 'status', label: 'Status', icon: 'star', stage: 1 },
      { key: 'grimoire', label: 'Grimoire & Skills', icon: 'bookOpen', stage: 1 },
      { key: 'equipment', label: 'Equipment', icon: 'shield', stage: 2 },
      { key: 'career', label: 'Career', icon: 'swords', stage: 2 },
    ],
  },
  {
    title: 'Dunia',
    items: [
      { key: 'squad', label: 'Squad', icon: 'flag', stage: 1 },
      { key: 'relationships', label: 'Relationships', icon: 'heart', stage: 1 },
      { key: 'local', label: 'Local', icon: 'footprints', stage: 1 },
      { key: 'lineage', label: 'Lineage', icon: 'clover', stage: 1 },
      { key: 'kingdom', label: 'Kingdom', icon: 'compass', stage: 2 },
      { key: 'market', label: 'Market', icon: 'coin', stage: 2 },
    ],
  },
  {
    title: 'Catatan',
    items: [
      { key: 'journal', label: 'Journal', icon: 'parchment', stage: 1 },
      { key: 'goals', label: 'Goals', icon: 'target', stage: 1 },
      { key: 'settings', label: 'Settings', icon: 'settings', stage: 1 },
    ],
  },
];

export interface SidebarProps {
  active?: PanelKey | 'life' | null;
  onSelect: (key: PanelKey | 'life') => void;
  className?: string;
  onNavigate?: () => void;
}

/** Navigasi samping ala RPG. Menu tahap lanjut ditandai kunci (tidak bisa diklik). */
export function Sidebar({ active, onSelect, className, onNavigate }: SidebarProps) {
  return (
    <nav className={`flex flex-col gap-4 ${className ?? ''}`} aria-label="Navigasi utama permainan">
      {SECTIONS.map((section) => (
        <div key={section.title}>
          <p className="section-label mb-1.5 px-3">{section.title}</p>
          <ul className="space-y-0.5">
            {section.items.map((item) => {
              const locked = item.stage > 1;
              return (
                <li key={item.key}>
                  <button
                    type="button"
                    className={`nav-item ${active === item.key ? 'nav-item-active' : ''}`}
                    onClick={() => {
                      onSelect(item.key);
                      onNavigate?.();
                    }}
                    disabled={locked}
                    title={locked ? `${item.label} tersedia pada tahap berikutnya` : item.label}
                  >
                    <Icon name={item.icon} size={16} className={locked ? 'opacity-60' : active === item.key ? 'text-magenta' : 'text-steel'} />
                    <span className="flex-1 truncate">{item.label}</span>
                    {locked && <Icon name="lock" size={12} className="opacity-55" />}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      <p className="mt-auto px-3 text-[10px] leading-relaxed text-steel/70">
        Actions (kalender bulanan) aktif di dasbor. Menu bertanda kunci — Equipment, Career, Kingdom, Market — hadir di tahap
        berikutnya.
      </p>
    </nav>
  );
}
