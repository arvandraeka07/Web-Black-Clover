import { Icon } from './Icon';
import { Modal } from './Modal';

export interface HintModalProps {
  title: string;
  text: string;
  onClose: () => void;
}

/** Dialog "Langkah Berikutnya": petunjuk kontekstual apa yang harus dilakukan pemain. */
export function HintModal({ title, text, onClose }: HintModalProps) {
  return (
    <Modal
      title="Langkah Berikutnya"
      subtitle={title}
      icon="info"
      onClose={onClose}
      size="sm"
      footer={
        <button type="button" className="btn-gold" onClick={onClose}>
          <Icon name="check" size={16} /> Mengerti
        </button>
      }
    >
      <p className="text-sm leading-relaxed text-silver">{text}</p>
    </Modal>
  );
}
