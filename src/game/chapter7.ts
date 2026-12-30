import type { EffectMap } from '../types/game';

/** Flag permanen bahwa Chapter 7 (Royal Knights) sudah dituntaskan pada kehidupan ini. */
export const CHAPTER7_DONE_FLAG = 'chapter7Done';

/** Hadiah tetap saat Chapter 7 selesai. */
export const CHAPTER7_REWARD: EffectMap = { reputation: 16, exp: 190, yul: 540 };

/** Clover yang diterima saat Chapter 7 selesai. */
export const CHAPTER7_CLOVERS = 8;
