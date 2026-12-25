// Mini-game Timing (port dari v5): hentikan penanda di zona emas untuk pengali hasil aktivitas.

export type TimingMultiplier = 0.5 | 1 | 2;

/** Setengah lebar zona emas (Sempurna → 2×). */
export const TIMING_GOLD_HALF = 8;
/** Setengah lebar zona bagus (Bagus → 1×). */
export const TIMING_OK_HALF = 22;
/** Pengali yang sah; nilai lain dinormalkan menjadi 1. */
export const TIMING_MULTIPLIERS: readonly TimingMultiplier[] = [0.5, 1, 2];

/**
 * Ubah jarak penanda dari titik tengah (0..100, pusat 50) menjadi pengali hasil.
 * d < 8 → 2×, d < 22 → 1×, selain itu → 0.5×.
 */
export function timingMultiplier(distanceFromCenter: number): TimingMultiplier {
  const d = Math.abs(distanceFromCenter);
  if (d < TIMING_GOLD_HALF) return 2;
  if (d < TIMING_OK_HALF) return 1;
  return 0.5;
}

/** Normalisasi pengali dari UI: hanya 0.5, 1, 2 yang diterima; selain itu 1. */
export function normalizeTimingMultiplier(value: number | undefined): TimingMultiplier {
  return value === 2 || value === 0.5 ? value : 1;
}

/** Posisi penanda 0..100 pada waktu t (ms) sejak mulai — segitiga dua arah, periode 1800 ms. */
export function timingPosition(elapsedMs: number): number {
  const p = (elapsedMs / 9) % 200;
  return p > 100 ? 200 - p : Math.max(0, p);
}
