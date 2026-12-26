import { getWorldBranchEvent } from '../data';
import { describeWorldChoice } from '../game/worldEvents';
import { useGame } from '../state/GameContext';
import { Icon } from './Icon';

/** Kartu peristiwa dunia bercabang (Tahap 7): pilihan pemain mengubah dunia & Kronik alternatif. */
export function WorldEventCard() {
  const { state, dispatch, play } = useGame();
  if (!state || state.phase !== 'dashboard') return null;
  const event = getWorldBranchEvent(state.actions.pendingWorldEventId ?? '');
  if (!event) return null;

  const choose = (index: number) => {
    dispatch({ type: 'RESOLVE_WORLD_EVENT', choiceIndex: index });
    play('confirm');
  };

  return (
    <section
      className="rounded-[4px] border-2 border-gold/70 bg-[#0d1712] p-4 shadow-[0_3px_0_0_rgba(0,0,0,0.55)]"
      aria-labelledby="world-event-title"
    >
      <div className="flex items-start gap-2.5">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[3px] border border-gold/60 bg-gold/10 text-gold">
          <Icon name="flag" size={20} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="section-label !text-gold">Peristiwa Dunia · Takdir Bercabang</p>
          <h2 id="world-event-title" className="font-display text-[22px] font-bold leading-tight text-silver">
            {event.judul}
          </h2>
          <p className="mt-1 text-[12px] leading-relaxed text-steel">{event.ringkasan}</p>
        </div>
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {event.pilihan.map((choice, index) => {
          const chips = describeWorldChoice(choice);
          return (
            <button key={index} type="button" className="choice-card !p-3 text-left" onClick={() => choose(index)}>
              <span className="block text-[13px] font-bold leading-tight text-silver">{choice.teks}</span>
              {choice.ringkasan ? (
                <span className="mt-0.5 block text-[11px] leading-snug text-steel">{choice.ringkasan}</span>
              ) : null}
              {chips.length > 0 ? (
                <span className="mt-1.5 flex flex-wrap gap-1">
                  {chips.map((c) => (
                    <span key={c} className="pixel-pill border-gold/50 bg-gold/10 text-gold">
                      {c}
                    </span>
                  ))}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-[10px] leading-snug text-steel">
        Pilihanmu tercatat di Kronik Kerajaan dan mengubah dunia secara permanen.
      </p>
    </section>
  );
}
