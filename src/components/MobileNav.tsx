import type { NavKey } from '../nav';
import { Icon, type IconName } from './Icon';

export interface MobileNavProps {
  active: NavKey | null;
  onSelect: (key: NavKey) => void;
  onOpenMenu: () => void;
}

const ITEMS: { key: NavKey | 'menu'; label: string; icon: IconName }[] = [
  { key: 'life', label: 'Life', icon: 'home' },
  { key: 'actions', label: 'Actions', icon: 'bolt' },
  { key: 'character', label: 'Character', icon: 'user' },
  { key: 'grimoire', label: 'Grimoire', icon: 'bookOpen' },
  { key: 'menu', label: 'Menu', icon: 'menu' },
];

/** Navigasi bawah untuk layar kecil: 5 tujuan utama. */
export function MobileNav({ active, onSelect, onOpenMenu }: MobileNavProps) {
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-amethyst/70 bg-[#07130f] shadow-[0_-10px_24px_-12px_rgba(0,0,0,0.9)] lg:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      aria-label="Navigasi bawah"
    >
      <ul className="mx-auto grid max-w-lg grid-cols-5 gap-1 px-1.5 pb-1 pt-1.5">
        {ITEMS.map((item) => {
          const isActive = item.key !== 'menu' && active === item.key;
          return (
            <li key={item.key}>
              <button
                type="button"
                className={`flex min-h-[52px] w-full flex-col items-center justify-center gap-1 rounded-[6px] border px-1 py-1 text-[10px] font-semibold transition-colors ${
                  isActive
                    ? 'border-rose/50 bg-[#1b7a58] text-white shadow-[0_2px_0_#04100d]'
                    : 'border-transparent text-steel hover:bg-grape hover:text-silver'
                }`}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => (item.key === 'menu' ? onOpenMenu() : onSelect(item.key))}
              >
                <Icon name={item.icon} size={18} className={isActive ? 'text-gold' : undefined} />
                <span className="truncate">{item.label}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
