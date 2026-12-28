import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
} from 'react';
import type { SfxName } from '../game/audio';
import { playSfx, setAudioMuted } from '../game/audio';
import { startBgm, stopBgm } from '../game/bgm';
import { validateCharacterInput } from '../game/progression';
import { createNewGame, gameReducer, type GameAction } from '../game/reducer';
import {
  getBrowserStorage,
  loadAutosave,
  loadLegacy,
  loadSandbox,
  loadSettings,
  peekAutosave,
  peekSandbox,
  saveAutosave,
  saveLegacy,
  saveSandbox,
  saveSettings,
  type StorageLike,
} from '../game/storage';
import { createSandboxState, isSandbox, type SandboxConfig } from '../game/sandbox';
import { buildYearRecap, isYearRollover, type YearRecap } from '../game/recap';
import { emptyLegacy } from '../game/legacy';
import type { CharacterInput, GameState, LegacyState, Settings, SlotInfo } from '../types/game';

export type RootAction = GameAction | { type: 'CLEAR_GAME' };

/** Reducer akar: membungkus gameReducer dengan state null (di halaman judul). */
function rootReducer(state: GameState | null, action: RootAction): GameState | null {
  if (action.type === 'CLEAR_GAME') return null;
  if (action.type === 'LOAD_STATE') return action.state;
  if (action.type === 'NEW_GAME') {
    if (validateCharacterInput(action.input)) return state;
    const carried = action.inheritBonus === false ? emptyLegacy() : (action.legacy ?? state?.legacy ?? emptyLegacy());
    return createNewGame(action.input, action.seed, action.createdAt ?? new Date().toISOString(), carried);
  }
  if (!state) return state;
  return gameReducer(state, action);
}

export interface GameContextValue {
  state: GameState | null;
  dispatch: Dispatch<GameAction>;
  startNewGame: (input: CharacterInput, seed?: number, inheritBonus?: boolean) => void;
  continueGame: () => { ok: boolean; error?: string };
  loadFromState: (state: GameState) => void;
  exitToHome: () => void;
  autosaveInfo: SlotInfo | null;
  refreshAutosaveInfo: () => void;
  /** Warisan tersimpan di arsip terpisah (dipakai layar Beranda & Pembuatan Karakter). */
  legacy: LegacyState;
  settings: Settings;
  updateSettings: (patch: Partial<Settings>) => void;
  play: (name: SfxName) => void;
  storage: StorageLike | null;
  /** Tahap 19: ringkasan tahun yang baru selesai (tampil sebagai modal di dashboard). */
  yearRecap: YearRecap | null;
  dismissYearRecap: () => void;
  /** Tahap 23: Mode Sandbox — info simpanan terpisah, mulai, dan lanjutkan. */
  sandboxInfo: SlotInfo | null;
  startSandbox: (config: Partial<SandboxConfig>) => void;
  continueSandbox: () => { ok: boolean; error?: string };
}

const GameContext = createContext<GameContextValue | null>(null);

