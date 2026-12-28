// Tahap 24: Musik latar (BGM) ambient yang disintesis langsung dengan Web Audio API —
// tanpa berkas audio. Pola deterministik 16 detik: pad akor lembut + melodi pentatonik.
// Semua pemanggilan dibungkus try/catch agar audio tidak pernah membuat aplikasi crash.

export type BgmVoice = 'pad' | 'pluck';

export interface BgmNote {
  freq: number;
  /** Waktu relatif terhadap awal loop (detik). */
  at: number;
  duration: number;
  type: OscillatorType;
  gain: number;
  voice: BgmVoice;
}

export const BGM_LOOP_SECONDS = 16;
export const BGM_VOLUME = 0.9;

/** Akor (frekuensi Hz) — Dm, Bb, F, C: hangat dan tenang. */
const CHORDS: number[][] = [
  [146.83, 174.61, 220.0, 293.66],
  [116.54, 146.83, 174.61, 233.08],
  [87.31, 130.81, 174.61, 220.0],
  [130.81, 164.81, 196.0, 261.63],
];

/** Melodi pentatonik D (D F G A C) satu nada per detik; null = jeda. */
const MELODY: (number | null)[] = [
  440.0, null, 523.25, 587.33, 440.0, null, 392.0, null,
  349.23, 440.0, null, 392.0, 293.66, null, 329.63, null,
];

/** Pola not BGM yang deterministik untuk satu loop penuh (16 detik). */
export function bgmPattern(): BgmNote[] {
  const notes: BgmNote[] = [];
  const chordLength = BGM_LOOP_SECONDS / CHORDS.length;
  CHORDS.forEach((chord, chordIndex) => {
    const start = chordIndex * chordLength;
    chord.forEach((freq, i) => {
      notes.push({
        freq,
        at: start + i * 0.04,
        duration: chordLength - 0.25,
        type: 'sine',
        gain: i === 0 ? 0.05 : 0.032,
        voice: 'pad',
      });
    });
  });
  MELODY.forEach((freq, i) => {
    if (freq === null) return;
    notes.push({ freq, at: i, duration: 1.15, type: 'triangle', gain: 0.04, voice: 'pluck' });
  });
  return notes;
}

let bgmCtx: AudioContext | null = null;
let bgmMaster: GainNode | null = null;
let bgmTimer: number | null = null;
let bgmNextStart = 0;
let bgmRunning = false;

function safeClose(): void {
  if (bgmTimer !== null) {
    window.clearInterval(bgmTimer);
    bgmTimer = null;
  }
  try {
    bgmMaster?.disconnect();
  } catch {
    // diabaikan
  }
  bgmMaster = null;
  try {
    if (bgmCtx && bgmCtx.state !== 'closed') void bgmCtx.close();
  } catch {
    // diabaikan
  }
  bgmCtx = null;
}

function scheduleNote(ac: AudioContext, master: GainNode, note: BgmNote, startAt: number): void {
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  const start = startAt + note.at;
  const end = start + note.duration;
  osc.type = note.type;
  osc.frequency.setValueAtTime(Math.max(20, note.freq), start);
  gain.gain.setValueAtTime(0.0001, start);
  if (note.voice === 'pad') {
    gain.gain.linearRampToValueAtTime(note.gain, start + 0.9);
    gain.gain.setValueAtTime(note.gain, Math.max(start + 0.9, end - 0.9));
    gain.gain.linearRampToValueAtTime(0.0001, end);
  } else {
    gain.gain.linearRampToValueAtTime(note.gain, start + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
  }
  osc.connect(gain);
  gain.connect(master);
  osc.start(start);
  osc.stop(end + 0.05);
}

function scheduleLoop(startAt: number): void {
  if (!bgmCtx || !bgmMaster) return;
  for (const note of bgmPattern()) scheduleNote(bgmCtx, bgmMaster, note, startAt);
}

/** Mulai musik latar (aman dipanggil berulang; tidak melakukan apa pun bila sudah berjalan). */
export function startBgm(): void {
  if (bgmRunning) return;
  try {
    if (typeof window === 'undefined') return;
    const w = window as typeof window & { webkitAudioContext?: typeof AudioContext };
    const Ctor = window.AudioContext ?? w.webkitAudioContext;
    if (!Ctor) return;
    const ac = new Ctor();
    if (ac.state === 'suspended') void ac.resume();
    const master = ac.createGain();
    master.gain.value = BGM_VOLUME;
    master.connect(ac.destination);
    bgmCtx = ac;
    bgmMaster = master;
    bgmRunning = true;
    bgmNextStart = ac.currentTime + 0.15;
    scheduleLoop(bgmNextStart);
    bgmNextStart += BGM_LOOP_SECONDS;
    bgmTimer = window.setInterval(() => {
      if (!bgmRunning || !bgmCtx) return;
      // Jadwalkan loop berikutnya 3 detik sebelum loop berjalan selesai.
      if (bgmCtx.currentTime > bgmNextStart - 3) {
        scheduleLoop(bgmNextStart);
        bgmNextStart += BGM_LOOP_SECONDS;
      }
    }, 1000);
  } catch {
    bgmRunning = false;
    safeClose();
  }
}

/** Hentikan musik latar dan tutup AudioContext-nya. */
export function stopBgm(): void {
  bgmRunning = false;
  safeClose();
}

/** Apakah BGM sedang berjalan (dipakai pengujian & UI). */
export function isBgmRunning(): boolean {
  return bgmRunning;
}
