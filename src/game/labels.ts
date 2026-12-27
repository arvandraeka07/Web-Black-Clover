import type { Phase, SlotInfo } from '../types/game';

export const PHASE_NAMES: Record<Phase, string> = {
  create: 'Membuat karakter',
  childhood: 'Masa Kecil',
  grimoire: 'Upacara Grimoire',
  story: 'Chapter 1 — Awal Takdir',
  exam: 'Ujian Masuk',
  battle: 'Duel Ujian',
  squad: 'Tawaran Pasukan',
  dashboard: 'Dasbor Karakter',
  epilogue: 'Epilog Kehidupan',
  rebirth: 'Rebirth Keluarga',
};

export function phaseTitle(phase: Phase | undefined): string {
  return phase ? PHASE_NAMES[phase] : 'Tidak diketahui';
}

export function formatSavedAt(iso?: string): string {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '-';
  try {
    return d.toLocaleString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

/** Ringkasan satu baris isi slot simpan. */
export function slotSummary(info: SlotInfo | null | undefined): string {
  if (!info || !info.exists) return 'Kosong';
  if (info.name === undefined || info.phase === undefined) return 'Data rusak — tidak bisa dimuat';
  return `${info.name} · Usia ${info.age ?? '?'} · Lv ${info.level ?? '?'} · ${phaseTitle(info.phase)}`;
}
