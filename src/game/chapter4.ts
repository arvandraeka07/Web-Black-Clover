import type { EffectMap } from '../types/game';

/** Flag permanen bahwa Chapter 4 (Serangan Ibu Kota) sudah dituntaskan pada kehidupan ini. */
export const CHAPTER4_DONE_FLAG = 'chapter4Done';

/** Hadiah tetap saat Chapter 4 selesai. */
export const CHAPTER4_REWARD: EffectMap = { reputation: 10, exp: 120, yul: 350 };

/** Clover yang diterima saat Chapter 4 selesai. */
export const CHAPTER4_CLOVERS = 5;
