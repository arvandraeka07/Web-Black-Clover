import { describe, expect, it } from 'vitest';
import { BGM_LOOP_SECONDS, BGM_VOLUME, bgmPattern, isBgmRunning, startBgm, stopBgm } from './bgm';

describe('Musik latar — pola BGM (Tahap 24)', () => {
  it('pola deterministik: 16 pad + 10 melodi dalam satu loop 16 detik', () => {
    const a = bgmPattern();
    const b = bgmPattern();
    expect(a).toEqual(b);
    expect(a.filter((n) => n.voice === 'pad')).toHaveLength(16);
    expect(a.filter((n) => n.voice === 'pluck')).toHaveLength(10);
    expect(a).toHaveLength(26);
  });

  it('semua not berada di dalam loop, berfrekuensi audible, dan bervolume pelan', () => {
    for (const note of bgmPattern()) {
      expect(note.at).toBeGreaterThanOrEqual(0);
      expect(note.at).toBeLessThan(BGM_LOOP_SECONDS);
      expect(note.at + note.duration).toBeLessThanOrEqual(BGM_LOOP_SECONDS + 0.2);
      expect(note.freq).toBeGreaterThanOrEqual(60);
      expect(note.freq).toBeLessThanOrEqual(1000);
      expect(note.gain).toBeGreaterThan(0);
      expect(note.gain).toBeLessThanOrEqual(0.06);
      expect(note.duration).toBeGreaterThan(0.5);
    }
    expect(BGM_VOLUME).toBeGreaterThan(0);
    expect(BGM_VOLUME).toBeLessThanOrEqual(1);
  });

  it('startBgm/stopBgm aman tanpa Web Audio (lingkungan uji) dan status tetap konsisten', () => {
    expect(isBgmRunning()).toBe(false);
    startBgm();
    // Tanpa AudioContext (jsdom), BGM tidak berjalan dan tidak melempar error.
    expect(typeof isBgmRunning()).toBe('boolean');
    stopBgm();
    expect(isBgmRunning()).toBe(false);
  });
});
