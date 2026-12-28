import { useState } from 'react';
import { HOME_HINT } from '../game/hints';
import { slotSummary } from '../game/labels';
import { legacyBonusLabel } from '../game/legacy';
import { useGame } from '../state/GameContext';
import type { Appearance } from '../types/game';
import { Icon } from '../components/Icon';
import { Logo } from '../components/Logo';
import { Modal } from '../components/Modal';
import { SaveModal } from '../components/SaveModal';
import { SettingsModal } from '../components/SettingsModal';
import { HintModal } from '../components/HintModal';
import { SandboxModal } from '../components/SandboxModal';
import { PixelAvatar } from '../components/PixelAvatar';
import { pixelAssetUrl, titleArtKey } from '../art/assets';

export interface HomeScreenProps {
  onNewGame: () => void;
}

type HomeModal = null | 'load' | 'settings' | 'credits' | 'hint' | 'confirm-new' | 'sandbox';

const SHOWCASE: { appearance: Appearance; gender: 'male' | 'female' }[] = [
  {
    appearance: { hairColor: '#b9c2da', skinColor: '#ffd9b0', eyeColor: '#2f7ae0', hairStyle: 'spiky' },
    gender: 'male',
  },
  {
    appearance: { hairColor: '#e9b93f', skinColor: '#ffd9b0', eyeColor: '#27a862', hairStyle: 'long' },
    gender: 'female',
  },
];

