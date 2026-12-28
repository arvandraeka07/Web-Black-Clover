// Tahap 20: "COMING UP" — daftar milestone terdekat ala BitGrimoire. Fungsi murni
// yang membaca state pemain dan menyusun target berikutnya lengkap dengan progres.

import { PARTNERS, getCareer } from '../data';
import type { GameState } from '../types/game';
import { OLD_AGE_LIMIT } from './actions';
import { MAX_LEVEL, expToNext } from './progression';
import { FINAL_RANK_INDEX, promotionProgress, rankIndex } from './ranks';
import {
  CHILD_MIN_AGE,
  MARRIAGE_MIN_AGE,
  MAX_CHILDREN,
  MAX_CHILD_TRAINING,
  ROMANCE_MAX,
  courtshipOf,
  isMarried,
  romancePartner,
} from './romance';

export type ComingUpIcon = 'star' | 'swords' | 'heart' | 'flag' | 'hourglass' | 'crown' | 'sparkles' | 'user';

/** Panel tujuan tombol "Buka" (subset PanelKey di Sidebar). */
export type ComingUpPanelKey = 'character' | 'squad' | 'career' | 'relationships' | 'lineage';

export interface ComingUpMilestone {
  id: string;
  title: string;
  detail: string;
  /** Progres 0..1 (selalu di-clamp). */
  progress: number;
  /** Label ringkas progres, mis. "45%". */
  progressLabel: string;
  icon: ComingUpIcon;
  panel: ComingUpPanelKey;
}

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

function percent(value: number): string {
  return `${Math.round(clamp01(value) * 100)}%`;
}

function rankMilestone(state: GameState): ComingUpMilestone | null {
  const c = state.character;
  if (rankIndex(c.rank) >= FINAL_RANK_INDEX) return null;
  const { next, ratio } = promotionProgress(c.rank, state.actions.missionsDone, c.stats.reputation);
  if (!next) return null;
  const progress = clamp01(ratio);
  return {
    id: 'rank',
    title: `Naik ke ${next.name}`,
    detail: `Butuh ${next.missions} misi (${state.actions.missionsDone}) dan reputasi ${next.reputation} (${Math.round(c.stats.reputation)}).`,
    progress,
    progressLabel: percent(progress),
    icon: 'crown',
    panel: 'squad',
  };
}

function levelMilestone(state: GameState): ComingUpMilestone | null {
  const c = state.character;
  if (c.level >= MAX_LEVEL) return null;
  const need = expToNext(c.level);
  const progress = clamp01(need > 0 ? c.exp / need : 0);
  return {
    id: 'level',
    title: `Level ${c.level + 1}`,
    detail: `EXP ${c.exp} / ${need}. Naik level memberi +3 poin atribut dan +1 poin skill.`,
    progress,
    progressLabel: percent(progress),
    icon: 'sparkles',
    panel: 'character',
  };
}

function careerMilestone(state: GameState): ComingUpMilestone | null {
  const id = state.actions.careerId;
  if (!id) {
    return {
      id: 'career',
      title: 'Karier tahunan pertama',
      detail: 'Buka panel Career untuk melamar pekerjaan tetap dan mulai menerima gaji tiap tahun.',
      progress: 0,
      progressLabel: 'Belum dimulai',
      icon: 'swords',
      panel: 'career',
    };
  }
  const def = getCareer(id);
  if (!def) return null;
  return {
    id: 'career',
    title: `Naik gaji sebagai ${def.name}`,
    detail: `Gaji tahunan dihitung dari level karakter (kini Lv ${state.character.level}). Terus naik level agar gaji bertambah.`,
    progress: clamp01(state.character.level / MAX_LEVEL),
    progressLabel: percent(state.character.level / MAX_LEVEL),
    icon: 'swords',
    panel: 'career',
  };
}

