import type { EffectMap } from '../types/game';

/** Flag permanen bahwa Chapter 2 (Misi Pertama) sudah dituntaskan pada kehidupan ini. */
export const CHAPTER2_DONE_FLAG = 'chapter2Done';

/** Hadiah tetap saat Chapter 2 selesai. */
export const CHAPTER2_REWARD: EffectMap = { reputation: 6, exp: 60, yul: 150 };

/** Clover yang diterima saat Chapter 2 selesai. */
export const CHAPTER2_CLOVERS = 3;
