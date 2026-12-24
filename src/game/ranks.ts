// Tangga pangkat Magic Knights. Pangkat naik dengan menyelesaikan misi pasukan
// dan mengumpulkan reputasi; puncaknya gelar Wizard King.

export interface RankStep {
  name: string;
  /** Jumlah misi pasukan yang harus selesai. */
  missions: number;
  /** Reputasi minimum. */
  reputation: number;
}

export const RANKS: RankStep[] = [
  { name: 'Junior Kelas 5', missions: 0, reputation: 0 },
  { name: 'Junior Kelas 4', missions: 3, reputation: 20 },
  { name: 'Junior Kelas 3', missions: 6, reputation: 36 },
  { name: 'Junior Kelas 2', missions: 10, reputation: 56 },
  { name: 'Junior Kelas 1', missions: 15, reputation: 80 },
  { name: 'Knight Senior', missions: 21, reputation: 110 },
  { name: 'Knight Elit', missions: 28, reputation: 145 },
  { name: 'Kandidat Wizard King', missions: 36, reputation: 185 },
  { name: 'Wizard King', missions: 45, reputation: 230 },
];

export const FINAL_RANK_INDEX = RANKS.length - 1;

/** Indeks pangkat dari nama; nama tak dikenal dianggap pangkat terendah. */
export function rankIndex(rank: string): number {
  const found = RANKS.findIndex((r) => r.name === rank);
  return found < 0 ? 0 : found;
}

export function rankName(index: number): string {
  return RANKS[Math.max(0, Math.min(RANKS.length - 1, index))]!.name;
}

/** Indeks pangkat tertinggi yang layak dicapai dari jumlah misi & reputasi. */
export function earnedRankIndex(missionsDone: number, reputation: number): number {
  let earned = 0;
  RANKS.forEach((step, index) => {
    if (missionsDone >= step.missions && reputation >= step.reputation) earned = index;
  });
  return earned;
}

/** Progres menuju pangkat berikutnya (0..1), atau 1 bila sudah Wizard King. */
export function promotionProgress(rank: string, missionsDone: number, reputation: number): { next: RankStep | null; ratio: number } {
  const current = rankIndex(rank);
  const next = RANKS[current + 1] ?? null;
  if (!next) return { next: null, ratio: 1 };
  const missionRatio = next.missions > 0 ? Math.min(1, missionsDone / next.missions) : 1;
  const repRatio = next.reputation > 0 ? Math.min(1, Math.max(0, reputation) / next.reputation) : 1;
  return { next, ratio: Math.min(missionRatio, repRatio) };
}
