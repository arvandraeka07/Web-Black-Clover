import type { EffectMap } from '../types/game';

/** Flag permanen bahwa Chapter 3 (Dungeon) sudah dituntaskan pada kehidupan ini. */
export const CHAPTER3_DONE_FLAG = 'chapter3Done';

/** Hadiah tetap saat Chapter 3 selesai. */
export const CHAPTER3_REWARD: EffectMap = { reputation: 8, exp: 90, yul: 250 };

/** Clover yang diterima saat Chapter 3 selesai. */
export const CHAPTER3_CLOVERS = 4;
