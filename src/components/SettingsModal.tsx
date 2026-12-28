import type { ReactNode } from 'react';
import { useGame } from '../state/GameContext';
import { Icon } from './Icon';
import { Modal } from './Modal';

export interface ToggleProps {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
  description?: string;
  icon?: ReactNode;
}

/** Saklar aksesibel berbasis input checkbox asli. */
export function Toggle({ checked, onChange, label, description, icon }: ToggleProps) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-amethyst/40 bg-plum/40 px-3.5 py-3 transition-colors hover:border-gold/40">
      {icon && <span className="mt-0.5 text-gold">{icon}</span>}
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-silver">{label}</span>
        {description && <span className="mt-0.5 block text-xs leading-relaxed text-steel">{description}</span>}
      </span>
      <input
        type="checkbox"
        className="peer sr-only"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span
        aria-hidden="true"
        className="relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full border border-amethyst/60 bg-night/80 transition-colors after:absolute after:left-0.5 after:h-[18px] after:w-[18px] after:rounded-full after:bg-steel after:transition-transform after:content-[''] peer-checked:border-gold peer-checked:bg-gold/30 peer-checked:after:translate-x-5 peer-checked:after:bg-gold peer-focus-visible:ring-2 peer-focus-visible:ring-gold/60"
      />
    </label>
  );
}

export interface SettingsModalProps {
  onClose: () => void;
}

/** Pengaturan: suara, kurangi animasi, dan tombol petunjuk. */
export function SettingsModal({ onClose }: SettingsModalProps) {
  const { settings, updateSettings } = useGame();
  return (
    <Modal title="Pengaturan" subtitle="Preferensi tersimpan otomatis di browser ini." icon="settings" onClose={onClose}>
      <div className="space-y-2.5">
        <Toggle
          checked={settings.sound}
          onChange={(sound) => updateSettings({ sound })}
          label="Efek suara (Web Audio)"
          description="Bunyi sintetis lembut untuk klik, serangan sihir, grimoire, dan kemenangan. Tanpa berkas audio."
          icon={<Icon name={settings.sound ? 'volume' : 'volumeOff'} size={18} />}
        />
        <Toggle
          checked={settings.music}
          onChange={(music) => updateSettings({ music })}
          label="Musik latar (Web Audio)"
          description="Alunan ambient pelan yang disintesis langsung di browser: pad akor dan melodi pentatonik 16 detik. Ikut berhenti bila Efek suara dimatikan."
          icon={<Icon name={settings.music ? 'volume' : 'volumeOff'} size={18} />}
        />
        <Toggle
          checked={settings.reduceAnimations}
          onChange={(reduceAnimations) => updateSettings({ reduceAnimations })}
          label="Kurangi animasi"
          description="Mematikan partikel, goyangan layar, dan transisi. Direkomendasikan bila kamu sensitif terhadap gerakan."
          icon={<Icon name="wind" size={18} />}
        />
        <Toggle
          checked={settings.showHints}
          onChange={(showHints) => updateSettings({ showHints })}
          label="Tampilkan tombol Langkah Berikutnya"
          description="Tombol petunjuk kontekstual di bilah atas dan beranda."
          icon={<Icon name="info" size={18} />}
        />
        <Toggle
          checked={settings.deathRisk === 'legacy'}
          onChange={(legacy) => updateSettings({ deathRisk: legacy ? 'legacy' : 'safe' })}
          label="Risiko kematian di misi mematikan (matikan untuk Mode Aman)"
          description="Aktif (bawaan): kalah dalam pertarungan mematikan seperti Hadapi Sarang Iblis menamatkan kehidupan dan membuka epilog. Nonaktif (Mode Aman): kalah hanya membuat pingsan dan kehilangan sisa AP. Misi biasa, aktivitas, dan duel ujian tidak pernah mematikan."
          icon={<Icon name="skull" size={18} />}
        />
      </div>
      <p className="mt-4 text-xs leading-relaxed text-steel">
        Pengaturan juga menghormati preferensi sistem operasi “kurangi gerakan”. Perubahan langsung berlaku.
      </p>
    </Modal>
  );
}
