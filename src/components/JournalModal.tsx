import { formatSavedAt, phaseTitle } from '../game/labels';
import { toRoman } from '../game/roman';
import { useGame } from '../state/GameContext';
import { Modal } from './Modal';
import { Icon } from './Icon';

export interface JournalModalProps {
  onClose: () => void;
}

/** Jurnal Takdir: catatan perjalanan karakter di atas kertas perkamen. */
export function JournalModal({ onClose }: JournalModalProps) {
  const { state } = useGame();
  if (!state) return null;
  const entries = [...state.journal].reverse();
  return (
    <Modal
      title="Jurnal Takdir"
      subtitle={`${state.journal.length} catatan · ${formatSavedAt(state.createdAt)}`}
      icon="parchment"
      onClose={onClose}
      size="lg"
    >
      {entries.length === 0 ? (
        <p className="text-sm text-steel">Belum ada catatan. Petualanganmu akan tercatat di sini.</p>
      ) : (
        <ol className="space-y-3">
          {entries.map((entry) => (
            <li key={entry.id} className="parchment px-4 py-3">
              <div className="mb-1 flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-ink/90 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-parchment">
                  {entry.yang}
                </span>
                <span className="text-[11px] font-semibold text-ink/65">Usia {toRoman(entry.usia)}</span>
              </div>
              <h3 className="font-display text-xl leading-tight text-ink">{entry.judul}</h3>
              <p className="mt-1 text-sm leading-relaxed text-ink/85">{entry.teks}</p>
            </li>
          ))}
        </ol>
      )}
      <p className="mt-4 flex items-center gap-1.5 text-[11px] text-steel">
        <Icon name="info" size={13} />
        Jurnal ikut tersimpan dalam simpanan otomatis, slot manual, dan ekspor JSON.
      </p>
      <span className="sr-only">Fase saat ini: {phaseTitle(state.phase)}</span>
    </Modal>
  );
}
