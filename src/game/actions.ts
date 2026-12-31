import {
  MONTHLY_EVENTS,
  getActivity,
  getCareer,
  getCode,
  getLineage,
  getLocation,
  getMission,
  getMonthlyEvent,
  getSquad,
  MISSIONS,
} from '../data';
import type {
  ActionState,
  ActivityCategory,
  CodeDef,
  EffectMap,
  EventRequirement,
  GameState,
  JournalEntry,
  MissionDef,
  MonthlyEventDef,
} from '../types/game';
import { applyEffects } from './events';
import { careerSalary } from './career';
import { startBattle } from './combat';
import { emptyEquipment } from './equipment';
import { createFateLocks, isNoManaSifat, sifatRarityBonus } from './fate';
import { grimoireExpMult } from './grimoire';
import { OLD_AGE_LIMIT, retireLife } from './legacy';
import { romanceYearlyEffects, romanceYearlyHappiness } from './romance';
import { raceActivityBonus, raceMissionExpMultiplier, raceTrainingExpMultiplier, raceYulMultiplier } from './race';
import { formatEffectSummary } from './progression';
import { earnedRankIndex, rankIndex, rankName } from './ranks';
import { weightedIndex } from './rng';
import { normalizeTimingMultiplier } from './timing';
import { partyAssists } from './party';
import { totalBattleBonus } from './relationships';
import { ownedProperties, propertyYearlyHappiness, propertyYearlyIncome } from './property';
import { businessYearlyHappiness, businessYearlyIncome, ownedBusinesses } from './business';
import { locationBonus } from './travel';
import { drainVitality, yearlyRecovery } from './vitality';
import { advanceWorldYear, contentRequirementMet, locationAllowed } from './world';
import { advanceWorldBranches } from './worldEvents';

/** AP per tahun (Tahap 9: kalender tahunan — satu giliran = satu tahun). */
export const AP_MAX = 12;
export const MONTHS_PER_YEAR = 12;
export const RECENT_LIMIT = 6;
export const HAPPINESS_START = 70;
/** Tiket Takdir awal untuk mengundi kartu takdir. */
export const TICKETS_START = 30;

/** HP yang terkuras per 1 AP biaya misi. */
export const MISSION_HP_PER_AP = 4;

export const ACTIVITY_CATEGORIES: ActivityCategory[] = ['latihan', 'pekerjaan', 'istirahat', 'belajar'];

export const ACTIVITY_CATEGORY_LABELS: Record<ActivityCategory, string> = {
  latihan: 'Latihan',
  pekerjaan: 'Pekerjaan',
  istirahat: 'Istirahat',
  belajar: 'Belajar',
};

/** Perubahan kebahagiaan per kategori aktivitas. */
export const HAPPINESS_BY_CATEGORY: Record<ActivityCategory, number> = {
  latihan: -1,
  pekerjaan: -2,
  istirahat: 4,
  belajar: 0,
};

