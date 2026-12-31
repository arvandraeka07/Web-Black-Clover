import type { GameState, LegacyState, Settings, SlotInfo } from '../types/game';
import { emptyLegacy } from './legacy';
import { parseSave, serializeState, type ParseResult } from './save';

/** Antarmuka minimal penyimpanan (localStorage atau memori untuk pengujian). */
export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export const AUTOSAVE_KEY = 'bcktk:autosave';
/** Tahap 23: simpanan otomatis Mode Sandbox (terpisah agar simpanan utama tidak tertimpa). */
export const SANDBOX_KEY = 'bcktk:sandbox';
/** Arsip warisan lintas kehidupan (terpisah dari simpanan). */
export const LEGACY_KEY = 'bcktk:legacy';
export const SETTINGS_KEY = 'bcktk:settings';
export const SLOT_COUNT = 3;

export function slotKey(index: number): string {
  return `bcktk:slot:${index}`;
}

export const DEFAULT_SETTINGS: Settings = {
  sound: true,
  music: true,
  reduceAnimations: false,
  showHints: true,
  deathRisk: 'legacy',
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

export function loadSandbox(storage: StorageLike | null): ParseResult {
  if (!storage) return storageUnavailable();
  const raw = safeGet(storage, SANDBOX_KEY);
  if (raw === null) return { ok: false, error: 'Belum ada simpanan Sandbox.' };
  return parseSave(raw);
}

export function saveSandbox(storage: StorageLike | null, state: GameState, savedAt?: string): boolean {
  if (!storage) return false;
  return safeSet(storage, SANDBOX_KEY, serializeState(state, savedAt));
}

export function clearSandbox(storage: StorageLike | null): void {
  if (!storage) return;
  safeRemove(storage, SANDBOX_KEY);
}

/** Info ringkas simpanan Sandbox yang valid, atau null bila tidak ada/rusak. */
export function peekSandbox(storage: StorageLike | null): SlotInfo | null {
  if (!storage) return null;
  const raw = safeGet(storage, SANDBOX_KEY);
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

/** Baca arsip warisan lintas kehidupan; warisan kosong bila belum ada atau rusak. */
export function loadLegacy(storage: StorageLike | null): LegacyState {
  if (!storage) return emptyLegacy();
  const raw = safeGet(storage, LEGACY_KEY);
  if (!raw) return emptyLegacy();
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return emptyLegacy();
    const p = parsed as Partial<LegacyState>;
    const lives = typeof p.lives === 'number' && Number.isInteger(p.lives) && p.lives >= 0 ? p.lives : 0;
    const names = Array.isArray(p.names) ? p.names.filter((n): n is string => typeof n === 'string').slice(-8) : [];
    const strings = (v: unknown): string[] =>
      Array.isArray(v) ? v.filter((s): s is string => typeof s === 'string') : [];
    // v17: pasangan & anak yang diwariskan (hanya entri dengan bentuk minimal yang sah).
    const children = Array.isArray(p.children)
      ? p.children.filter((c): c is NonNullable<LegacyState['children']>[number] => {
          if (!isRecord(c) || typeof c.id !== 'string' || typeof c.name !== 'string') return false;
          const b = c.bonus;
          return isRecord(b) && typeof b.maxHp === 'number' && typeof b.maxMana === 'number' && typeof b.magicPower === 'number' && typeof b.luck === 'number';
        })
      : [];
    return {
      lives,
      bestRank: typeof p.bestRank === 'string' ? p.bestRank : '',
      totalReputation: typeof p.totalReputation === 'number' && p.totalReputation >= 0 ? p.totalReputation : 0,
      names,
      // v13: gelar, pusaka, porsi Yul, sebab kematian, usia, catatan sejarah.
      titles: strings(p.titles),
      heirlooms: strings(p.heirlooms),
      inheritedYul: typeof p.inheritedYul === 'number' && p.inheritedYul >= 0 ? p.inheritedYul : 0,
      causeOfDeath: typeof p.causeOfDeath === 'string' ? p.causeOfDeath : '',
      ageAtDeath: typeof p.ageAtDeath === 'number' && p.ageAtDeath >= 0 ? p.ageAtDeath : 0,
      chronicleHighlights: strings(p.chronicleHighlights),
      partnerName: typeof p.partnerName === 'string' ? p.partnerName : undefined,
      children: children.length > 0 ? children : undefined,
      // v18: rebirth — klan/ras/trait & jumlah rebirth tidak boleh hilang saat halaman dimuat ulang.
      rebirths: typeof p.rebirths === 'number' && Number.isInteger(p.rebirths) && p.rebirths >= 0 ? p.rebirths : 0,
      clanId: typeof p.clanId === 'string' && p.clanId ? p.clanId : null,
      raceId: typeof p.raceId === 'string' && p.raceId ? p.raceId : null,
      traits: strings(p.traits),
    };
  } catch {
    return emptyLegacy();
  }
}

/** Tulis arsip warisan lintas kehidupan. */
export function saveLegacy(storage: StorageLike | null, legacy: LegacyState): boolean {
  if (!storage) return false;
  return safeSet(storage, LEGACY_KEY, JSON.stringify(legacy));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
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
      music: typeof p.music === 'boolean' ? p.music : DEFAULT_SETTINGS.music,
      reduceAnimations: typeof p.reduceAnimations === 'boolean' ? p.reduceAnimations : DEFAULT_SETTINGS.reduceAnimations,
      showHints: typeof p.showHints === 'boolean' ? p.showHints : DEFAULT_SETTINGS.showHints,
      // v13: risiko kematian (nilai asing/absen = 'legacy').
      deathRisk: p.deathRisk === 'safe' ? 'safe' : 'legacy',
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(storage: StorageLike | null, settings: Settings): boolean {
  if (!storage) return false;
  return safeSet(storage, SETTINGS_KEY, JSON.stringify(settings));
}
