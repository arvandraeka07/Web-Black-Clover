import { useEffect, useId, useRef, type ReactNode } from 'react';
import { Icon, type IconName } from './Icon';

export interface ModalProps {
  title: string;
  subtitle?: string;
  icon?: IconName;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  /** Tampilkan sebagai panel di dalam halaman (bukan dialog mengambang). */
  inline?: boolean;
}

const SIZE_CLASS: Record<NonNullable<ModalProps['size']>, string> = {
  sm: 'max-w-sm',
  md: 'max-w-xl',
  lg: 'max-w-3xl',
  xl: 'max-w-5xl',
};

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Dialog modal yang aksesibel: Esc menutup, fokus terkurung di dalam panel, klik latar menutup. */
export function Modal({ title, subtitle, icon, onClose, children, footer, size = 'md', inline = false }: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();

  useEffect(() => {
    if (inline) return;
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const panel = panelRef.current;
    panel?.focus();

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onClose();
        return;
      }
      if (event.key !== 'Tab' || !panel) return;
      const nodes = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (el) => el.offsetParent !== null || el === document.activeElement,
      );
      if (nodes.length === 0) {
        event.preventDefault();
        panel.focus();
        return;
      }
      const first = nodes[0]!;
      const last = nodes[nodes.length - 1]!;
      if (event.shiftKey && (document.activeElement === first || document.activeElement === panel)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('keydown', onKeyDown, true);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus?.();
    };
  }, [onClose, inline]);

  const header = (
    <div className="flex items-start gap-2.5 border-b-2 border-magenta/60 bg-[#0a1512] px-4 py-3">
      {icon && (
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[3px] border border-magenta/70 bg-night/70 text-magenta">
          <Icon name={icon} size={20} />
        </span>
      )}
      <div className="min-w-0 flex-1">
        <h2 id={titleId} className="font-display text-[22px] font-bold leading-tight text-silver">
          {title}
        </h2>
        {subtitle && <p className="mt-0.5 text-[11px] leading-snug text-steel">{subtitle}</p>}
      </div>
      <button
        type="button"
        className="btn-icon"
        onClick={onClose}
        aria-label={inline ? 'Tutup panel, kembali ke Life' : 'Tutup dialog'}
        title={inline ? 'Kembali ke Life' : 'Tutup'}
      >
        <Icon name="close" size={18} />
      </button>
    </div>
  );

  if (inline) {
    return (
      <section className="panel anim-fade overflow-hidden" aria-labelledby={titleId}>
        {header}
        <div className="px-4 py-4 sm:px-5">{children}</div>
        {footer && (
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-amethyst/40 bg-night/60 px-5 py-3">
            {footer}
          </div>
        )}
      </section>
    );
  }

  return (
    <div
      className="anim-fade fixed inset-0 z-50 flex items-end justify-center bg-black/80 sm:items-center sm:p-4"
      onClick={onClose}
      role="presentation"
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`panel anim-rise relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-b-none outline-none sm:rounded-2xl ${SIZE_CLASS[size]}`}
        onClick={(event) => event.stopPropagation()}
      >
        {header}
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && (
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-amethyst/40 bg-night/60 px-5 py-3">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