function familyMilestone(state: GameState): ComingUpMilestone | null {
  const c = state.character;
  const partner = romancePartner(state);
  if (!partner) {
    let bestId: string | null = null;
    let bestAffinity = 0;
    for (const def of PARTNERS) {
      const entry = courtshipOf(state, def.id);
      if (entry.met && entry.affinity > bestAffinity) {
        bestAffinity = entry.affinity;
        bestId = def.id;
      }
    }
    const best = bestId ? PARTNERS.find((p) => p.id === bestId) : undefined;
    const progress = clamp01(bestAffinity / ROMANCE_MAX);
    return {
      id: 'family',
      title: best ? `Mendekati ${best.name}` : 'Menemukan belahan jiwa',
      detail: best
        ? `Kedekatan ${bestAffinity}/${ROMANCE_MAX}. Dekati terus di panel Relationships lalu jadikan pasangan.`
        : 'Dekati salah satu kandidat di panel Relationships saat usia mencukupi.',
      progress,
      progressLabel: best ? percent(progress) : 'Belum dimulai',
      icon: 'heart',
      panel: 'relationships',
    };
  }

  if (!isMarried(state)) {
    const entry = courtshipOf(state, partner.id);
    const needAffinity = Math.max(1, partner.syarat.minAffinity);
    const needTrust = Math.max(1, partner.syarat.minTrust);
    const progress = clamp01(Math.min(entry.affinity / needAffinity, entry.trust / needTrust));
    const ageNote = c.age < MARRIAGE_MIN_AGE ? ` Usia minimal menikah ${MARRIAGE_MIN_AGE} (kini ${c.age}).` : '';
    return {
      id: 'family',
      title: `Menikahi ${partner.name}`,
      detail: `Kedekatan ${entry.affinity}/${needAffinity} · Kepercayaan ${entry.trust}/${needTrust}.${ageNote}`,
      progress,
      progressLabel: percent(progress),
      icon: 'heart',
      panel: 'relationships',
    };
  }

  const children = state.romance?.children ?? [];
  if (children.length === 0) {
    if (c.age < CHILD_MIN_AGE) {
      return {
        id: 'family',
        title: 'Memiliki anak pertama',
        detail: `Anak dapat direncanakan mulai usia ${CHILD_MIN_AGE} (kini ${c.age}).`,
        progress: 0,
        progressLabel: 'Belum dimulai',
        icon: 'user',
        panel: 'relationships',
      };
    }
    return {
      id: 'family',
      title: 'Memiliki anak pertama',
      detail: 'Buka panel Relationships → Keluarga untuk memilih nama dan menyambut anak.',
      progress: 0,
      progressLabel: 'Siap',
      icon: 'user',
      panel: 'relationships',
    };
  }

  const trainee = children.find((child) => child.latihan < MAX_CHILD_TRAINING);
  if (trainee) {
    const progress = clamp01(trainee.latihan / MAX_CHILD_TRAINING);
    return {
      id: 'family',
      title: `Melatih ${trainee.name}`,
      detail: `Latihan ${trainee.latihan}/${MAX_CHILD_TRAINING} — setiap latihan menambah warisan untuk generasi berikutnya.`,
      progress,
      progressLabel: percent(progress),
      icon: 'user',
      panel: 'relationships',
    };
  }
  if (children.length < MAX_CHILDREN) {
    return {
      id: 'family',
      title: 'Menambah anggota keluarga',
      detail: `Anak ${children.length}/${MAX_CHILDREN}. Semua anak sudah terlatih penuh.`,
      progress: clamp01(children.length / MAX_CHILDREN),
      progressLabel: percent(children.length / MAX_CHILDREN),
      icon: 'heart',
      panel: 'relationships',
    };
  }
  return null;
}

function legacyMilestone(state: GameState): ComingUpMilestone {
  const c = state.character;
  const progress = clamp01(c.age / OLD_AGE_LIMIT);
  const rebirths = state.legacy.rebirths ?? 0;
  return {
    id: 'legacy',
    title: `Mewariskan takdir di usia ${OLD_AGE_LIMIT}`,
    detail:
      `Usia ${c.age} dari ${OLD_AGE_LIMIT}. Setelah epilog, warisan diteruskan lewat Rebirth` +
      (rebirths > 0 ? ` (${rebirths} rebirth tercatat).` : '.'),
    progress,
    progressLabel: percent(progress),
    icon: 'hourglass',
    panel: 'lineage',
  };
}

/** Daftar milestone yang belum tercapai, diurutkan dari yang paling dekat dikerjakan. */
export function comingUpList(state: GameState): ComingUpMilestone[] {
  const items: ComingUpMilestone[] = [];
  const rank = rankMilestone(state);
  if (rank) items.push(rank);
  const level = levelMilestone(state);
  if (level) items.push(level);
  const family = familyMilestone(state);
  if (family) items.push(family);
  const career = careerMilestone(state);
  if (career) items.push(career);
  items.push(legacyMilestone(state));
  return items;
}

/** Milestone dengan progres tertinggi (paling dekat selesai) untuk ditonjolkan. */
export function featuredMilestone(state: GameState): ComingUpMilestone | null {
  const list = comingUpList(state);
  if (list.length === 0) return null;
  return list.reduce((best, item) => (item.progress > best.progress ? item : best), list[0]!);
}

/** Jumlah tahun tersisa sebelum usia tua (0 bila sudah mencapai batas). */
export function yearsUntilOldAge(state: GameState): number {
  return Math.max(0, OLD_AGE_LIMIT - state.character.age);
}
