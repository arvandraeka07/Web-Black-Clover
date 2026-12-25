import { RARITY_LABELS } from '../data';
import type { Rarity } from '../types/game';

const TONE: Record<Rarity, string> = {
  umum: 'border-steel/60 bg-night/60 text-silver',
  'tidak-biasa': 'border-[#7ff0bd]/60 bg-[#7ff0bd]/10 text-[#c5f0dc]',
  langka: 'border-[#6fb7e0]/60 bg-[#6fb7e0]/10 text-[#c5e8f8]',
  epik: 'border-[#e8b24a]/60 bg-[#e8b24a]/15 text-[#ffe2a8]',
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
