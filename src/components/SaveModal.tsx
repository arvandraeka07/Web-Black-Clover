import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import { formatSavedAt, slotSummary } from '../game/labels';
import { parseSave, serializeState } from '../game/save';
import { SLOT_COUNT, deleteSlot, listSlots, readSlot, writeSlot } from '../game/storage';
import type { SlotInfo } from '../types/game';
import { useGame } from '../state/GameContext';
import { Icon } from './Icon';
import { Modal } from './Modal';

export interface SaveModalProps {
  mode: 'save' | 'load';
  onClose: () => void;
}

type Pending = { kind: 'save' | 'delete'; index: number } | null;
type Notice = { tone: 'ok' | 'err'; text: string } | null;

/** Dialog simpan/muat: 3 slot manual, ekspor-impor JSON, dan data simpan otomatis. */
export function SaveModal({ mode, onClose }: SaveModalProps) {
  const { state, storage, autosaveInfo, loadFromState, refreshAutosaveInfo, play } = useGame();
  const [slots, setSlots] = useState<SlotInfo[]>(() => listSlots(storage));
  const [pending, setPending] = useState<Pending>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const exportText = useMemo(() => (state && exportOpen ? serializeState(state) : ''), [state, exportOpen]);

  const refresh = () => setSlots(listSlots(storage));

  const saveToSlot = (index: number) => {
    if (!state) return;
    const ok = writeSlot(storage, index, state);
    if (ok) {
      setNotice({ tone: 'ok', text: `Karakter tersimpan ke Slot ${index}.` });
      play('confirm');
    } else {
      setNotice({ tone: 'err', text: 'Gagal menyimpan. Penyimpanan lokal browser tidak tersedia atau penuh.' });
    }
    setPending(null);
    refresh();
    refreshAutosaveInfo();
  };

  const onSaveClick = (index: number) => {
    setNotice(null);
    const info = slots[index - 1];
    if (info?.exists && !(pending?.kind === 'save' && pending.index === index)) {
      setPending({ kind: 'save', index });
      return;
    }
    saveToSlot(index);
  };

  const onLoadClick = (index: number) => {
    setNotice(null);
    const res = readSlot(storage, index);
    if (res === null) {
      setNotice({ tone: 'err', text: `Slot ${index} kosong.` });
      return;
    }
    if (!res.ok) {
      setNotice({ tone: 'err', text: `Slot ${index} rusak dan tidak bisa dimuat: ${res.error}` });
      return;
    }
    loadFromState(res.state);
    play('confirm');
    onClose();
  };

  const onDeleteClick = (index: number) => {
    setNotice(null);
    if (!(pending?.kind === 'delete' && pending.index === index)) {
      setPending({ kind: 'delete', index });
      return;
    }
    deleteSlot(storage, index);
    setPending(null);
    refresh();
    setNotice({ tone: 'ok', text: `Slot ${index} dihapus.` });
    play('cancel');
  };

  const onDownload = () => {
    if (!state) return;
    try {
      const text = serializeState(state);
      const blob = new Blob([text], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `kitab-takdirku-${state.character.name.replace(/[^a-zA-Z0-9_-]+/g, '_') || 'simpanan'}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setNotice({ tone: 'ok', text: 'Berkas JSON simpanan diunduh.' });
      play('confirm');
    } catch {
      setNotice({ tone: 'err', text: 'Browser menolak unduhan. Salin teks JSON secara manual.' });
      setExportOpen(true);
    }
  };

  const onCopy = async () => {
    if (!state) return;
    try {
      await navigator.clipboard.writeText(serializeState(state));
      setNotice({ tone: 'ok', text: 'Teks JSON disalin ke papan klip.' });
    } catch {
      setNotice({ tone: 'err', text: 'Gagal menyalin otomatis. Buka teks lalu salin manual.' });
      setExportOpen(true);
    }
  };

  const onImport = () => {
    setImportError(null);
    const res = parseSave(importText);
    if (!res.ok) {
      setImportError(res.error);
      return;
    }
    loadFromState(res.state);
    play('confirm');
    onClose();
  };

  const onFileChosen = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    file
      .text()
      .then((text) => {
        setImportText(text);
        setImportError(null);
      })
      .catch(() => setImportError('Berkas tidak bisa dibaca.'));
    event.target.value = '';
  };

  const title = mode === 'save' ? 'Simpan & Muat Game' : 'Muat Game';

  return (
    <Modal
      title={title}
      subtitle={
        mode === 'save'
          ? 'Autosave berjalan setiap giliran. Gunakan 3 slot manual untuk cadangan.'
          : 'Pilih slot manual, impor berkas JSON, atau lanjutkan dari beranda.'
      }
      icon="save"
      onClose={onClose}
      size="lg"
    >
      {notice && (
        <p
          role={notice.tone === 'err' ? 'alert' : 'status'}
          className={`mb-3 flex items-start gap-2 rounded-xl border px-3 py-2 text-sm ${
            notice.tone === 'err' ? 'border-blood/60 bg-blood/20 text-rose' : 'border-[#5fe0a0]/40 bg-[#5fe0a0]/10 text-[#a9f0cf]'
          }`}
        >
          <Icon name={notice.tone === 'err' ? 'alert' : 'check'} size={16} className="mt-0.5 shrink-0" />
          {notice.text}
        </p>
      )}

      <section aria-label="Simpanan otomatis" className="panel-soft mb-4 flex flex-wrap items-center gap-3 px-3.5 py-3">
        <span className="grid h-9 w-9 place-items-center rounded-lg border border-[#5fe0a0]/40 bg-[#5fe0a0]/10 text-[#5fe0a0]">
          <Icon name="refresh" size={17} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="section-label">Simpanan Otomatis</p>
          <p className="truncate text-sm text-silver">
            {autosaveInfo ? slotSummary(autosaveInfo) : 'Belum ada simpanan otomatis yang valid.'}
          </p>
          {autosaveInfo?.savedAt && <p className="text-[11px] text-steel">Tersimpan {formatSavedAt(autosaveInfo.savedAt)}</p>}
        </div>
        {!state && autosaveInfo && (
          <span className="chip">
            <Icon name="info" size={12} /> Pakai tombol “Lanjutkan” di beranda
          </span>
        )}
      </section>

      <section aria-label="Slot simpan manual" className="space-y-2">
        <p className="section-label">Slot Manual ({SLOT_COUNT})</p>
        {slots.map((slot) => {
          const isPendingSave = pending?.kind === 'save' && pending.index === slot.index;
          const isPendingDelete = pending?.kind === 'delete' && pending.index === slot.index;
          const broken = slot.exists && slot.name === undefined;
          return (
            <div key={slot.index} className="panel-soft px-3.5 py-3">
              <div className="flex flex-wrap items-center gap-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-gold/35 bg-gold/10 font-display text-lg text-gold">
                  {slot.index}
                </span>
                <div className="min-w-0 flex-1">
                  <p className={`truncate text-sm font-semibold ${broken ? 'text-rose' : 'text-silver'}`}>{slotSummary(slot)}</p>
                  <p className="text-[11px] text-steel">
                    {slot.exists ? (broken ? 'Data rusak — tidak bisa dimuat' : `Disimpan ${formatSavedAt(slot.savedAt)}`) : 'Kosong'}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {mode === 'save' && (
                    <button type="button" className="btn-primary !px-3 !py-1.5 !text-xs" onClick={() => onSaveClick(slot.index)} disabled={!state}>
                      <Icon name="save" size={14} /> {slot.exists ? 'Timpa' : 'Simpan'}
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn-gold !px-3 !py-1.5 !text-xs"
                    onClick={() => onLoadClick(slot.index)}
                    disabled={!slot.exists}
                  >
                    <Icon name="upload" size={14} /> Muat
                  </button>
                  <button
                    type="button"
                    className="btn-danger !px-2.5 !py-1.5 !text-xs"
                    onClick={() => onDeleteClick(slot.index)}
                    disabled={!slot.exists}
                    aria-label={`Hapus Slot ${slot.index}`}
                  >
                    <Icon name="trash" size={14} />
                  </button>
                </div>
              </div>
              {isPendingSave && (
                <div className="mt-2 flex flex-wrap items-center gap-2 rounded-lg border border-gold/40 bg-gold/10 px-3 py-2 text-xs text-silver">
                  <span className="flex-1">Timpa isi Slot {slot.index} dengan progres saat ini?</span>
                  <button type="button" className="btn-gold !px-3 !py-1 !text-xs" onClick={() => saveToSlot(slot.index)}>
                    Ya, timpa
                  </button>
                  <button type="button" className="btn-soft !px-3 !py-1 !text-xs" onClick={() => setPending(null)}>
                    Batal
                  </button>
                </div>
              )}
              {isPendingDelete && (
                <div className="mt-2 flex flex-wrap items-center gap-2 rounded-lg border border-blood/50 bg-blood/15 px-3 py-2 text-xs text-silver">
                  <span className="flex-1">Hapus Slot {slot.index}? Tindakan ini tidak bisa dibatalkan.</span>
                  <button type="button" className="btn-danger !px-3 !py-1 !text-xs" onClick={() => onDeleteClick(slot.index)}>
                    Ya, hapus
                  </button>
                  <button type="button" className="btn-soft !px-3 !py-1 !text-xs" onClick={() => setPending(null)}>
                    Batal
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </section>

      {state && (
        <section aria-label="Ekspor simpanan" className="mt-5">
          <p className="section-label mb-2">Ekspor Simpanan (JSON)</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-soft !text-xs" onClick={onDownload}>
              <Icon name="download" size={15} /> Unduh berkas JSON
            </button>
            <button type="button" className="btn-soft !text-xs" onClick={onCopy}>
              <Icon name="copy" size={15} /> Salin JSON
            </button>
            <button type="button" className="btn-soft !text-xs" onClick={() => setExportOpen((v) => !v)} aria-expanded={exportOpen}>
              <Icon name="file" size={15} /> {exportOpen ? 'Sembunyikan teks' : 'Lihat teks JSON'}
            </button>
          </div>
          {exportOpen && (
            <textarea
              className="field-input mt-2 h-32 resize-y font-mono !text-[11px] leading-relaxed"
              readOnly
              value={exportText}
              aria-label="Teks JSON simpanan"
              onFocus={(event) => event.currentTarget.select()}
            />
          )}
        </section>
      )}

      <section aria-label="Impor simpanan" className="mt-5">
        <p className="section-label mb-2">Impor Simpanan</p>
        <p className="mb-2 text-xs leading-relaxed text-steel">
          Tempel teks JSON hasil ekspor atau pilih berkasnya. Data yang rusak akan ditolak dengan pesan kesalahan, bukan
          membuat game crash. Memuat simpanan akan menggantikan sesi saat ini.
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-soft !text-xs" onClick={() => fileRef.current?.click()}>
            <Icon name="file" size={15} /> Pilih berkas .json
          </button>
          <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={onFileChosen} aria-label="Pilih berkas simpanan" />
        </div>
        <textarea
          className="field-input mt-2 h-24 resize-y font-mono !text-[11px] leading-relaxed"
          placeholder='Tempel JSON simpanan di sini, mis. {"version":1,"state":{...}}'
          value={importText}
          onChange={(event) => {
            setImportText(event.target.value);
            setImportError(null);
          }}
          aria-label="Teks JSON untuk diimpor"
        />
        {importError && (
          <p role="alert" className="mt-1.5 flex items-start gap-1.5 text-xs text-rose">
            <Icon name="alert" size={14} className="mt-0.5 shrink-0" /> {importError}
          </p>
        )}
        <button type="button" className="btn-gold mt-2 !text-xs" onClick={onImport} disabled={importText.trim().length === 0}>
          <Icon name="upload" size={15} /> Impor & Muat
        </button>
      </section>
    </Modal>
  );
}
