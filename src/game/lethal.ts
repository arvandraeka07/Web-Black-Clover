// Tahap 8 (v13): encounter mematikan. Misi bertanda `lethal` memulai pertarungan lebih dulu;
// kalah = meninggal (deathRisk 'legacy', bawaan) atau pingsan/cedera saja (deathRisk 'safe').
// Menang menyelesaikan misi seperti biasa. Semua fungsi murni.

import { getMission } from '../data';
import type { BattleState, DeathRisk, GameState } from '../types/game';
import { applyMissionCompletion } from './actions';
import { dieInBattle } from './legacy';
import { drainVitality } from './vitality';

/** Risiko kematian bawaan: encounter mematikan bisa menamatkan kehidupan. */
export const DEFAULT_DEATH_RISK: DeathRisk = 'legacy';

/** Normalisasi nilai pengaturan risiko kematian (nilai asing jatuh ke 'legacy'). */
export function normalizeDeathRisk(value: unknown): DeathRisk {
  return value === 'safe' ? 'safe' : 'legacy';
}

function appendJournal(state: GameState, entry: { yang: string; judul: string; teks: string }): GameState {
  const id = `j${state.journalCounter + 1}`;
  return {
    ...state,
    journal: [...state.journal, { ...entry, id, usia: state.character.age }],
    journalCounter: state.journalCounter + 1,
  };
}

/**
 * Tutup pertarungan mematikan (konteks `lethal-encounter`).
 * - Menang: misi selesai (hadiah + promosi + vitalitas), kembali ke dasbor.
 * - Mundur: kembali ke dasbor, AP tetap terpakai, nyawa selamat.
 * - Kalah + `legacy`: meninggal → fase epilog dengan ringkasan hidup & warisan.
 * - Kalah + `safe`: pingsan/cedera (HP 0 → pingsan, sisa AP hangus, satu luka), tidak mati.
 */
export function finishLethalEncounter(
  state: GameState,
  battle: BattleState,
  deathRisk: DeathRisk = DEFAULT_DEATH_RISK,
): GameState {
  if (battle.status === 'ongoing') return state;
  if (battle.context !== 'lethal-encounter' || !battle.missionId) return state;
  const def = getMission(battle.missionId);
  const missionName = def?.name ?? battle.missionId;
  const base: GameState = {
    ...state,
    battle: null,
    actions: { ...state.actions, pendingEventId: null, pendingWorldEventId: null },
  };

  if (battle.status === 'fled') {
    return appendJournal(
      { ...base, phase: 'dashboard' },
      {
        yang: 'Misi',
        judul: `${missionName} — Mundur`,
        teks: `${state.character.name} memilih mundur dari ${missionName} melawan ${battle.enemy.name}. AP tetap terpakai, tetapi nyawa selamat.`,
      },
    );
  }

  if (battle.status === 'won') {
    let next: GameState = { ...base, phase: 'dashboard' };
    if (def) next = applyMissionCompletion(next, def);
    const hpHilang = Math.max(0, Math.round(battle.player.maxHp - battle.player.hp));
    if (hpHilang > 0) next = drainVitality(next, hpHilang, `bertarung melawan ${battle.enemy.name}`);
    return appendJournal(next, {
      yang: 'Misi',
      judul: `${missionName} — Kemenangan`,
      teks: `${state.character.name} mengalahkan ${battle.enemy.name} dalam ${battle.round} ronde dan menyelesaikan ${missionName}.`,
    });
  }

  // status === 'lost'
  if (deathRisk === 'safe') {
    let next: GameState = { ...base, phase: 'dashboard' };
    next = drainVitality(next, next.character.stats.hp, `kalah dalam ${missionName}`);
    return appendJournal(next, {
      yang: 'Misi',
      judul: `${missionName} — Pingsan`,
      teks: `${state.character.name} dikalahkan ${battle.enemy.name} dalam ${missionName}. Mode Aman aktif: ia tidak mati, hanya pingsan dan kehilangan sisa AP bulan ini.`,
    });
  }
  return dieInBattle(base, missionName, battle.enemy.name);
}
