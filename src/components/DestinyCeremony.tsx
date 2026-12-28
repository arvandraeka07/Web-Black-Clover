import { useEffect, useRef, useState } from 'react';
import { ATTRIBUTES, NATURES, ORIGINS, getAttribute, getNature, getOrigin } from '../data';
import {
  ORIGIN_RARITY,
  canSpin,
  emptyLocks,
  rollDestiny,
  type DestinyKey,
  type DestinyLocks,
  type DestinyRolls,
} from '../game/destiny';
import { useGame } from '../state/GameContext';
import { Icon } from './Icon';
import { OddsScreen } from './OddsScreen';
import { RarityChip } from './RarityChip';

export interface DestinyCeremonyProps {
  initial: DestinyRolls;
  spinsLeft: number;
  /** Dipanggil sekali setiap putaran terpakai (parent mengurangi sisa putaran). */
  onSpend: () => void;
  /** Hasil undian diterapkan langsung ke form (agar tidak hilang bila ditutup). */
  onRolled: (rolls: DestinyRolls) => void;
  onAccept: () => void;
  onManual: () => void;
}

const SLOT_LABEL: Record<DestinyKey, string> = {
  attribute: 'Grimoire',
  nature: 'Sifat',
  origin: 'Asal Keluarga',
};

const SLOT_HELP: Record<DestinyKey, string> = {
  attribute: 'Buku sihir yang memilihmu di Menara Grimoire.',
  nature: 'Watak bawaan yang memengaruhi statistik awal.',
  origin: 'Latar keluarga tempat kamu dilahirkan.',
};

function randomRolls(locks: DestinyLocks, keep: DestinyRolls): DestinyRolls {
  const pick = <T,>(items: readonly T[]): T => items[Math.floor(Math.random() * items.length)]!;
  return {
    attribute: locks.attribute ? keep.attribute : pick(ATTRIBUTES).id,
    nature: locks.nature ? keep.nature : pick(NATURES).id,
    origin: locks.origin ? keep.origin : pick(ORIGINS).id,
  };
}

function slotRarity(key: DestinyKey, rolls: DestinyRolls) {
  if (key === 'attribute') return getAttribute(rolls.attribute)?.rarity ?? 'umum';
  if (key === 'nature') return getNature(rolls.nature)?.rarity ?? 'umum';
  return ORIGIN_RARITY[rolls.origin] ?? 'umum';
}

function slotDetail(key: DestinyKey, rolls: DestinyRolls): string {
  if (key === 'attribute') {
    const attr = getAttribute(rolls.attribute);
    return attr ? `${attr.grimoireName} · ${attr.style.split('.')[0] ?? attr.style}` : '';
  }
  if (key === 'nature') return getNature(rolls.nature)?.effectText ?? '';
  return getOrigin(rolls.origin)?.effectsDescription.join(' · ') ?? '';
}

function slotName(key: DestinyKey, rolls: DestinyRolls): string {
  if (key === 'attribute') return getAttribute(rolls.attribute)?.name ?? rolls.attribute;
  if (key === 'nature') return getNature(rolls.nature)?.name ?? rolls.nature;
  return getOrigin(rolls.origin)?.name ?? rolls.origin;
}

