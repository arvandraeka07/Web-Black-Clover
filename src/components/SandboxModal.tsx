import { useState, type ReactNode } from 'react';
import { ATTRIBUTES, NATURES, ORIGINS } from '../data';
import { RANKS } from '../game/ranks';
import {
  SANDBOX_MAX_YUL,
  SANDBOX_MIN_AGE,
  defaultSandboxConfig,
  type SandboxConfig,
} from '../game/sandbox';
import { OLD_AGE_LIMIT } from '../game/actions';
import { MAX_LEVEL } from '../game/progression';
import { useGame } from '../state/GameContext';
import { Icon } from './Icon';
import { Modal } from './Modal';

export interface SandboxModalProps {
  onClose: () => void;
}

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-steel">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[10px] leading-snug text-steel/80">{hint}</span>}
    </label>
  );
}

/** Tahap 23: dialog pengaturan Mode Sandbox di beranda. */
export function SandboxModal({ onClose }: SandboxModalProps) {
  const { startSandbox, play } = useGame();
  const [config, setConfig] = useState<SandboxConfig>(() => defaultSandboxConfig());
  const patch = (next: Partial<SandboxConfig>) => setConfig((prev) => ({ ...prev, ...next }));

  return (
    <Modal
      title="Mode Sandbox"
      subtitle="Atur karaktermu bebas, lalu langsung mulai di dasbor"
      icon="flag"
      onClose={onClose}
      size="md"
      footer={
        <>
          <button type="button" className="btn-soft !text-xs" onClick={onClose}>
            Batal
          </button>
          <button
            type="button"
            className="btn-gold !text-xs"
            onClick={() => {
              play('confirm');
              startSandbox(config);
              onClose();
            }}
          >
            <Icon name="play" size={14} filled /> Mulai Sandbox
          </button>
        </>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Field label="Nama karakter">
            <input
              type="text"
              className="field-input w-full"
              value={config.name}
              maxLength={20}
              onChange={(e) => patch({ name: e.target.value })}
              placeholder="Nama (maks. 20 huruf)"
            />
          </Field>
        </div>
        <Field label="Atribut Grimoire">
          <select
            className="field-input w-full"
            value={config.attribute}
            onChange={(e) => patch({ attribute: e.target.value as SandboxConfig['attribute'] })}
          >
            {ATTRIBUTES.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Sifat">
          <select
            className="field-input w-full"
            value={config.nature}
            onChange={(e) => patch({ nature: e.target.value as SandboxConfig['nature'] })}
          >
            {NATURES.map((n) => (
              <option key={n.id} value={n.id}>
                {n.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Asal keluarga">
          <select
            className="field-input w-full"
            value={config.origin}
            onChange={(e) => patch({ origin: e.target.value as SandboxConfig['origin'] })}
          >
            {ORIGINS.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Pangkat">
          <select
            className="field-input w-full"
            value={config.rankIndex}
            onChange={(e) => patch({ rankIndex: Number(e.target.value) })}
          >
            {RANKS.map((r, i) => (
              <option key={r.name} value={i}>
                {r.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Usia" hint={`${SANDBOX_MIN_AGE}–${OLD_AGE_LIMIT - 1} tahun`}>
          <input
            type="number"
            className="field-input w-full"
            min={SANDBOX_MIN_AGE}
            max={OLD_AGE_LIMIT - 1}
            value={config.age}
            onChange={(e) => patch({ age: Number(e.target.value) })}
          />
        </Field>
        <Field label="Level" hint={`1–${MAX_LEVEL}`}>
          <input
            type="number"
            className="field-input w-full"
            min={1}
            max={MAX_LEVEL}
            value={config.level}
            onChange={(e) => patch({ level: Number(e.target.value) })}
          />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Yul" hint={`0–${SANDBOX_MAX_YUL} Yul`}>
            <input
              type="number"
              className="field-input w-full"
              min={0}
              max={SANDBOX_MAX_YUL}
              value={config.yul}
              onChange={(e) => patch({ yul: Number(e.target.value) })}
            />
          </Field>
        </div>
      </div>
      <p className="mt-3 flex items-start gap-1.5 rounded-lg border border-gold/40 bg-gold/10 px-3 py-2 text-[11px] leading-relaxed text-silver">
        <Icon name="info" size={13} className="mt-0.5 shrink-0 text-gold" />
        Mode Sandbox punya simpanan otomatis sendiri dan tidak menimpa simpanan utama maupun arsip warisan. Mulai di fase
        dasbor dengan AP penuh; lanjutkan bermain seperti biasa untuk menguji fitur.
      </p>
    </Modal>
  );
}