export function clampHappiness(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function createActionState(): ActionState {
  return {
    year: 1,
    month: 1,
    ap: AP_MAX,
    apMax: AP_MAX,
    recent: [],
    happiness: HAPPINESS_START,
    pendingEventId: null,
    pendingWorldEventId: null,
    clovers: 0,
    spins: 0,
    blessedSpins: 0,
    missionsDone: 0,
    codesRedeemed: [],
    tickets: TICKETS_START,
    pity: 0,
    fateCards: [],
    fateLocks: createFateLocks(),
    gear: [],
    clearedMissions: [],
    apPurchases: 0,
    wounds: 0,
    ownedEquipment: [],
    equipment: emptyEquipment(),
    careerId: null,
    careerOvertimeYear: null,
    marketBought: {},
    properties: [],
    businesses: [],
    tradeStock: {},
    tradeBought: {},
  };
}

/** Label kalender tahunan: satu giliran = satu tahun (bulan tidak lagi ditampilkan). */
export function calendarLabel(actions: ActionState): string {
  return `Tahun ${actions.year}`;
}

/** Nama lokasi untuk pesan alasan, mis. "Menara Grimoire". */
function placeNames(ids: string[] | undefined): string {
  if (!ids || ids.length === 0) return 'lokasi khusus';
  return ids.map((id) => getLocation(id)?.name ?? id).join(' atau ');
}

/**
 * Alasan aktivitas tidak bisa dilakukan, atau null bila boleh.
 * Syarat lokasi & syarat karakter (keluarga/pangkat/pasukan) ikut diperiksa (tahap 8.3).
 */
export function activityLockReason(state: GameState, activityId: string): string | null {
  if (state.phase !== 'dashboard') return 'Aksi hanya tersedia di fase kehidupan.';
  const def = getActivity(activityId);
  if (!def) return 'Aktivitas tidak dikenal.';
  if (!locationAllowed(def.lokasi, state)) return `Hanya bisa dilakukan di ${placeNames(def.lokasi)}.`;
  if (!contentRequirementMet(def.syarat, state)) {
    return def.syarat?.minPangkat !== undefined
      ? 'Butuh pangkat yang lebih tinggi untuk aktivitas ini.'
      : 'Syarat khusus aktivitas ini belum terpenuhi.';
  }
  if (state.actions.ap < 1) return 'AP tahun ini habis. Akhiri tahun untuk mengisi ulang.';
  return null;
}

function appendJournal(state: GameState, entry: { yang: string; judul: string; teks: string }): GameState {
  const id = `j${state.journalCounter + 1}`;
  const full: JournalEntry = { ...entry, id, usia: state.character.age };
  return { ...state, journal: [...state.journal, full], journalCounter: state.journalCounter + 1 };
}

function appendLevelJournal(state: GameState, levelsGained: number[]): GameState {
  let next = state;
  for (const lv of levelsGained) {
    next = appendJournal(next, {
      yang: 'Pencapaian',
      judul: `Level ${lv}`,
      teks: `${next.character.name} mencapai Level ${lv} dan mendapat 3 poin atribut serta 1 poin skill.`,
    });
  }
  return next;
}

/**
 * Lakukan satu aktivitas (biaya 1 AP). Hadiah tetap dan deterministik.
 * `multiplier` berasal dari mini-game Timing (2 = Sempurna, 1 = Bagus, 0.5 = meleset);
 * bonus kelangkaan kartu Sifat (+10% per tingkat) ikut mengalikan efek positif.
 */
export function doActivity(state: GameState, activityId: string, multiplier = 1): GameState {
  const def = getActivity(activityId);
  if (!def || activityLockReason(state, activityId)) return state;

  const bonus = locationBonus(state);
  const factor = normalizeTimingMultiplier(multiplier) * (1 + sifatRarityBonus(state) + raceActivityBonus(state));
  const noMana = isNoManaSifat(state);
  const yulFactor = raceYulMultiplier(state) * bonus.yul;
  const manaFactor = bonus.mana;
  const expFactor = raceTrainingExpMultiplier(state) * grimoireExpMult(state.grimoire.jenis) * bonus.exp;
  const effects: EffectMap = {};
  for (const [key, value] of Object.entries(def.effects) as [keyof EffectMap, number | undefined][]) {
    if (typeof value !== 'number' || value === 0) continue;
    if (noMana && (key === 'mana' || key === 'maxMana') && value > 0) continue;
    if (key === 'yul' && value > 0) {
      effects[key] = Math.round(value * factor * yulFactor);
      continue;
    }
    if ((key === 'mana' || key === 'maxMana') && value > 0) {
      effects[key] = Math.round(value * factor * manaFactor);
      continue;
    }
    effects[key] = value > 0 ? Math.round(value * factor) : value;
  }

  const applied = applyEffects(state.character, effects, expFactor);
  const summary = formatEffectSummary(effects);
  let next: GameState = {
    ...state,
    character: applied.levelResult.character,
    actions: {
      ...state.actions,
      ap: state.actions.ap - 1,
      happiness: clampHappiness(state.actions.happiness + HAPPINESS_BY_CATEGORY[def.category]),
      recent: [
        { activityId: def.id, year: state.actions.year, month: state.actions.month },
        ...state.actions.recent,
      ].slice(0, RECENT_LIMIT),
    },
  };
  next = appendJournal(next, {
    yang: 'Aksi',
    judul: def.name,
    teks: `${def.name}: ${summary.join(', ') || 'tidak ada perubahan'}.`,
  });
  next = appendLevelJournal(next, applied.levelResult.levelsGained);
  // Vitalitas: aktivitas berat menguras HP; HP tepat 0 membuat pingsan (bukan mati).
  if (def.hpCost && def.hpCost > 0) {
    next = drainVitality(next, def.hpCost, `menjalani ${def.name}`);
  }
  return next;
}

/** Apakah event bulanan boleh muncul untuk state ini (usia + syarat keluarga/lokasi/pangkat). Event perjalanan tidak ikut pool tahunan. */
export function monthlyEventEligible(def: MonthlyEventDef, state: GameState): boolean {
  if (def.perjalanan) return false;
  if (typeof def.minAge === 'number' && state.character.age < def.minAge) return false;
  if (!contentRequirementMet(def.syarat, state)) return false;
  return true;
}

/** Bobot event (tahap 8.3): event yang lokasinya persis tempat sekarang lebih sering muncul. */
export function monthlyEventWeight(def: MonthlyEventDef, state: GameState | undefined): number {
  const base = def.bobot;
  if (!state) return base;
  const here = def.syarat?.lokasi?.includes(state.world.locationId);
  return here ? base * 1.5 : base;
}

/**
 * Pilih event bulanan secara berbobot dari pool yang sesuai usia & syarat, hindari event
 * yang sama dengan bulan lalu. Tanpa `state`, hanya syarat usia yang diperiksa (dipakai
 * pengujian bobot lama); `endMonth` selalu mengirim state lengkap.
 */
export function pickMonthlyEvent(
  rngState: number,
  age: number,
  lastEventId: string | null,
  state?: GameState,
): { event: MonthlyEventDef; rngState: number } {
  const annual = MONTHLY_EVENTS.filter((e) => !e.perjalanan);
  const eligible = annual.filter((e) =>
    state ? monthlyEventEligible(e, state) : typeof e.minAge !== 'number' || age >= e.minAge,
  );
  const withFallback = eligible.length > 0 ? eligible : annual;
  const pool = withFallback.length > 1 ? withFallback.filter((e) => e.id !== lastEventId) : withFallback;
  const list = pool.length > 0 ? pool : annual;
  const step = weightedIndex(
    rngState,
    list.map((e) => monthlyEventWeight(e, state)),
  );
  return { event: list[step.value] ?? list[0]!, rngState: step.state };
}

/**
 * Akhiri tahun (Tahap 9 — kalender tahunan): satu giliran = satu tahun.
 * AP penuh lagi, tahun +1, usia +1, bulan kembali ke 1. Semua peristiwa dunia bertanggal
 * pada tahun yang baru selesai dicatat berurutan, peristiwa dunia bercabang yang jatuh tempo
 * (tahun ini atau tahun sebelumnya yang terlewat) diproses, lalu satu peristiwa tahunan digulir.
 * Usia tua menutup kehidupan. Pemulihan alami 20% Max HP per tahun.
 */
export { OLD_AGE_LIMIT };

export function endYear(state: GameState): GameState {
  if (state.phase !== 'dashboard') return state;
  const completedYear = state.actions.year;
  const nextYear = completedYear + 1;
  const age = state.character.age + 1;
  const career = state.actions.careerId ? getCareer(state.actions.careerId) : undefined;
  const salary = career ? careerSalary(career, state.character.level) : 0;
  // Tahap 16 (v17): pasangan & anak memberi kebahagiaan dan sedikit EXP tiap tahun.
  const partnerHappiness = romanceYearlyHappiness(state);
  const partnerExp = romanceYearlyEffects(state).exp ?? 0;
  const withFamily =
    partnerHappiness > 0 || partnerExp > 0
      ? applyEffects(state.character, partnerExp > 0 ? { exp: partnerExp } : {})
      : null;
  // Tahap 25 (v19): properti memberi pendapatan sewa + kebahagiaan tiap tahun.
  const propertyIncome = propertyYearlyIncome(state);
  const propertyHappiness = propertyYearlyHappiness(state);
  const ownedPropertyCount = ownedProperties(state).length;
  // Tahap 40 (v34): usaha memberi pendapatan bersih + kebahagiaan tiap tahun.
  const businessIncome = businessYearlyIncome(state);
  const businessHappiness = businessYearlyHappiness(state);
  const ownedBusinessCount = ownedBusinesses(state).length;
  const afterFamily = withFamily?.levelResult.character ?? state.character;
  const totalIncome = salary + propertyIncome + businessIncome;
  let next: GameState = {
    ...state,
    character: {
      ...afterFamily,
      age,
      ...(totalIncome > 0 ? { stats: { ...afterFamily.stats, yul: afterFamily.stats.yul + totalIncome } } : {}),
    },
    actions: {
      ...state.actions,
      year: nextYear,
      month: 1,
      ap: state.actions.apMax,
      apPurchases: 0,
      careerOvertimeYear: null,
      marketBought: {},
      tradeBought: {},
      happiness: clampHappiness(state.actions.happiness + partnerHappiness + propertyHappiness + businessHappiness),
    },
  };
  // Anak yang dilatih tahun ini boleh dilatih lagi tahun depan.
  if (state.romance?.children.length) {
    next = {
      ...next,
      romance: {
        ...next.romance,
        children: next.romance.children.map((c) => ({ ...c, latihanTahun: c.latihanTahun === completedYear ? null : c.latihanTahun })),
      },
    };
  }
  next = appendJournal(next, {
    yang: 'Tonggak',
    judul: `Usia ${age} Tahun`,
    teks: `${state.character.name} memasuki Tahun ${nextYear} dan genap berusia ${age} tahun.`,
  });
  if (career && salary > 0) {
    next = appendJournal(next, {
      yang: 'Karier',
      judul: `Gaji Tahunan: ${career.name}`,
      teks: `Gaji tahunan sebagai ${career.name} dibayarkan: +${salary} Yul.`,
    });
  }
  if (ownedPropertyCount > 0) {
    next = appendJournal(next, {
      yang: 'Properti',
      judul: `Pendapatan Properti: ${ownedPropertyCount} properti`,
      teks: `Properti memberi +${propertyIncome} Yul${propertyHappiness > 0 ? ` dan +${propertyHappiness} kebahagiaan` : ''} pada tahun ini.`,
    });
  }
  if (ownedBusinessCount > 0) {
    next = appendJournal(next, {
      yang: 'Usaha',
      judul: `Pendapatan Usaha: ${ownedBusinessCount} usaha`,
      teks: `Usaha memberi +${businessIncome} Yul bersih${businessHappiness > 0 ? ` dan +${businessHappiness} kebahagiaan` : ''} pada tahun ini.`,
    });
  }
  // Timeline paralel: seluruh peristiwa dunia bertanggal pada tahun yang baru selesai.
  next = advanceWorldYear(next, completedYear);
  // Tahap 7/9: peristiwa dunia bercabang (atau fallback-nya) yang jatuh tempo secara tahunan.
  next = advanceWorldBranches(next, undefined, 'tahun');
  if (next.character.age >= OLD_AGE_LIMIT) {
    // Usia tua: kehidupan ditutup dan warisannya diteruskan.
    return retireLife(next, 'usia tua');
  }
  // Vitalitas: tubuh pulih 20% Max HP tiap awal tahun (tidak melewati plafon luka).
  next = yearlyRecovery(next);
  if (!next.actions.pendingEventId) {
    const lastEventId = typeof next.flags.monthlyLastEventId === 'string' ? next.flags.monthlyLastEventId : null;
    const picked = pickMonthlyEvent(next.rngState, next.character.age, lastEventId, next);
    next = {
      ...next,
      rngState: picked.rngState,
      flags: { ...next.flags, monthlyLastEventId: picked.event.id },
      actions: { ...next.actions, pendingEventId: picked.event.id },
    };
  }
  return next;
}

/** Alasan event bulanan belum bisa dijawab. */
export function eventChoiceLockReason(state: GameState): string | null {
  if (state.phase !== 'dashboard') return 'Peristiwa hanya terjadi di fase kehidupan.';
  if (!state.actions.pendingEventId) return 'Tidak ada peristiwa yang menunggu.';
  if (!getMonthlyEvent(state.actions.pendingEventId)) return 'Peristiwa tidak dikenal.';
  return null;
}

/** Ringkasan syarat konten untuk ditampilkan pada kartu (tahap 8.3). */
export function requirementLabels(def: { lokasi?: string[]; syarat?: EventRequirement }): string[] {
  const out: string[] = [];
  if (def.lokasi && def.lokasi.length > 0) out.push(`Di ${placeNames(def.lokasi)}`);
  const req = def.syarat;
  if (!req) return out;
  if (req.keluarga && req.keluarga.length > 0) {
    out.push(`Keluarga: ${req.keluarga.map((id) => getLineage(id)?.name ?? id).join('/')}`);
  }
  if (typeof req.minPangkat === 'number') out.push(`Pangkat ${rankName(req.minPangkat)}+`);
  if (typeof req.maxPangkat === 'number') out.push(`Maks. ${rankName(req.maxPangkat)}`);
  if (req.perluPasukan) out.push('Anggota Magic Knights');
  if (req.squad && req.squad.length > 0) {
    out.push(`Pasukan: ${req.squad.map((id) => getSquad(id)?.name ?? id).join('/')}`);
  }
  return out;
}

/** Jawab event bulanan: terapkan efek pilihan, kebahagiaan, Clover/Putaran, dan catat di jurnal. */
export function resolveMonthlyEvent(state: GameState, choiceIndex: number): GameState {
  if (eventChoiceLockReason(state)) return state;
  const def = getMonthlyEvent(state.actions.pendingEventId!)!;
  const choice = def.pilihan[choiceIndex];
  if (!choice) return state;
  const applied = applyEffects(state.character, choice.efek);
  let next: GameState = {
    ...state,
    character: applied.levelResult.character,
    actions: {
      ...state.actions,
      pendingEventId: null,
      happiness: clampHappiness(state.actions.happiness + (choice.kebahagiaan ?? 0)),
      clovers: Math.max(0, state.actions.clovers + (choice.clovers ?? 0)),
      spins: Math.max(0, state.actions.spins + (choice.spins ?? 0)),
      blessedSpins: Math.max(0, state.actions.blessedSpins + (choice.blessedSpins ?? 0)),
    },
  };
  next = appendJournal(next, { yang: 'Peristiwa', judul: def.judul, teks: choice.jurnal ?? choice.hasil });
  next = appendLevelJournal(next, applied.levelResult.levelsGained);
  return next;
}

// ---------------------------------------------------------------------------
// Misi pasukan & pangkat (naik sampai Wizard King)
// ---------------------------------------------------------------------------

/** Nomor urut misi pada daftar Misi Pasukan (1..MISSIONS.length), bukan peringkat. */
export function missionNumber(missionId: string): number {
  const index = MISSIONS.findIndex((m) => m.id === missionId);
  return index >= 0 ? index + 1 : 0;
}

/** Alasan misi belum bisa diambil, atau null bila boleh. */
export function missionLockReason(state: GameState, missionId: string): string | null {
  if (state.phase !== 'dashboard') return 'Misi hanya tersedia di fase kehidupan.';
  const def = getMission(missionId);
  if (!def) return 'Misi tidak dikenal.';
  if (!state.character.squad) return 'Bergabung dulu dengan pasukan Magic Knights.';
  if (def.squad && state.character.squad !== def.squad) {
    return `Hanya untuk anggota ${getSquad(def.squad)?.name ?? def.squad}.`;
  }
  if (def.syaratFlag && !state.flags[def.syaratFlag]) {
    return def.syaratPesan ?? 'Syarat khusus misi belum terpenuhi.';
  }
  if (!locationAllowed(def.lokasi, state)) return `Misi hanya bisa diambil di ${placeNames(def.lokasi)}.`;
  if (!contentRequirementMet(def.syarat, state)) {
    return def.syarat?.minPangkat !== undefined
      ? `Butuh pangkat ${rankName(def.syarat.minPangkat)}.`
      : 'Syarat khusus misi belum terpenuhi.';
  }
  if (rankIndex(state.character.rank) < def.minRank) return `Butuh pangkat ${rankName(def.minRank)}.`;
  if (state.actions.ap < def.apCost) return `Butuh ${def.apCost} AP (sisa ${state.actions.ap}).`;
  return null;
}

/** Apakah misi ini adalah encounter mematikan yang memulai pertarungan (Tahap 8). */
export function isLethalMission(missionId: string): boolean {
  const def = getMission(missionId);
  return Boolean(def?.lethal && def.enemyId);
}

/** Terapkan hadiah, jurnal, vitalitas, dan promosi satu misi yang sudah dimenangkan (tanpa memotong AP). */
export function applyMissionCompletion(state: GameState, def: MissionDef): GameState {
  const applied = applyEffects(state.character, def.effects, raceMissionExpMultiplier(state) * grimoireExpMult(state.grimoire.jenis));
  // Clover: hadiah tetap per misi + bonus sekali saat pertama kali diselesaikan per kehidupan.
  const firstClear = Boolean(def.firstClearBonus) && !state.actions.clearedMissions.includes(def.id);
  const clovers = (def.clovers ?? 0) + (firstClear ? (def.firstClearBonus ?? 0) : 0);
  let next: GameState = {
    ...state,
    character: applied.levelResult.character,
    actions: {
      ...state.actions,
      missionsDone: state.actions.missionsDone + 1,
      clovers: state.actions.clovers + clovers,
      clearedMissions: firstClear ? [...state.actions.clearedMissions, def.id] : state.actions.clearedMissions,
    },
  };
  const summary = formatEffectSummary(def.effects);
  if (clovers > 0) summary.push(`${clovers} Clover${firstClear ? ' (bonus pertama)' : ''}`);
  next = appendJournal(next, {
    yang: 'Misi',
    judul: def.name,
    teks: `${def.name} selesai: ${summary.join(', ') || 'tidak ada perubahan'}.`,
  });
  next = appendLevelJournal(next, applied.levelResult.levelsGained);
  // Vitalitas: makin berat misinya (AP), makin banyak HP terkuras.
  next = drainVitality(next, def.apCost * MISSION_HP_PER_AP, `menjalani misi ${def.name}`);

  const beforeIndex = rankIndex(next.character.rank);
  const earned = earnedRankIndex(next.actions.missionsDone, next.character.stats.reputation);
  if (earned > beforeIndex) {
    const promoted = rankName(earned);
    next = { ...next, character: { ...next.character, rank: promoted } };
    next = appendJournal(next, {
      yang: 'Promosi',
      judul: `Naik Pangkat: ${promoted}`,
      teks:
        earned >= 8
          ? `${next.character.name} resmi menyandang gelar ${promoted}! Perjalanan panjang menuju puncak kerajaan tercapai.`
          : `${next.character.name} naik dari ${rankName(beforeIndex)} menjadi ${promoted} berkat misi dan reputasinya.`,
    });
  }
  return next;
}

/** Ambil dan selesaikan satu misi pasukan. Misi mematikan memulai pertarungan lebih dulu (Tahap 8). */
export function doMission(state: GameState, missionId: string): GameState {
  const def: MissionDef | undefined = getMission(missionId);
  if (!def || missionLockReason(state, missionId)) return state;
  if (def.lethal && def.enemyId) {
    const started = startBattle(
      state.character,
      def.enemyId,
      state.rngState,
      'lethal-encounter',
      def.id,
      state.grimoire.jenis,
      totalBattleBonus(state),
      partyAssists(state),
    );
    let next: GameState = {
      ...state,
      phase: 'battle',
      battle: started.battle,
      rngState: started.rngState,
      actions: { ...state.actions, ap: state.actions.ap - def.apCost },
    };
    next = appendJournal(next, {
      yang: 'Misi',
      judul: `${def.name} — Misi Mematikan`,
      teks: `${state.character.name} memasuki ${def.name} dan berhadapan dengan ${started.battle.enemy.name}. Kekalahan dalam pertarungan ini bisa menamatkan kehidupan (kecuali Mode Aman di Pengaturan).`,
    });
    return next;
  }
  const paid: GameState = {
    ...state,
    actions: { ...state.actions, ap: state.actions.ap - def.apCost },
  };
  return applyMissionCompletion(paid, def);
}

// ---------------------------------------------------------------------------
// Kode hadiah (mirip Codes di BitGrimoire)
// ---------------------------------------------------------------------------

/** Pesan kesalahan penukaran kode, atau null bila kode bisa ditukar. */
export function codeStatus(state: GameState, input: string): string | null {
  const normalized = input.trim().toUpperCase();
  if (!normalized) return 'Masukkan kode terlebih dahulu.';
  const def = getCode(normalized);
  if (!def) return `Kode "${normalized}" tidak dikenal.`;
  if (state.phase !== 'dashboard') return 'Kode hanya dapat ditukar di fase kehidupan (dasbor).';
  if (state.actions.codesRedeemed.includes(def.code)) return `Kode ${def.code} sudah pernah ditukar.`;
  return null;
}

/** Ringkasan hadiah kode untuk ditampilkan. */
export function codeRewardLabels(def: CodeDef): string[] {
  const out: string[] = [];
  if (def.hadiah.yul) out.push(`${def.hadiah.yul} Yul`);
  if (def.hadiah.clovers) out.push(`${def.hadiah.clovers} Clover`);
  if (def.hadiah.spins) out.push(`${def.hadiah.spins} Putaran Takdir`);
  if (def.hadiah.blessedSpins) out.push(`${def.hadiah.blessedSpins} Putaran Diberkati`);
  return out;
}

/** Tukar kode: tambahkan hadiah ke karakter/aksi, catat di jurnal. Kode hanya sekali. */
export function redeemCode(state: GameState, input: string): GameState {
  if (codeStatus(state, input)) return state;
  const def = getCode(input)!;
  const reward = def.hadiah;
  const applied = reward.yul ? applyEffects(state.character, { yul: reward.yul }) : undefined;
  let next: GameState = {
    ...state,
    character: applied ? applied.levelResult.character : state.character,
    actions: {
      ...state.actions,
      clovers: state.actions.clovers + (reward.clovers ?? 0),
      spins: state.actions.spins + (reward.spins ?? 0),
      blessedSpins: state.actions.blessedSpins + (reward.blessedSpins ?? 0),
      codesRedeemed: [...state.actions.codesRedeemed, def.code],
    },
  };
  next = appendJournal(next, {
    yang: 'Kode',
    judul: `Kode ${def.code}`,
    teks: `Kode ditukar: ${codeRewardLabels(def).join(', ') || 'hadiah kecil'}.`,
  });
  return next;
}
