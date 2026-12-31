import { Icon, type IconName } from './Icon';
import { UiIcon } from './PixelIcon';
import { Logo } from './Logo';

export type PanelKey =
  | 'character'
  | 'grimoire'
  | 'squad'
  | 'party'
  | 'relationships'
  | 'lineage'
  | 'local'
  | 'journal'
  | 'chronicle'
  | 'settings'
  | 'goals'
  | 'comingUp'
  | 'save'
  | 'equipment'
  | 'status'
  | 'career'
  | 'kingdom'
  | 'market'
  | 'actions'
  | 'codes'
  | 'fate'
  | 'shop'
  | 'property';

interface NavEntry {
  key: PanelKey | 'life';
  label: string;
  icon: IconName;
  stage: 1 | 2;
}

const SECTIONS: { title: string; items: NavEntry[] }[] = [
  {
    title: 'Hidup Anda',
    items: [
      { key: 'life', label: 'Life', icon: 'home', stage: 1 },
      { key: 'actions', label: 'Actions', icon: 'bolt', stage: 1 },
      { key: 'fate', label: 'Takdir', icon: 'orbit', stage: 1 },
      { key: 'comingUp', label: 'Coming Up', icon: 'flag', stage: 1 },
    ],
  },
  {
    title: 'Karakter',
    items: [
      { key: 'character', label: 'Character', icon: 'user', stage: 1 },
      { key: 'status', label: 'Status', icon: 'star', stage: 1 },
      { key: 'grimoire', label: 'Grimoire & Skills', icon: 'bookOpen', stage: 1 },
      { key: 'equipment', label: 'Equipment', icon: 'shield', stage: 1 },
      { key: 'career', label: 'Career', icon: 'swords', stage: 1 },
    ],
  },
  {
    title: 'Orang & Tempat',
    items: [
      { key: 'squad', label: 'Squad', icon: 'flag', stage: 1 },
      { key: 'party', label: 'Party & Roh', icon: 'user', stage: 1 },
      { key: 'relationships', label: 'Relationships', icon: 'heart', stage: 1 },
      { key: 'local', label: 'Local', icon: 'footprints', stage: 1 },
      { key: 'lineage', label: 'Lineage', icon: 'clover', stage: 1 },
      { key: 'kingdom', label: 'Kingdom', icon: 'compass', stage: 1 },
      { key: 'market', label: 'Market', icon: 'coin', stage: 1 },
      { key: 'property', label: 'Property', icon: 'home', stage: 1 },
    ],
  },
  {
    title: 'Kisah Anda',
    items: [
      { key: 'chronicle', label: 'Kronik Kerajaan', icon: 'crown', stage: 1 },
      { key: 'journal', label: 'Journal', icon: 'parchment', stage: 1 },
      { key: 'goals', label: 'Goals', icon: 'target', stage: 1 },
    ],
  },
  {
    title: 'Permainan',
    items: [
      { key: 'shop', label: 'Toko Clover', icon: 'coin', stage: 1 },
      { key: 'codes', label: 'Kode Hadiah', icon: 'gift', stage: 1 },
      { key: 'settings', label: 'Settings', icon: 'settings', stage: 1 },
    ],
  },
];

export interface SidebarProps {
  active?: PanelKey | 'life' | null;
  onSelect: (key: PanelKey | 'life') => void;
  className?: string;
  onNavigate?: () => void;
  /** Tampilkan blok merek di puncak sidebar (rail desktop). */
  brand?: boolean;
}

/** Navigasi samping ala BitGrimoire: daftar datar berkelompok, menu tahap lanjut terkunci. */
export function Sidebar({ active, onSelect, className, onNavigate, brand = true }: SidebarProps) {
  return (
    <nav className={`flex flex-col ${className ?? ''}`} aria-label="Navigasi utama permainan">
      {brand && (
        <div className="mb-3 border-b border-amethyst/60 pb-3">
          <div className="flex items-center gap-2">
            <Logo size={32} className="shrink-0 border border-magenta/70" />
            <div className="min-w-0 leading-none">
              <p className="truncate font-display text-[19px] font-bold tracking-wide text-gold">KITAB TAKDIRKU</p>
              <p className="mt-1 text-[9px] font-semibold uppercase tracking-[0.14em] text-rose/80">Clover Kingdom · Kalender Tahunan</p>
            </div>
          </div>
          <div className="mt-2.5 flex gap-1" aria-hidden="true">
            <span className="h-1.5 w-6 bg-gold" />
            <span className="h-1.5 w-2.5 bg-magenta" />
            <span className="h-1.5 w-2.5 bg-amethyst" />
            <span className="h-1.5 w-2.5 bg-amethyst/60" />
          </div>
        </div>
      )}
      <div className="flex flex-col gap-3.5">
        {SECTIONS.map((section) => (
          <div key={section.title}>
            <p className="mb-1 px-2 font-display text-[10px] font-semibold uppercase tracking-[0.16em] text-gold/85">
              {section.title}
            </p>
            <ul className="space-y-px">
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
                      title={locked ? `${item.label} belum tersedia` : item.label}
                    >
                      <Icon
                        name={item.icon}
                        size={14}
                        className={locked ? 'opacity-50' : active === item.key ? 'text-gold' : 'text-steel'}
                      />
                      <span className="flex-1 truncate">{item.label}</span>
                      {locked && <UiIcon name="lock" size={12} fallbackIcon="lock" className="opacity-50" />}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </nav>
  );
}
