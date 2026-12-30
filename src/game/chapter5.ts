import type { EffectMap } from '../types/game';

/** Flag permanen bahwa Chapter 5 (Kuil Bawah Laut) sudah dituntaskan pada kehidupan ini. */
export const CHAPTER5_DONE_FLAG = 'chapter5Done';

/** Hadiah tetap saat Chapter 5 selesai. */
export const CHAPTER5_REWARD: EffectMap = { reputation: 12, exp: 150, yul: 420 };

/** Clover yang diterima saat Chapter 5 selesai. */
export const CHAPTER5_CLOVERS = 6;
