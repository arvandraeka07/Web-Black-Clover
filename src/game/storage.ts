import type { GameState, Settings, SlotInfo } from '../types/game';
import { parseSave, serializeState, type ParseResult } from './save';

/** Antarmuka minimal penyimpanan (localStorage atau memori untuk pengujian). */
export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export const AUTOSAVE_KEY = 'bcktk:autosave';
export const SETTINGS_KEY = 'bcktk:settings';
export const SLOT_COUNT = 3;

export function slotKey(index: number): string {
  return `bcktk:slot:${index}`;
}

export const DEFAULT_SETTINGS: Settings = {
  sound: true,
  reduceAnimations: false,
  showHints: true,
};

function safeGet(storage: StorageLike, key: string): string | null {
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(storage: StorageLike, key: string, value: string): boolean {
  try {
    storage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function safeRemove(storage: StorageLike, key: string): void {
  try {
    storage.removeItem(key);
  } catch {
    // diabaikan: penghapusan gagal tidak boleh membuat aplikasi crash
  }
}

/** localStorage browser bila tersedia dan bisa ditulis; null bila tidak. */
export function getBrowserStorage(): StorageLike | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const probe = 'bcktk:probe';
    window.localStorage.setItem(probe, '1');
    window.localStorage.removeItem(probe);
    return window.localStorage;
  } catch {
    return null;
  }
}

/** Penyimpanan memori untuk pengujian. */
export function createMemoryStorage(initial: Record<string, string> = {}): StorageLike {
  const map = new Map<string, string>(Object.entries(initial));
  return {
    getItem: (key) => (map.has(key) ? (map.get(key) as string) : null),
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}

function storageUnavailable(): ParseResult {
  return { ok: false, error: 'Penyimpanan lokal tidak tersedia di browser ini.' };
}

export function loadAutosave(storage: StorageLike | null): ParseResult {
  if (!storage) return storageUnavailable();
  const raw = safeGet(storage, AUTOSAVE_KEY);
  if (raw === null) return { ok: false, error: 'Belum ada simpanan otomatis.' };
  return parseSave(raw);
}

export function saveAutosave(storage: StorageLike | null, state: GameState, savedAt?: string): boolean {
  if (!storage) return false;
  return safeSet(storage, AUTOSAVE_KEY, serializeState(state, savedAt));
}

export function clearAutosave(storage: StorageLike | null): void {
  if (!storage) return;
  safeRemove(storage, AUTOSAVE_KEY);
}

/** Info ringkas simpanan otomatis yang valid, atau null bila tidak ada/rusak. */
export function peekAutosave(storage: StorageLike | null): SlotInfo | null {
  if (!storage) return null;
  const raw = safeGet(storage, AUTOSAVE_KEY);
  if (raw === null) return null;
  const parsed = parseSave(raw);
  if (!parsed.ok) return null;
  return toSlotInfo(0, parsed.state, parsed.savedAt);
}

function toSlotInfo(index: number, state: GameState, savedAt?: string): SlotInfo {
  return {
    index,
    exists: true,
    name: state.character.name,
    age: state.character.age,
    phase: state.phase,
    level: state.character.level,
    savedAt,
    squad: state.character.squad,
  };
}

export function readSlot(storage: StorageLike | null, index: number): ParseResult | null {
  if (!storage) return storageUnavailable();
  const raw = safeGet(storage, slotKey(index));
  if (raw === null) return null;
  return parseSave(raw);
}

export function writeSlot(storage: StorageLike | null, index: number, state: GameState, savedAt?: string): boolean {
  if (!storage) return false;
  if (index < 1 || index > SLOT_COUNT) return false;
  return safeSet(storage, slotKey(index), serializeState(state, savedAt));
}

export function deleteSlot(storage: StorageLike | null, index: number): void {
  if (!storage) return;
  safeRemove(storage, slotKey(index));
}

/** Daftar 3 slot manual beserta status (kosong/valid/rusak). */
export function listSlots(storage: StorageLike | null): SlotInfo[] {
  const out: SlotInfo[] = [];
  for (let i = 1; i <= SLOT_COUNT; i++) {
    if (!storage) {
      out.push({ index: i, exists: false });
      continue;
    }
    const raw = safeGet(storage, slotKey(i));
    if (raw === null) {
      out.push({ index: i, exists: false });
      continue;
    }
    const parsed = parseSave(raw);
    if (parsed.ok) out.push(toSlotInfo(i, parsed.state, parsed.savedAt));
    else out.push({ index: i, exists: true, savedAt: undefined });
  }
  return out;
}

export function loadSettings(storage: StorageLike | null): Settings {
  if (!storage) return { ...DEFAULT_SETTINGS };
  const raw = safeGet(storage, SETTINGS_KEY);
  if (!raw) return { ...DEFAULT_SETTINGS };
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return { ...DEFAULT_SETTINGS };
    const p = parsed as Partial<Settings>;
    return {
      sound: typeof p.sound === 'boolean' ? p.sound : DEFAULT_SETTINGS.sound,
      reduceAnimations: typeof p.reduceAnimations === 'boolean' ? p.reduceAnimations : DEFAULT_SETTINGS.reduceAnimations,
      showHints: typeof p.showHints === 'boolean' ? p.showHints : DEFAULT_SETTINGS.showHints,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(storage: StorageLike | null, settings: Settings): boolean {
  if (!storage) return false;
  return safeSet(storage, SETTINGS_KEY, JSON.stringify(settings));
}
