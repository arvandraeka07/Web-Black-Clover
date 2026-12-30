import type { EffectMap } from '../types/game';

/** Flag permanen bahwa Chapter 9 (Heart Kingdom) sudah dituntaskan pada kehidupan ini. */
export const CHAPTER9_DONE_FLAG = 'chapter9Done';

/** Hadiah tetap saat Chapter 9 selesai. */
export const CHAPTER9_REWARD: EffectMap = { reputation: 20, exp: 230, yul: 660 };

/** Clover yang diterima saat Chapter 9 selesai. */
export const CHAPTER9_CLOVERS = 10;
