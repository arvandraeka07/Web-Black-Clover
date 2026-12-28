import { useId } from 'react';
import { toRoman } from '../game/roman';
import {
  recapChangeLabel,
  recapChangeTone,
  type YearRecap,
} from '../game/recap';
import { Icon } from './Icon';
import { Modal } from './Modal';

export interface YearRecapModalProps {
  recap: YearRecap;
  onClose: () => void;
  onOpenJournal: () => void;
}

/** Tahap 19: ringkasan "Tahun telah berlalu" + reveal naik level ala BitGrimoire. */
export function YearRecapModal({ recap, onClose, onOpenJournal }: YearRecapModalProps) {
  const gainId = useId();
  const journal = recap.journal.slice(0, 6);
  const extraJournal = recap.journal.length - journal.length;
  const levelLine =
    recap.levelsGained > 0
      ? `Lv ${recap.levelBefore} → Lv ${recap.levelAfter}`
      : `Lv ${recap.levelAfter}`;

  return (
    <Modal
      title={`Tahun ${recap.completedYear} telah berlalu`}
      subtitle={`${recap.name} · Usia ${toRoman(recap.ageBefore)} → ${toRoman(recap.ageAfter)}`}
      icon="hourglass"
      onClose={onClose}
      size="md"
      footer={
        <>
          {recap.journal.length > 0 && (
            <button type="button" className="btn-soft !text-xs" onClick={onOpenJournal}>
              <Icon name="parchment" size={15} /> Buka Jurnal
            </button>
          )}
          <button type="button" className="btn-gold !text-xs" onClick={onClose} autoFocus>
            <Icon name="check" size={15} /> Lanjutkan Perjalanan
          </button>
        </>
      }
    >
      <p className="text-sm leading-relaxed text-silver">
        Waktu berputar satu tahun. Usia {toRoman(recap.ageBefore)} kini menjadi{' '}
        <span className="font-bold text-gold">usia {toRoman(recap.ageAfter)}</span>.
      </p>

      {recap.levelsGained > 0 || recap.attrPointsGained > 0 || recap.skillPointsGained > 0 ? (
        <section className="panel-gold anim-pop mt-3 px-4 py-3" aria-labelledby={gainId}>
          <div className="flex items-center gap-2">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[3px] border border-gold/70 bg-night/70 text-gold">
              <Icon name="sparkles" size={18} />
            </span>
            <div className="min-w-0">
              <h3 id={gainId} className="font-display text-lg leading-tight text-gold">
                Naik Level!
              </h3>
              <p className="text-[11px] font-semibold text-silver">{levelLine}</p>
            </div>
          </div>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {recap.attrPointsGained > 0 && (
              <span className="chip !border-rose/50 !text-rose">+{recap.attrPointsGained} Poin Atribut</span>
            )}
            {recap.skillPointsGained > 0 && (
              <span className="chip !border-sky/50 !text-sky">+{recap.skillPointsGained} Poin Skill</span>
            )}
          </div>
        </section>
      ) : (
        <p className="mt-3 rounded-lg border border-amethyst/30 bg-night/50 px-3 py-2 text-xs text-steel">
          Belum naik level tahun ini. Terus berlatih, belajar, dan jalani misi agar EXP bertambah.
        </p>
      )}

      {recap.promoted && (
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg border border-gold/50 bg-gold/10 px-3 py-2">
          <Icon name="star" size={15} />
          <span className="text-xs font-bold text-gold">Pangkat naik:</span>
          <span className="text-xs text-silver">
            {recap.rankBefore} → <strong className="text-gold">{recap.rankAfter}</strong>
          </span>
        </div>
      )}

      {recap.changes.length > 0 && (
        <section className="mt-3">
          <h3 className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-steel">Perubahan Tahun Ini</h3>
          <div className="flex flex-wrap gap-1.5">
            {recap.changes.map((change) => (
              <span
                key={change.key}
                className={`chip ${
                  recapChangeTone(change) === 'naik'
                    ? '!border-rose/50 !text-rose'
                    : '!border-blood/50 !text-blood'
                }`}
              >
                {recapChangeLabel(change)}
              </span>
            ))}
          </div>
        </section>
      )}

      {journal.length > 0 && (
        <section className="mt-3">
          <h3 className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-steel">Catatan Baru di Jurnal</h3>
          <ul className="space-y-1.5">
            {journal.map((entry) => (
              <li key={entry.id} className="parchment px-3 py-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-full bg-ink/90 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-parchment">
                    {entry.yang}
                  </span>
                  <span className="text-[10px] font-semibold text-ink/65">Usia {toRoman(entry.usia)}</span>
                </div>
                <p className="mt-0.5 font-display text-base leading-tight text-ink">{entry.judul}</p>
                <p className="text-xs leading-relaxed text-ink/85">{entry.teks}</p>
              </li>
            ))}
          </ul>
          {extraJournal > 0 && (
            <p className="mt-1.5 text-[11px] text-steel">+{extraJournal} catatan lain tersimpan di Jurnal Takdir.</p>
          )}
        </section>
      )}
    </Modal>
  );
}
