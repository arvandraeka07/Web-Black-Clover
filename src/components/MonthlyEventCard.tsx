import { getMonthlyEvent } from '../data';
import { formatEffectSummary } from '../game/progression';
import { useGame } from '../state/GameContext';
import { Icon } from './Icon';

/** Kartu peristiwa tahunan (Fase 2): muncul di awal tahun, pemain memilih satu dari dua opsi. */
export function MonthlyEventCard() {
  const { state, dispatch, play } = useGame();
  if (!state || state.phase !== 'dashboard') return null;
  const event = getMonthlyEvent(state.actions.pendingEventId ?? '');
  if (!event) return null;

  const choose = (index: number) => {
    dispatch({ type: 'RESOLVE_EVENT', choiceIndex: index });
    play('confirm');
  };

  return (
    <section className="rounded-[4px] border-2 border-gold/70 bg-[#0d1712] p-4 shadow-[0_3px_0_0_rgba(0,0,0,0.55)]" aria-labelledby="monthly-event-title">
      <div className="flex items-start gap-2.5">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[3px] border border-gold/60 bg-gold/10 text-gold">
          <Icon name="parchment" size={20} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="section-label !text-gold">Peristiwa Tahun Ini</p>
          <h2 id="monthly-event-title" className="font-display text-[22px] font-bold leading-tight text-silver">
            {event.judul}
          </h2>
          <p className="mt-1 text-[12px] leading-relaxed text-steel">{event.teks}</p>
        </div>
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {event.pilihan.map((choice, index) => {
          const gains = formatEffectSummary(choice.efek);
          return (
            <button key={index} type="button" className="choice-card !p-3 text-left" onClick={() => choose(index)}>
              <span className="block text-[13px] font-bold leading-tight text-silver">{choice.teks}</span>
              <span className="mt-1.5 flex flex-wrap gap-1">
                {gains.map((g) => (
                  <span key={g} className="pixel-pill border-magenta/50 bg-magenta/10 text-rose">
                    {g}
                  </span>
                ))}
                {choice.kebahagiaan ? (
                  <span
                    className={`pixel-pill ${
                      choice.kebahagiaan > 0 ? 'border-gold/60 bg-gold/10 text-gold' : 'border-blood/60 bg-blood/10 text-rose'
                    }`}
                  >
                    <Icon name="smile" size={11} /> {choice.kebahagiaan > 0 ? '+' : ''}
                    {choice.kebahagiaan}
                  </span>
                ) : null}
                {choice.clovers ? (
                  <span className="pixel-pill border-magenta/60 bg-magenta/10 text-rose">
                    <Icon name="clover" size={11} /> +{choice.clovers} Clover
                  </span>
                ) : null}
                {choice.spins ? (
                  <span className="pixel-pill border-violet/60 bg-violet/10 text-violet">
                    <Icon name="refresh" size={11} /> +{choice.spins} Putaran
                  </span>
                ) : null}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
