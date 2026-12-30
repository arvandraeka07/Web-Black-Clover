import type { EffectMap } from '../types/game';

/** Flag permanen bahwa Chapter 11 (Takdir Terakhir) sudah dituntaskan pada kehidupan ini. */
export const CHAPTER11_DONE_FLAG = 'chapter11Done';

/** Hadiah tetap saat Chapter 11 selesai. */
export const CHAPTER11_REWARD: EffectMap = { reputation: 24, exp: 270, yul: 780 };

/** Clover yang diterima saat Chapter 11 selesai. */
export const CHAPTER11_CLOVERS = 12;
