import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useState,
  type Dispatch,
  type ReactNode,
} from 'react';
import type { SfxName } from '../game/audio';
import { playSfx, setAudioMuted } from '../game/audio';
import { validateCharacterInput } from '../game/progression';
import { createNewGame, gameReducer, type GameAction } from '../game/reducer';
import {
  getBrowserStorage,
  loadAutosave,
  loadLegacy,
  loadSettings,
  peekAutosave,
  saveAutosave,
  saveLegacy,
  saveSettings,
  type StorageLike,
} from '../game/storage';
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
}

const GameContext = createContext<GameContextValue | null>(null);

export function GameProvider({ children }: { children: ReactNode }) {
  const [storage] = useState<StorageLike | null>(() => getBrowserStorage());
  const [state, rawDispatch] = useReducer(rootReducer, null);
  const [settings, setSettings] = useState<Settings>(() => loadSettings(storage));
  const [autosaveInfo, setAutosaveInfo] = useState<SlotInfo | null>(() => peekAutosave(storage));
  const [legacy, setLegacy] = useState<LegacyState>(() => loadLegacy(storage));

  const dispatch = useCallback<Dispatch<GameAction>>((action) => rawDispatch(action), []);

  // Simpanan otomatis setiap state berubah (kecuali fase 'create' yang tidak pernah disimpan).
  // Arsip warisan ditulis bersamaan agar tetap ada meski simpanan dihapus.
  useEffect(() => {
    if (!state || state.phase === 'create') return;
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

  const exitToHome = useCallback(() => {
    rawDispatch({ type: 'CLEAR_GAME' });
    setAutosaveInfo(peekAutosave(storage));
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
    ],
  );

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame(): GameContextValue {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame harus dipakai di dalam GameProvider.');
  return ctx;
}
