import { useState } from 'react';
import { chronicleForDisplay, type ChronicleFilter } from '../game/world';
import { alternativeBranchStats, takenAlternativePaths } from '../game/worldEvents';
import { useGame } from '../state/GameContext';
import type { ChronicleKind } from '../types/game';
import { Icon } from './Icon';
import { Modal } from './Modal';

const FILTERS: { key: ChronicleFilter; label: string }[] = [
  { key: 'semua', label: 'Semua' },
  { key: 'kanon', label: 'Kanon' },
  { key: 'terjadi', label: 'Terjadi' },
  { key: 'alternatif', label: 'Alternatif' },
];

const KIND_LABEL: Record<ChronicleKind, string> = {
  kanon: 'Kanon',
  terjadi: 'Terjadi',
  alternatif: 'Alternatif',
};

const KIND_TONE: Record<ChronicleKind, string> = {
  kanon: 'border-gold/60 bg-gold/10 text-gold',
  terjadi: 'border-magenta/60 bg-magenta/10 text-rose',
  alternatif: 'border-blood/60 bg-blood/15 text-rose',
};

export interface ChroniclePanelProps {
  onClose: () => void;
  inline?: boolean;
}

/** Kronik Kerajaan (Tahap 4): peristiwa dunia paralel era Asta/Yuno, terpisah dari jurnal pribadi. */
export function ChroniclePanel({ onClose, inline = false }: ChroniclePanelProps) {
  const { state } = useGame();
  const [filter, setFilter] = useState<ChronicleFilter>('semua');
  if (!state) return null;

  const entries = chronicleForDisplay(state.world, filter);
  const paths = takenAlternativePaths(state);
  const stats = alternativeBranchStats(state);

  return (
    <Modal
      inline={inline}
      title="Kronik Kerajaan"
      subtitle="Peristiwa dunia yang berjalan paralel dengan perjalananmu"
      icon="crown"
      onClose={onClose}
      size="md"
    >
      <div role="group" aria-label="Filter kronik" className="flex flex-wrap gap-1.5">
        {FILTERS.map((f) => {
          const active = filter === f.key;
          return (
            <button
              key={f.key}
              type="button"
              aria-pressed={active}
              className={`pixel-pill ${
                active ? 'border-magenta bg-magenta/15 text-rose' : 'border-amethyst bg-night/60 text-steel'
              }`}
              onClick={() => setFilter(f.key)}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      <div className="mt-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="section-label">Jalur Alternatif</p>
          <span className="chip">
            <Icon name="orbit" size={12} className="text-gold" /> {stats.taken}/{stats.total} cabang dipilih
          </span>
        </div>
        {paths.length === 0 ? (
          <p className="mt-1 text-[11px] leading-relaxed text-steel">
            Belum ada cabang alternatif yang dipilih. Jawab peristiwa dunia bercabang yang muncul di dasbor untuk membuka
            jalur cerita lain beserta babak lanjutannya.
          </p>
        ) : (
          <ul className="mt-1.5 space-y-1.5">
            {paths.map((path) => (
              <li key={path.id} className="panel-soft px-3 py-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="pixel-pill border-blood/60 bg-blood/15 text-rose">Cabang {path.tahun}</span>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-steel">{path.judul}</span>
                </div>
                <p className="mt-1 text-[11px] font-semibold leading-snug text-silver">Pilihan: {path.pilihan}</p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-steel">{path.teks}</p>
              </li>
            ))}
          </ul>
        )}
        {stats.remaining > 0 && (
          <p className="mt-1 text-[10px] text-steel">{stats.remaining} peristiwa bercabang lain menunggu tahun yang tepat.</p>
        )}
      </div>

      {entries.length === 0 ? (
        <p className="mt-3 rounded-[3px] border border-dashed border-amethyst/60 bg-night/50 px-3 py-2 text-sm leading-relaxed text-steel">
          Belum ada catatan dunia untuk filter ini. Maju ke tahun berikutnya lewat Akhiri Tahun agar peristiwa bertanggal
          mulai tercatat di Kronik Kerajaan.
        </p>
      ) : (
        <ol className="mt-3 space-y-2">
          {entries.map((entry) => (
            <li key={entry.id} className="panel-soft px-3 py-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className={`pixel-pill ${KIND_TONE[entry.jenis]}`}>{KIND_LABEL[entry.jenis]}</span>
                <span className="text-[11px] font-semibold text-steel">
                  Tahun {entry.tahun} · Bulan {entry.bulan}
                </span>
              </div>
              <h3 className="mt-1 font-display text-xl leading-tight text-gold">{entry.judul}</h3>
              <p className="mt-1 text-xs leading-relaxed text-silver/90">{entry.teks}</p>
              {entry.sebab && (
                <p className="mt-1 text-[11px] leading-relaxed text-steel">
                  <Icon name="info" size={11} className="me-1 inline text-gold" />
                  Sebab: {entry.sebab}
                </p>
              )}
            </li>
          ))}
        </ol>
      )}

      <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-relaxed text-steel">
        <Icon name="info" size={12} className="mt-0.5 shrink-0 text-gold" />
        <span>
          <strong className="font-semibold text-silver">Kanon</strong> adalah peristiwa Black Clover yang berjalan di era
          Asta dan Yuno. <strong className="font-semibold text-silver">Terjadi</strong> adalah kejadian dunia tambahan di
          simpanan ini, sedangkan <strong className="font-semibold text-silver">Alternatif</strong> lahir dari pilihan
          pemain di garis waktu lain.
        </span>
      </p>
    </Modal>
  );
}