/** Halaman judul: menu utama di kiri dan panggung chibi "Main Sendiri" di kanan. */
export function HomeScreen({ onNewGame }: HomeScreenProps) {
  const { continueGame, autosaveInfo, settings, refreshAutosaveInfo, play, legacy, sandboxInfo, continueSandbox } = useGame();
  const [modal, setModal] = useState<HomeModal>(null);
  const [error, setError] = useState<string | null>(null);

  const onContinue = () => {
    setError(null);
    const res = continueGame();
    if (!res.ok) {
      setError(res.error ?? 'Gagal memuat simpanan otomatis.');
      refreshAutosaveInfo();
      return;
    }
    play('confirm');
  };

  return (
    <div className="relative min-h-screen overflow-hidden">
      <main className="relative z-10 mx-auto flex min-h-screen w-full max-w-5xl flex-col px-4 pb-10 pt-6 sm:px-6 sm:pt-10">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <Logo size={52} />
            <div>
              <h1 className="font-display text-3xl leading-none text-gold sm:text-4xl">Kitab Takdirku</h1>
              <p className="mt-2 text-sm text-[#cfe0d9]">Kisah penyihir lintas generasi. Fan game non-komersial.</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            {settings.showHints && (
              <button type="button" className="btn-icon" onClick={() => setModal('hint')} aria-label="Langkah berikutnya">
                <Icon name="info" size={16} />
              </button>
            )}
            <button type="button" className="btn-icon" onClick={() => setModal('settings')} aria-label="Pengaturan">
              <Icon name="settings" size={16} />
            </button>
          </div>
        </header>

        <section className="mt-6 grid flex-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
          {/* Panel menu */}
          <div className="panel anim-rise p-3.5 sm:p-4">
            <p className="section-label mb-2.5 px-1">Menu Utama</p>
            <div className="space-y-2.5">
              <button
                type="button"
                className="btn-primary w-full !justify-start !px-4 !py-3 !text-left"
                onClick={onContinue}
                disabled={!autosaveInfo}
              >
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[6px] bg-white/15">
                  <Icon name="play" size={17} filled />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-bold">Lanjutkan</span>
                  <span className="block truncate text-[11px] font-medium opacity-85">
                    {autosaveInfo ? slotSummary(autosaveInfo) : 'Belum ada simpanan otomatis'}
                  </span>
                </span>
                <Icon name="arrowRight" size={17} className="shrink-0 opacity-80" />
              </button>

              <button
                type="button"
                className="btn-gold w-full !justify-start !px-4 !py-3 !text-left"
                onClick={() => (autosaveInfo ? setModal('confirm-new') : onNewGame())}
              >
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[6px] bg-[#231800]/15">
                  <Icon name="sparkles" size={17} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-bold">Game Baru</span>
                  <span className="block text-[11px] font-medium opacity-80">Buat karakter dan mulai sejak bayi (usia 0)</span>
                </span>
                <Icon name="arrowRight" size={17} className="shrink-0 opacity-70" />
              </button>

              {legacy.lives > 0 && (
                <div className="panel-soft flex items-start gap-2.5 px-3 py-2.5">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[6px] border border-gold/40 bg-gold/10 text-gold">
                    <Icon name="crown" size={15} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-gold">
                      Warisan {legacy.lives} kehidupan
                    </p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-steel">{legacyBonusLabel(legacy)}</p>
                    {legacy.names.length > 0 && (
                      <p className="mt-0.5 truncate text-[10px] text-steel/80">{legacy.names.join(' · ')}</p>
                    )}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <button type="button" className="btn-ghost !justify-start !px-3 !py-2.5" onClick={() => setModal('load')}>
                  <Icon name="upload" size={16} className="shrink-0 text-gold" />
                  <span className="text-left leading-tight">
                    <span className="block text-sm font-bold">Muat Game</span>
                    <span className="block text-[10px] font-medium text-steel">3 slot &amp; impor JSON</span>
                  </span>
                </button>
                <button type="button" className="btn-ghost !justify-start !px-3 !py-2.5" onClick={() => setModal('settings')}>
                  <Icon name="settings" size={16} className="shrink-0 text-gold" />
                  <span className="text-left leading-tight">
                    <span className="block text-sm font-bold">Pengaturan</span>
                    <span className="block text-[10px] font-medium text-steel">Suara &amp; animasi</span>
                  </span>
                </button>
              </div>

              <button type="button" className="btn-soft w-full !justify-start !px-3.5 !py-2.5" onClick={() => setModal('credits')}>
                <Icon name="star" size={16} className="text-gold" />
                <span className="flex-1 text-left text-sm font-bold">Kredit</span>
                <Icon name="chevronRight" size={15} className="opacity-60" />
              </button>

              <button
                type="button"
                className="btn-soft w-full !justify-start !px-3.5 !py-2.5"
                onClick={() => setModal('sandbox')}
              >
                <Icon name="flag" size={16} className="text-gold" />
                <span className="min-w-0 flex-1 text-left leading-tight">
                  <span className="block text-sm font-bold">Sandbox</span>
                  <span className="block text-[10px] font-medium text-steel">Mode bebas: atur karakter lalu mulai di dasbor</span>
                </span>
                <Icon name="chevronRight" size={15} className="opacity-60" />
              </button>

              {sandboxInfo && (
                <button
                  type="button"
                  className="btn-soft w-full !justify-start !px-3.5 !py-2.5"
                  onClick={() => {
                    const res = continueSandbox();
                    if (res.ok) play('confirm');
                  }}
                >
                  <Icon name="play" size={15} filled className="text-gold" />
                  <span className="min-w-0 flex-1 text-left leading-tight">
                    <span className="block text-sm font-bold">Lanjutkan Sandbox</span>
                    <span className="block truncate text-[10px] font-medium text-steel">{slotSummary(sandboxInfo)}</span>
                  </span>
                  <Icon name="arrowRight" size={15} className="opacity-60" />
                </button>
              )}
            </div>

            {error && (
              <p role="alert" className="mt-3 flex items-start gap-2 rounded-[6px] border border-blood/60 bg-blood/20 px-3 py-2 text-xs text-[#ffb3b3]">
                <Icon name="alert" size={14} className="mt-0.5 shrink-0" /> {error}
              </p>
            )}

            <p className="mt-4 flex items-start gap-1.5 text-[11px] leading-relaxed text-steel">
              <Icon name="save" size={13} className="mt-0.5 shrink-0" />
              Progres tersimpan otomatis di browser ini (LocalStorage) setiap giliran. Tutup browser lalu tekan
              “Lanjutkan” untuk meneruskan.
            </p>
          </div>

          {/* Panggung chibi */}
          <div className="panel anim-rise relative overflow-hidden px-4 py-6 text-center sm:px-6" style={{ animationDelay: '100ms' }}>
            {titleArtKey() && (
              <img
                src={pixelAssetUrl(titleArtKey()!)}
                alt="Black Clover: Kitab Takdirku"
                draggable={false}
                className="relative mx-auto mb-2 block h-auto max-h-[190px] w-full max-w-[440px] object-contain"
                style={{ imageRendering: 'pixelated' }}
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
            )}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-[#123a2c]" aria-hidden="true" />
            <div className="pointer-events-none absolute inset-x-0 bottom-24 h-1 bg-[#2f6b45]" aria-hidden="true" />

            <div className="relative mx-auto flex max-w-md items-end justify-center gap-6 pb-2 pt-4 sm:gap-10 sm:pb-4">
              {SHOWCASE.map(({ appearance, gender }) => (
                <div key={gender} className="bob" style={{ animationDelay: gender === 'female' ? '0.4s' : undefined }}>
                  <PixelAvatar appearance={appearance} gender={gender} size={128} className="sm:!w-[152px]" />
                </div>
              ))}
            </div>

            <h2 className="relative mt-2 font-display text-2xl font-bold text-silver">Main Sendiri</h2>
            <p className="relative mt-1.5 text-sm text-[#cfe0d9]">Lahir, tumbuh, dan kejar takdirmu.</p>
            <p className="relative mx-auto mt-3 max-w-sm text-xs leading-relaxed text-steel">
              Jalani masa kecil di Desa Hage, terima grimoire di usia lima belas, ikuti ujian masuk Magic Knights,
              bertarung di arena, dan pilih pasukan yang akan membentuk takdirmu.
            </p>
          </div>
        </section>

        <footer className="mt-8 border-t border-amethyst/30 pt-4 text-center text-[11px] leading-relaxed text-steel/80">
          Black Clover: Kitab Takdirku — game web fan-made non-komersial buatan penggemar. Seluruh teks, lambang, potret,
          ikon, dan efek dibuat orisinal; tidak memakai aset resmi dan tidak berafiliasi dengan pemegang hak cipta.
        </footer>
      </main>

      {modal === 'load' && <SaveModal mode="load" onClose={() => setModal(null)} />}
      {modal === 'settings' && <SettingsModal onClose={() => setModal(null)} />}
      {modal === 'hint' && <HintModal title={HOME_HINT.title} text={HOME_HINT.text} onClose={() => setModal(null)} />}
      {modal === 'sandbox' && <SandboxModal onClose={() => setModal(null)} />}
      {modal === 'credits' && (
        <Modal title="Kredit" subtitle="Tentang game fan-made ini" icon="star" onClose={() => setModal(null)} size="md">
          <div className="space-y-3 text-sm leading-relaxed text-silver">
            <p>
              <strong className="text-gold">Black Clover: Kitab Takdirku</strong> adalah game web
              fan-made non-komersial. Dibuat sebagai proyek penggemar, tanpa iklan, tanpa pembayaran, dan tanpa mata uang
              nyata (semua ekonomi memakai Yul dalam game).
            </p>
            <p>
              Inspirasi dunia berasal dari serial <em>Black Clover</em>. Tidak ada gambar, logo, musik, dialog, atau aset
              resmi yang dipakai. Tokoh kanon hanya disebut namanya; dialog ditulis ulang; lambang, potret, ikon, latar,
              dan efek suara dibuat orisinal di dalam kode.
            </p>
            <ul className="list-inside list-disc space-y-1 text-steel">
              <li>Font judul: Pixelify Sans · font isi: Nunito (Google Fonts, lisensi terbuka).</li>
              <li>Ikon piksel: Pixelarticons (MIT, © Gerrit Halfmann).</li>
              <li>Teknologi: React, TypeScript, Vite, Tailwind CSS, Vitest.</li>
              <li>Efek suara: disintesis langsung dengan Web Audio API.</li>
              <li>Data game: berkas JSON bertipe di <code className="text-gold">src/data</code>.</li>
            </ul>
            <p className="text-xs text-steel">
              Black Clover dan karakternya adalah milik Yuki Tabata / Shueisha dan pemegang hak terkait. Proyek ini tidak
              berafiliasi dengan mereka.
            </p>
          </div>
        </Modal>
      )}
      {modal === 'confirm-new' && (
        <Modal
          title="Mulai Game Baru?"
          icon="alert"
          onClose={() => setModal(null)}
          size="sm"
          footer={
            <>
              <button type="button" className="btn-soft" onClick={() => setModal(null)}>
                Batal
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  setModal(null);
                  onNewGame();
                }}
              >
                <Icon name="sparkles" size={15} /> Ya, mulai baru
              </button>
            </>
          }
        >
          <p className="text-sm leading-relaxed text-silver">
            Simpanan otomatis saat ini ({autosaveInfo ? slotSummary(autosaveInfo) : 'tidak diketahui'}) akan tertimpa
            setelah kamu menyelesaikan pembuatan karakter. Slot manual 1–3 tidak terpengaruh.
          </p>
          <p className="mt-2 text-xs text-steel">Mau menyimpan dulu? Tutup dialog ini, muat game, lalu simpan ke slot manual.</p>
        </Modal>
      )}
    </div>
  );
}
