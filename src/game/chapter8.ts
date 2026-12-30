import type { EffectMap } from '../types/game';

/** Flag permanen bahwa Chapter 8 (Reinkarnasi Elf) sudah dituntaskan pada kehidupan ini. */
export const CHAPTER8_DONE_FLAG = 'chapter8Done';

/** Hadiah tetap saat Chapter 8 selesai. */
export const CHAPTER8_REWARD: EffectMap = { reputation: 18, exp: 210, yul: 600 };

/** Clover yang diterima saat Chapter 8 selesai. */
export const CHAPTER8_CLOVERS = 9;
