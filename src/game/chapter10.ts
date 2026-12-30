import type { EffectMap } from '../types/game';

/** Flag permanen bahwa Chapter 10 (Spade Kingdom) sudah dituntaskan pada kehidupan ini. */
export const CHAPTER10_DONE_FLAG = 'chapter10Done';

/** Hadiah tetap saat Chapter 10 selesai. */
export const CHAPTER10_REWARD: EffectMap = { reputation: 22, exp: 250, yul: 720 };

/** Clover yang diterima saat Chapter 10 selesai. */
export const CHAPTER10_CLOVERS = 11;
