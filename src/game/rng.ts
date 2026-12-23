// RNG deterministik berbasis seed (mulberry32). State RNG berupa satu angka
// yang disimpan di GameState sehingga urutan acak dapat direproduksi dari save.

export interface RngStep<T> {
  value: T;
  state: number;
}

/** Hasilkan angka acak [0, 1) dan state RNG berikutnya. Fungsi murni. */
export function nextFloat(state: number): RngStep<number> {
  let t = ((state >>> 0) + 0x6d2b79f5) >>> 0;
  let r = Math.imul(t ^ (t >>> 15), 1 | t);
  r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
  const value = ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  return { value, state: t };
}

/** Bilangan bulat acak inklusif [min, max]. */
export function nextInt(state: number, min: number, max: number): RngStep<number> {
  const lo = Math.ceil(Math.min(min, max));
  const hi = Math.floor(Math.max(min, max));
  const step = nextFloat(state);
  const value = lo + Math.floor(step.value * (hi - lo + 1));
  return { value: Math.min(hi, value), state: step.state };
}

/** Pilih satu elemen dari array non-kosong. */
export function pickOne<T>(state: number, items: readonly T[]): RngStep<T> {
  if (items.length === 0) throw new Error('pickOne: daftar kosong');
  const step = nextInt(state, 0, items.length - 1);
  return { value: items[step.value]!, state: step.state };
}

/** Pilih indeks berdasarkan bobot (bobot harus >= 0 dan total > 0). */
export function weightedIndex(state: number, weights: readonly number[]): RngStep<number> {
  const total = weights.reduce((acc, w) => acc + Math.max(0, w), 0);
  if (weights.length === 0 || total <= 0) return { value: 0, state };
  const roll = nextFloat(state);
  let target = roll.value * total;
  let chosen = weights.length - 1;
  for (let i = 0; i < weights.length; i++) {
    target -= Math.max(0, weights[i] ?? 0);
    if (target < 0) {
      chosen = i;
      break;
    }
  }
  return { value: chosen, state: roll.state };
}

/** Buat seed awal dari waktu & angka acak (dipakai saat New Game). */
export function createSeed(now: number = Date.now(), extra: number = Math.random()): number {
  const mixed = (now ^ Math.floor(extra * 0xffffffff)) >>> 0;
  return mixed === 0 ? 0x9e3779b9 : mixed;
}
