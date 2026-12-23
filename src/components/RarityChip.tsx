import { RARITY_LABELS } from '../data';
import type { Rarity } from '../types/game';

const TONE: Record<Rarity, string> = {
  umum: 'border-steel/60 bg-night/60 text-silver',
  'tidak-biasa': 'border-[#5fe0a0]/60 bg-[#5fe0a0]/10 text-[#a9f0cf]',
  langka: 'border-[#7fd0ff]/60 bg-[#7fd0ff]/10 text-[#bfe6ff]',
  epik: 'border-[#b18cff]/60 bg-[#b18cff]/15 text-[#d9c8ff]',
  legendaris: 'border-gold/70 bg-gold/15 text-gold',
  mitos: 'border-magenta/70 bg-magenta/15 text-rose',
};

/** Kelas warna untuk tiap tingkat kelangkaan (dipakai juga di kartu pilihan). */
export function rarityTone(rarity: Rarity): string {
  return TONE[rarity];
}

export interface RarityChipProps {
  rarity: Rarity;
  className?: string;
}

/** Lencana kelangkaan: Umum, Tidak Biasa, Langka, Epik, Legendaris, Mitos. */
export function RarityChip({ rarity, className }: RarityChipProps) {
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${TONE[rarity]} ${className ?? ''}`}
    >
      {RARITY_LABELS[rarity]}
    </span>
  );
}
