import { useState } from 'react';
import { CODES } from '../data';
import { codeRewardLabels, codeStatus } from '../game/actions';
import { useGame } from '../state/GameContext';
import { Icon } from './Icon';
import { Modal } from './Modal';

export interface CodesPanelProps {
  onClose: () => void;
  inline?: boolean;
}

/** Panel Kode Hadiah (ala Codes di BitGrimoire): tukar kode untuk Yul, Clover, dan Putaran Takdir. */
export function CodesPanel({ onClose, inline = false }: CodesPanelProps) {
  const { state, dispatch, play } = useGame();
  const [input, setInput] = useState('');
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  if (!state) return null;
  const redeemed = state.actions.codesRedeemed;

  const submit = () => {
    const error = codeStatus(state, input);
    if (error) {
      setMessage({ ok: false, text: error });
      play('cancel');
      return;
    }
    const def = CODES.find((c) => c.code === input.trim().toUpperCase());
    if (!def) return;
    dispatch({ type: 'REDEEM_CODE', code: def.code });
    setMessage({ ok: true, text: `Kode ${def.code} berhasil ditukar: ${codeRewardLabels(def).join(', ')}.` });
    setInput('');
    play('coin');
  };

  return (
    <Modal
      inline={inline}
      title="Kode Hadiah"
      subtitle="Tukar kode untuk Yul, Clover, dan Putaran Takdir — setiap kode sekali saja"
      icon="sparkles"
      onClose={onClose}
      size="md"
    >
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <input
          className="field-input !py-2.5"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Masukkan kode…"
          aria-label="Kode hadiah"
          autoComplete="off"
          spellCheck={false}
        />
        <button type="submit" className="btn-primary shrink-0">
          <Icon name="check" size={15} /> Tukar
        </button>
      </form>
      {message && (
        <p
          role="status"
          className={`mt-2 rounded-[3px] border-2 px-3 py-2 text-[12px] font-semibold ${
            message.ok ? 'border-magenta/70 bg-magenta/10 text-rose' : 'border-blood/70 bg-blood/15 text-rose'
          }`}
        >
          {message.text}
        </p>
      )}

      <div className="mt-4 grid grid-cols-3 gap-2 text-center">
        <div className="stat-tile">
          <p className="text-[10px] uppercase tracking-wider text-steel">Clover</p>
          <p className="font-display text-xl font-bold text-magenta">{state.actions.clovers}</p>
        </div>
        <div className="stat-tile">
          <p className="text-[10px] uppercase tracking-wider text-steel">Putaran</p>
          <p className="font-display text-xl font-bold text-silver">{state.actions.spins}</p>
        </div>
        <div className="stat-tile">
          <p className="text-[10px] uppercase tracking-wider text-steel">Diberkati</p>
          <p className="font-display text-xl font-bold text-gold">{state.actions.blessedSpins}</p>
        </div>
      </div>

      <p className="section-label mb-1.5 mt-4">Daftar Kode</p>
      <ul className="space-y-1.5">
        {CODES.map((c) => {
          const used = redeemed.includes(c.code);
          return (
            <li
              key={c.code}
              className={`flex items-center gap-2.5 rounded-[3px] border px-2.5 py-2 text-[12px] ${
                used ? 'border-amethyst bg-night/50 text-steel' : 'border-magenta/40 bg-plum/70 text-silver'
              }`}
            >
              <code className="shrink-0 font-display text-[14px] font-bold tracking-wider text-gold">{c.code}</code>
              <span className="min-w-0 flex-1 truncate text-[11px] text-steel">
                {codeRewardLabels(c).join(' · ')}
              </span>
              {used ? (
                <span className="chip !px-2 !py-0 !text-[10px]">
                  <Icon name="check" size={10} /> Ditukar
                </span>
              ) : (
                <span className="chip !border-gold/60 !px-2 !py-0 !text-[10px] !text-gold">Siap ditukar</span>
              )}
            </li>
          );
        })}
      </ul>
    </Modal>
  );
}
