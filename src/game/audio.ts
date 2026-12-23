// Efek suara Web Audio API (disintesis, tanpa berkas audio). Opsional: semua
// pemanggilan dibungkus try/catch sehingga tidak pernah membuat aplikasi crash.

export type SfxName =
  | 'click'
  | 'confirm'
  | 'cancel'
  | 'hit'
  | 'magic'
  | 'grimoire'
  | 'victory'
  | 'defeat'
  | 'levelup'
  | 'coin';

let audioCtx: AudioContext | null = null;
let muted = false;

export function setAudioMuted(value: boolean): void {
  muted = value;
}

export function isAudioMuted(): boolean {
  return muted;
}

function getContext(): AudioContext | null {
  if (muted) return null;
  try {
    if (typeof window === 'undefined') return null;
    const w = window as typeof window & { webkitAudioContext?: typeof AudioContext };
    const Ctor = window.AudioContext ?? w.webkitAudioContext;
    if (!Ctor) return null;
    if (!audioCtx) audioCtx = new Ctor();
    if (audioCtx.state === 'suspended') void audioCtx.resume();
    return audioCtx;
  } catch {
    return null;
  }
}

interface ToneSpec {
  freq: number;
  /** Nada akhir untuk sweep frekuensi (opsional). */
  endFreq?: number;
  /** Waktu mulai relatif terhadap awal efek (detik). */
  at?: number;
  duration?: number;
  type?: OscillatorType;
  gain?: number;
}

function scheduleTone(ac: AudioContext, spec: ToneSpec): void {
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = spec.type ?? 'sine';
  const start = ac.currentTime + (spec.at ?? 0);
  const duration = spec.duration ?? 0.12;
  const level = spec.gain ?? 0.08;
  osc.frequency.setValueAtTime(Math.max(20, spec.freq), start);
  if (spec.endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, spec.endFreq), start + duration);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(level, start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(start);
  osc.stop(start + duration + 0.03);
}

const SFX: Record<SfxName, ToneSpec[]> = {
  click: [{ freq: 520, endFreq: 640, duration: 0.06, type: 'triangle', gain: 0.06 }],
  confirm: [
    { freq: 523, duration: 0.09, type: 'triangle' },
    { freq: 784, at: 0.07, duration: 0.12, type: 'triangle' },
  ],
  cancel: [{ freq: 330, endFreq: 220, duration: 0.12, type: 'triangle', gain: 0.06 }],
  hit: [
    { freq: 190, endFreq: 70, duration: 0.16, type: 'sawtooth', gain: 0.09 },
    { freq: 90, endFreq: 45, duration: 0.2, type: 'square', gain: 0.04 },
  ],
  magic: [
    { freq: 660, endFreq: 1180, duration: 0.18, type: 'sine', gain: 0.07 },
    { freq: 990, endFreq: 1480, at: 0.05, duration: 0.16, type: 'triangle', gain: 0.04 },
  ],
  grimoire: [
    { freq: 196, endFreq: 392, duration: 0.5, type: 'sine', gain: 0.09 },
    { freq: 293, at: 0.25, duration: 0.4, type: 'triangle', gain: 0.06 },
    { freq: 587, at: 0.45, duration: 0.5, type: 'sine', gain: 0.06 },
  ],
  victory: [
    { freq: 523, duration: 0.16, type: 'triangle' },
    { freq: 659, at: 0.13, duration: 0.16, type: 'triangle' },
    { freq: 784, at: 0.26, duration: 0.16, type: 'triangle' },
    { freq: 1046, at: 0.39, duration: 0.4, type: 'triangle', gain: 0.09 },
  ],
  defeat: [
    { freq: 392, duration: 0.22, type: 'triangle', gain: 0.07 },
    { freq: 311, at: 0.2, duration: 0.22, type: 'triangle', gain: 0.07 },
    { freq: 233, at: 0.4, duration: 0.45, type: 'triangle', gain: 0.07 },
  ],
  levelup: [
    { freq: 440, duration: 0.12, type: 'square', gain: 0.04 },
    { freq: 554, at: 0.1, duration: 0.12, type: 'square', gain: 0.04 },
    { freq: 659, at: 0.2, duration: 0.12, type: 'square', gain: 0.04 },
    { freq: 880, at: 0.3, duration: 0.3, type: 'triangle', gain: 0.07 },
  ],
  coin: [
    { freq: 988, duration: 0.08, type: 'square', gain: 0.04 },
    { freq: 1319, at: 0.07, duration: 0.16, type: 'square', gain: 0.04 },
  ],
};

/** Mainkan efek suara berdasarkan nama. Aman dipanggil kapan pun (tidak melempar error). */
export function playSfx(name: SfxName): void {
  const ac = getContext();
  if (!ac) return;
  try {
    for (const spec of SFX[name]) scheduleTone(ac, spec);
  } catch {
    // audio bersifat opsional
  }
}
