import type { EffectMap } from '../types/game';

/** Flag permanen bahwa Chapter 6 (Hutan Penyihir) sudah dituntaskan pada kehidupan ini. */
export const CHAPTER6_DONE_FLAG = 'chapter6Done';

/** Hadiah tetap saat Chapter 6 selesai. */
export const CHAPTER6_REWARD: EffectMap = { reputation: 14, exp: 170, yul: 480 };

/** Clover yang diterima saat Chapter 6 selesai. */
export const CHAPTER6_CLOVERS = 7;