/** Upacara Takdir: layar penuh undian ala spin — kunci hasil bagus, putar sisanya, terima takdir. */
export function DestinyCeremony({
  initial,
  spinsLeft,
  onSpend,
  onRolled,
  onAccept,
  onManual,
}: DestinyCeremonyProps) {
  const { play } = useGame();
  const [display, setDisplay] = useState<DestinyRolls>(initial);
  const [locks, setLocks] = useState<DestinyLocks>(() => emptyLocks());
  const [phase, setPhase] = useState<'idle' | 'rolling' | 'done'>('idle');
  const [seed, setSeed] = useState(() => ((Date.now() ^ 0x9e3779b9) >>> 0) || 7);
  const [lastRolled, setLastRolled] = useState<DestinyKey[]>([]);
  const [oddsOpen, setOddsOpen] = useState(false);
  const finalRef = useRef<DestinyRolls>(initial);
  const rolledRef = useRef<DestinyKey[]>([]);

  useEffect(() => {
    if (phase !== 'rolling') return;
    const timer = window.setInterval(() => {
      setDisplay(randomRolls(locks, finalRef.current));
    }, 75);
    const done = window.setTimeout(() => {
      window.clearInterval(timer);
      setDisplay(finalRef.current);
      setLastRolled(rolledRef.current);
      setPhase('done');
      onRolled(finalRef.current);
      play('magic');
    }, 950);
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(done);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const rolling = phase === 'rolling';
  const canRoll = !rolling && canSpin(locks, spinsLeft);
  const allLocked = locks.attribute && locks.nature && locks.origin;

  const spin = () => {
    if (!canRoll) return;
    play('click');
    const res = rollDestiny(locks, display, seed);
    finalRef.current = res.rolls;
    rolledRef.current = res.rolled;
    setSeed(res.rngState);
    onSpend();
    setLastRolled([]);
    setPhase('rolling');
  };

  const toggleLock = (key: DestinyKey) => {
    if (rolling) return;
    play('click');
    setLocks((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-black/85 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Upacara Takdir"
    >
      <div className="mx-auto flex min-h-full w-full max-w-4xl items-center px-3 py-6 sm:px-6">
        <section className="panel relative w-full overflow-hidden !rounded-2xl !border-gold/60 p-4 sm:p-6">
          <div
            className="pointer-events-none absolute -top-24 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full bg-gold/20 blur-3xl"
            aria-hidden="true"
          />
          <header className="relative text-center">
            <p className="section-label !text-gold">Spin · Grimoire · Sifat · Asal</p>
            <h1 className="mt-1 font-display text-3xl leading-none text-gold text-shadow-gold sm:text-4xl">
              Upacara Takdir
            </h1>
            <p className="mx-auto mt-2 max-w-xl text-xs leading-relaxed text-steel">
              Langit di atas Menara Grimoire berputar. Kamu punya{' '}
              <span className="font-semibold text-gold">{spinsLeft} putaran</span>. Kunci hasil yang kamu suka, lalu
              putar lagi untuk slot lain — atau terima takdir apa adanya.
            </p>
          </header>

          <div className="relative mt-4 grid gap-2.5 sm:grid-cols-3" role="group" aria-label="Tiga slot takdir">
            {(Object.keys(SLOT_LABEL) as DestinyKey[]).map((key) => {
              const rarity = slotRarity(key, display);
              const locked = locks[key];
              const fresh = phase === 'done' && lastRolled.includes(key);
              const highRarity = rarity === 'epik' || rarity === 'legendaris' || rarity === 'mitos';
              return (
                <article
                  key={key}
                  className={`relative flex flex-col rounded-xl border-2 p-3 transition-all duration-200 ${
                    locked
                      ? 'border-gold bg-gold/10'
                      : highRarity && phase !== 'idle'
                        ? 'border-gold/70 bg-gradient-to-b from-gold/15 to-night/60'
                        : 'border-amethyst/50 bg-night/60'
                  } ${fresh ? 'animate-pop ring-2 ring-gold/60' : ''} ${rolling && !locked ? 'anim-shake' : ''}`}
                  aria-label={`${SLOT_LABEL[key]}: ${slotName(key, display)}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="section-label !mb-0 !text-[10px]">{SLOT_LABEL[key]}</p>
                    <RarityChip rarity={rarity} className="!px-1.5 !py-0 !text-[9px]" />
                  </div>
                  <p
                    className={`mt-2 break-words font-display text-2xl leading-tight ${
                      rolling && !locked ? 'text-gold/70 blur-[0.6px]' : 'text-gold'
                    }`}
                  >
                    {slotName(key, display)}
                  </p>
                  <p className="mt-1 min-h-[2.5rem] text-[10px] leading-relaxed text-steel">
                    {rolling && !locked ? 'Mengundi…' : slotDetail(key, display)}
                  </p>
                  <p className="mt-1 text-[10px] leading-snug text-steel/80">{SLOT_HELP[key]}</p>
                  <button
                    type="button"
                    className={`mt-2 flex w-full items-center justify-center gap-1.5 rounded-[6px] border px-2 py-1.5 text-[11px] font-semibold transition-colors ${
                      locked
                        ? 'border-gold bg-gold/20 text-gold'
                        : 'border-amethyst/50 bg-night/50 text-steel hover:border-amethyst hover:text-silver'
                    } disabled:opacity-50`}
                    aria-pressed={locked}
                    disabled={rolling}
                    onClick={() => toggleLock(key)}
                  >
                    <Icon name={locked ? 'lock' : 'unlock'} size={12} /> {locked ? 'Terkunci' : 'Kunci'}
                  </button>
                </article>
              );
            })}
          </div>

          <div className="relative mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-center">
            <button
              type="button"
              className="btn-gold !px-5 !py-2.5 !text-sm"
              disabled={!canRoll}
              onClick={spin}
              title={allLocked ? 'Semua slot terkunci — buka satu kunci untuk memutar lagi' : 'Undi ulang slot yang tidak dikunci'}
            >
              <Icon name="refresh" size={15} />{' '}
              {rolling
                ? 'Mengundi…'
                : spinsLeft <= 0
                  ? 'Putaran habis'
                  : allLocked
                    ? 'Semua terkunci'
                    : `Putar Takdir · sisa ${spinsLeft}`}
            </button>
            <button
              type="button"
              className="btn-soft !px-4 !py-2.5 !text-sm"
              disabled={rolling}
              onClick={() => {
                play('confirm');
                onAccept();
              }}
            >
              <Icon name="check" size={15} /> Terima Takdir
            </button>
            <button
              type="button"
              className="btn-soft !px-4 !py-2.5 !text-sm"
              disabled={rolling}
              onClick={() => {
                play('cancel');
                onManual();
              }}
            >
              <Icon name="parchment" size={15} /> Pilih Manual
            </button>
            <button
              type="button"
              className="btn-soft !px-4 !py-2.5 !text-sm"
              disabled={rolling}
              onClick={() => {
                play('click');
                setOddsOpen(true);
              }}
            >
              <Icon name="orbit" size={15} /> Lihat Peluang
            </button>
          </div>

          <p className="relative mt-3 text-center text-[10px] leading-relaxed text-steel" role="status">
            {rolling
              ? 'Takdir sedang berputar…'
              : phase === 'done'
                ? 'Hasil undian diterapkan ke formulir di bawah. Kamu masih bisa mengubahnya sebelum memulai.'
                : 'Putaran tambahan didapat dari jumlah rebirth. Hasil undian hanya memengaruhi pembukaan ini.'}
          </p>
          <p className="relative mt-1 text-center text-[10px] text-steel/80">
            <Icon name="info" size={11} className="inline" /> Garis keturunan keluarga tetap diundi saat kamu menekan
            “Mulai Petualangan”.
          </p>
        </section>
      </div>
      {oddsOpen && <OddsScreen onClose={() => setOddsOpen(false)} />}
    </div>
  );
}
