import { OLD_AGE_LIMIT } from '../game/actions';
import {
  comingUpList,
  featuredMilestone,
  yearsUntilOldAge,
  type ComingUpIcon,
  type ComingUpMilestone,
} from '../game/comingUp';
import { useGame } from '../state/GameContext';
import { Icon, type IconName } from './Icon';
import { Modal } from './Modal';
import type { PanelKey } from './Sidebar';

const PANEL_LABEL: Record<ComingUpMilestone['panel'], string> = {
  character: 'Character',
  squad: 'Squad',
  career: 'Career',
  relationships: 'Relationships',
  lineage: 'Lineage',
};

function MilestoneIcon({ icon }: { icon: ComingUpIcon }) {
  return (
    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-magenta/45 bg-magenta/10 text-magenta">
      <Icon name={icon as IconName} size={17} />
    </span>
  );
}

function MilestoneProgress({ item }: { item: ComingUpMilestone }) {
  const pct = Math.round(item.progress * 100);
  return (
    <div className="mt-2 flex items-center gap-2">
      <div className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-night/80" role="progressbar" aria-label={`Progres ${item.title}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
        <div className="h-full rounded-full bg-gradient-to-r from-magenta to-gold" style={{ width: `${pct}%` }} />
      </div>
      <span className="w-14 shrink-0 text-right text-[10px] font-bold tabular-nums text-gold">{item.progressLabel}</span>
    </div>
  );
}

export interface ComingUpPanelProps {
  inline?: boolean;
  onClose: () => void;
  onNavigate?: (panel: PanelKey) => void;
}

/** Panel "COMING UP" (Tahap 20): milestone terdekat dengan progres dan pintasan ke panel terkait. */
export function ComingUpPanel({ inline = false, onClose, onNavigate }: ComingUpPanelProps) {
  const { state, play } = useGame();
  if (!state) return null;
  const list = comingUpList(state);
  const featured = featuredMilestone(state);
  const remaining = yearsUntilOldAge(state);
  const others = featured ? list.filter((item) => item.id !== featured.id) : list;

  return (
    <Modal
      inline={inline}
      title="Coming Up"
      subtitle="Milestone terdekat di perjalananmu"
      icon="flag"
      onClose={onClose}
      size="lg"
    >
      {featured && (
        <section className="panel-gold mb-3 px-4 py-3" aria-label="Milestone terdekat">
          <p className="section-label">Paling Dekat</p>
          <div className="flex items-start gap-3">
            <MilestoneIcon icon={featured.icon} />
            <div className="min-w-0 flex-1">
              <h3 className="font-display text-xl leading-tight text-gold">{featured.title}</h3>
              <p className="mt-0.5 text-xs leading-relaxed text-silver">{featured.detail}</p>
              <MilestoneProgress item={featured} />
            </div>
          </div>
        </section>
      )}

      {list.length === 0 ? (
        <p className="rounded-xl border border-dashed border-amethyst/50 bg-night/40 px-3 py-3 text-sm text-steel">
          Semua milestone hidup ini sudah tercapai. Lanjutkan tahun-tahunmu hingga usia {OLD_AGE_LIMIT} untuk mewariskan takdir.
        </p>
      ) : others.length > 0 ? (
        <ul className="grid gap-2 sm:grid-cols-2">
          {others.map((item) => (
            <li key={item.id} className="panel-soft flex flex-col px-3 py-3">
              <div className="flex items-start gap-2.5">
                <MilestoneIcon icon={item.icon} />
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-bold leading-snug text-silver">{item.title}</h3>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-steel">{item.detail}</p>
                </div>
              </div>
              <div className="mt-2 flex items-end gap-2">
                <div className="min-w-0 flex-1">
                  <MilestoneProgress item={item} />
                </div>
                {onNavigate && (
                  <button
                    type="button"
                    className="btn-soft shrink-0 !px-2.5 !py-1 !text-[11px]"
                    onClick={() => {
                      play('click');
                      onNavigate(item.panel);
                    }}
                  >
                    {PANEL_LABEL[item.panel]}
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      ) : null}

      <p className="mt-3 flex items-center gap-1.5 text-[11px] text-steel">
        <Icon name="hourglass" size={13} className="text-gold" />
        {remaining > 0
          ? `Usia tua dalam ${remaining} tahun lagi (usia 60). Setiap tahun adalah satu giliran.`
          : 'Usia tua telah tiba — perjalanan akan segera diwariskan.'}
      </p>
    </Modal>
  );
}

/** Kartu ringkas "COMING UP" untuk dasbor: menampilkan milestone terdekat dan jumlah lainnya. */
export function ComingUpCard({ onOpen }: { onOpen?: () => void }) {
  const { state } = useGame();
  if (!state) return null;
  const list = comingUpList(state);
  const featured = featuredMilestone(state);
  if (!featured) return null;
  return (
    <section className="panel p-4" aria-labelledby="coming-up-title">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="section-label">Coming Up</p>
          <h2 id="coming-up-title" className="font-display text-xl leading-tight text-gold">
            {featured.title}
          </h2>
        </div>
        {onOpen && (
          <button type="button" className="btn-soft !px-2.5 !py-1 !text-[11px]" onClick={onOpen}>
            <Icon name="flag" size={12} /> Semua
          </button>
        )}
      </div>
      <p className="mt-1 text-[11px] leading-relaxed text-steel">{featured.detail}</p>
      <MilestoneProgress item={featured} />
      {list.length > 1 && (
        <p className="mt-2 text-[11px] text-steel">+{list.length - 1} milestone lain menanti.</p>
      )}
    </section>
  );
}