export function GameProvider({ children }: { children: ReactNode }) {
  const [storage] = useState<StorageLike | null>(() => getBrowserStorage());
  const [state, rawDispatch] = useReducer(rootReducer, null);
  const [settings, setSettings] = useState<Settings>(() => loadSettings(storage));
  const [autosaveInfo, setAutosaveInfo] = useState<SlotInfo | null>(() => peekAutosave(storage));
  const [legacy, setLegacy] = useState<LegacyState>(() => loadLegacy(storage));
  const [yearRecap, setYearRecap] = useState<YearRecap | null>(null);
  const [sandboxInfo, setSandboxInfo] = useState<SlotInfo | null>(() => peekSandbox(storage));
  const prevStateRef = useRef<GameState | null>(null);

  const dispatch = useCallback<Dispatch<GameAction>>((action) => rawDispatch(action), []);

  // Tahap 19: deteksi pergantian tahun di dashboard → susun ringkasan "Tahun telah berlalu".
  useEffect(() => {
    const before = prevStateRef.current;
    prevStateRef.current = state;
    if (!state || state.phase !== 'dashboard') {
      if (state !== before) setYearRecap(null);
      return;
    }
    if (before && before !== state && isYearRollover(before, state)) {
      setYearRecap(buildYearRecap(before, state));
    }
  }, [state]);

  const dismissYearRecap = useCallback(() => setYearRecap(null), []);

  // Simpanan otomatis setiap state berubah (kecuali fase 'create' yang tidak pernah disimpan).
  // Mode Sandbox (Tahap 23) memakai kunci terpisah dan tidak menyentuh simpanan utama maupun warisan.
  useEffect(() => {
    if (!state || state.phase === 'create') return;
    if (isSandbox(state)) {
      saveSandbox(storage, state);
      setSandboxInfo(peekSandbox(storage));
      return;
    }
    saveAutosave(storage, state);
    setAutosaveInfo(peekAutosave(storage));
    if (state.legacy.lives > 0) {
      saveLegacy(storage, state.legacy);
      // v18: sinkronkan arsip bila ada perubahan apa pun (termasuk klan/ras/trait dari rebirth,
      // yang tidak mengubah jumlah `lives`).
      setLegacy((prev) => (JSON.stringify(prev) === JSON.stringify(state.legacy) ? prev : state.legacy));
    }
  }, [state, storage]);

  // Pengaturan: simpan, bisukan audio, dan terapkan pengurangan animasi di <html>.
  useEffect(() => {
    saveSettings(storage, settings);
    setAudioMuted(!settings.sound);
    // Tahap 24: musik latar mengikuti sakelar Musik & Efek suara.
    if (settings.sound && settings.music) startBgm();
    else stopBgm();
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.reduce = String(settings.reduceAnimations);
    }
  }, [settings, storage]);

  const refreshAutosaveInfo = useCallback(() => {
    setAutosaveInfo(peekAutosave(storage));
  }, [storage]);

  const startNewGame = useCallback(
    (input: CharacterInput, seed?: number, inheritBonus = true) => {
      const chosenSeed = seed ?? (Math.floor(Math.random() * 0xffffffff) >>> 0 || 1);
      rawDispatch({
        type: 'NEW_GAME',
        input,
        seed: chosenSeed,
        createdAt: new Date().toISOString(),
        legacy,
        inheritBonus,
      });
    },
    [legacy],
  );

  const continueGame = useCallback((): { ok: boolean; error?: string } => {
    const res = loadAutosave(storage);
    if (!res.ok) return { ok: false, error: res.error };
    rawDispatch({ type: 'LOAD_STATE', state: res.state });
    return { ok: true };
  }, [storage]);

  const loadFromState = useCallback((next: GameState) => {
    rawDispatch({ type: 'LOAD_STATE', state: next });
  }, []);

  const startSandbox = useCallback((config: Partial<SandboxConfig>) => {
    rawDispatch({ type: 'LOAD_STATE', state: createSandboxState(config) });
  }, []);

  const continueSandbox = useCallback((): { ok: boolean; error?: string } => {
    const res = loadSandbox(storage);
    if (!res.ok) return { ok: false, error: res.error };
    rawDispatch({ type: 'LOAD_STATE', state: res.state });
    return { ok: true };
  }, [storage]);

  const exitToHome = useCallback(() => {
    rawDispatch({ type: 'CLEAR_GAME' });
    setAutosaveInfo(peekAutosave(storage));
    setSandboxInfo(peekSandbox(storage));
  }, [storage]);

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const play = useCallback(
    (name: SfxName) => {
      if (settings.sound) playSfx(name);
    },
    [settings.sound],
  );

  const value = useMemo<GameContextValue>(
    () => ({
      state,
      dispatch,
      startNewGame,
      continueGame,
      loadFromState,
      exitToHome,
      autosaveInfo,
      refreshAutosaveInfo,
      legacy,
      settings,
      updateSettings,
      play,
      storage,
      yearRecap,
      dismissYearRecap,
      sandboxInfo,
      startSandbox,
      continueSandbox,
    }),
    [
      state,
      dispatch,
      startNewGame,
      continueGame,
      loadFromState,
      exitToHome,
      autosaveInfo,
      refreshAutosaveInfo,
      legacy,
      settings,
      updateSettings,
      play,
      storage,
      yearRecap,
      dismissYearRecap,
      sandboxInfo,
      startSandbox,
      continueSandbox,
    ],
  );

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame(): GameContextValue {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame harus dipakai di dalam GameProvider.');
  return ctx;
}
