import { useEffect, useRef, useState } from 'react';
import { timingMultiplier, timingPosition, type TimingMultiplier } from '../game/timing';
import { Icon } from './Icon';

export interface TimingModalProps {
  title: string;
  onCancel: () => void;
  onDone: (mult: TimingMultiplier) => void;
}

const RESULT_TEXT: Record<TimingMultiplier, string> = {
  2: 'Sempurna! Hasil 2×',
  1: 'Bagus! Hasil 1×',
  0.5: 'Meleset, hasil 0.5×',
};

/**
 * Mini-game Timing (port v5): penanda bergerak bolak-balik; hentikan di zona emas
 * (tepi tengah ±8%) untuk 2×, zona bagus (±22%) untuk 1×, di luar itu 0.5×.
 */
export function TimingModal({ title, onCancel, onDone }: TimingModalProps) {
  const [pos, setPos] = useState(0);
  const [result, setResult] = useState<TimingMultiplier | null>(null);
  const posRef = useRef(0);

  useEffect(() => {
    if (result !== null) return;
    let raf = 0;
    const start = performance.now();
    const run = (t: number) => {
      const p = timingPosition(t - start);
      posRef.current = p;
      setPos(p);
      raf = requestAnimationFrame(run);
    };
    raf = requestAnimationFrame(run);
    return () => cancelAnimationFrame(raf);
  }, [result]);

  const stop = () => {
    if (result !== null) return;
    setResult(timingMultiplier(posRef.current - 50));
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        if (result === null) onCancel();
        return;
      }
      if (event.key === ' ' || event.key === 'Enter') {
        if ((event.target as HTMLElement | null)?.tagName === 'BUTTON') return;
        event.preventDefault();
        if (result === null) stop();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [result, onCancel]);

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-3"
      role="dialog"
      aria-modal="true"
      aria-label={`Mini-game Timing: ${title}`}
    >
      <div className="panel w-full max-w-md space-y-3 p-4 text-center">
        <p className="section-label">Mini-game Timing</p>
        <h2 className="font-display text-2xl leading-tight text-gold">{title}</h2>
        <p className="text-xs leading-relaxed text-steel">Hentikan penanda di zona emas untuk hasil 2×.</p>

        <div className="relative h-7 w-full overflow-hidden rounded-[3px] border-2 border-magenta/70 bg-night" aria-hidden="true">
          <span className="absolute inset-y-0 left-[28%] w-[44%] bg-[#7a5a2e]/70" />
          <span className="absolute inset-y-0 left-[42%] w-[16%] bg-gold/80" />
          <span
            className="absolute inset-y-0 w-[4px] -translate-x-1/2 bg-white"
            style={{ left: `${pos}%` }}
          />
        </div>

        {result === null ? (
          <>
            <button type="button" autoFocus className="btn-primary w-full !py-3 !text-lg" onClick={stop}>
              <Icon name="target" size={18} /> Stop!
            </button>
            <div className="flex items-center justify-between gap-2">
              <button type="button" className="btn-soft !px-3 !py-1.5 !text-xs" onClick={onCancel}>
                Batal
              </button>
              <button type="button" className="btn-soft !px-3 !py-1.5 !text-xs" onClick={() => onDone(1)}>
                Lewati (hasil biasa)
              </button>
            </div>
          </>
        ) : (
          <>
            <p
              role="status"
              className={`font-display text-xl font-bold ${
                result === 2 ? 'text-gold' : result === 1 ? 'text-[#a9f0cf]' : 'text-rose'
              }`}
            >
              {RESULT_TEXT[result]}
            </p>
            <button type="button" autoFocus className="btn-gold w-full !py-3 !text-base" onClick={() => onDone(result)}>
              <Icon name="check" size={16} /> Ambil hasil
            </button>
          </>
        )}
      </div>
    </div>
  );
}
