import { useState, type CSSProperties } from 'react';
import { HOME_HINT } from '../game/hints';
import { slotSummary } from '../game/labels';
import { useGame } from '../state/GameContext';
import { Icon } from '../components/Icon';
import { Logo } from '../components/Logo';
import { Modal } from '../components/Modal';
import { SceneBackground } from '../components/SceneBackground';
import { SaveModal } from '../components/SaveModal';
import { SettingsModal } from '../components/SettingsModal';
import { HintModal } from '../components/HintModal';

export interface HomeScreenProps {
  onNewGame: () => void;
}

const EMBERS: CSSProperties[] = [
  { left: '8%', animationDelay: '0s', animationDuration: '13s', '--drift': '36px' } as CSSProperties,
  { left: '22%', animationDelay: '3.5s', animationDuration: '16s', '--drift': '-24px' } as CSSProperties,
  { left: '38%', animationDelay: '7s', animationDuration: '12s', '--drift': '18px' } as CSSProperties,
  { left: '55%', animationDelay: '1.5s', animationDuration: '15s', '--drift': '-40px' } as CSSProperties,
  { left: '70%', animationDelay: '5s', animationDuration: '11s', '--drift': '30px' } as CSSProperties,
  { left: '84%', animationDelay: '9s', animationDuration: '17s', '--drift': '-16px' } as CSSProperties,
  { left: '93%', animationDelay: '2.5s', animationDuration: '14s', '--drift': '22px' } as CSSProperties,
];

type HomeModal = null | 'load' | 'settings' | 'credits' | 'hint' | 'confirm-new';

/** Halaman judul: latar dunia fantasi, menu utama, dan ringkasan fitur Tahap 1. */
export function HomeScreen({ onNewGame }: HomeScreenProps) {
  const { continueGame, autosaveInfo, settings, refreshAutosaveInfo, play } = useGame();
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
      <SceneBackground variant="home" accent="#ff2e88" />
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
        {EMBERS.map((style, i) => (
          <span key={i} className="ember" style={style} />
        ))}
      </div>

      <main className="relative z-10 mx-auto flex min-h-screen w-full max-w-6xl flex-col px-4 pb-10 pt-6 sm:px-6">
        <header className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Logo size={44} />
            <div className="leading-tight">
              <p className="font-display text-xl text-gold">Kitab Takdirku</p>
              <p className="text-[10px] uppercase tracking-[0.24em] text-steel">Fan-made · Tahap 1</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            {settings.showHints && (
              <button type="button" className="btn-icon !h-9 !w-9" onClick={() => setModal('hint')} aria-label="Langkah berikutnya">
                <Icon name="info" size={16} />
              </button>
            )}
            <button type="button" className="btn-icon !h-9 !w-9" onClick={() => setModal('settings')} aria-label="Pengaturan">
              <Icon name="settings" size={16} />
            </button>
          </div>
        </header>

        <section className="grid flex-1 items-center gap-8 py-8 lg:grid-cols-[1.15fr_0.85fr] lg:gap-10">
          {/* Hero */}
          <div className="anim-rise">
            <p className="section-label mb-2 flex items-center gap-2">
              <span className="inline-block h-px w-8 bg-gold/60" />
              Kerajaan Clover menanti
            </p>
            <h1 className="font-display text-[3.2rem] leading-[0.9] text-silver drop-shadow-[0_4px_24px_rgba(0,0,0,0.9)] sm:text-7xl lg:text-[5.4rem]">
              Black <span className="text-gold text-shadow-gold">Clover</span>
            </h1>
            <p className="mt-2 font-display text-3xl text-rose text-shadow-glow sm:text-4xl">Kitab Takdirku</p>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-silver/90 sm:text-base">
              Sebuah RPG kehidupan fantasi: jalani masa kecil di Desa Hage, terima grimoire di usia lima belas, ikuti
              ujian masuk Magic Knights, bertarung di arena, dan pilih pasukan yang akan membentuk takdirmu.
            </p>

            <div className="mt-5 flex flex-wrap gap-2">
              <span className="chip"><Icon name="clover" size={13} className="text-gold" /> Masa kecil usia 6–14</span>
              <span className="chip"><Icon name="bookOpen" size={13} className="text-gold" /> 95 atribut grimoire · 3 &amp; 4 daun</span>
              <span className="chip"><Icon name="sparkles" size={13} className="text-gold" /> 27 sifat · 34 garis keturunan</span>
              <span className="chip"><Icon name="swords" size={13} className="text-gold" /> Ujian 5 bagian · 100 poin</span>
              <span className="chip"><Icon name="flag" size={13} className="text-gold" /> 9 pasukan Magic Knights</span>
            </div>

            <div className="mt-7 grid gap-2 sm:grid-cols-3">
              {[
                { icon: 'footprints' as const, title: 'Babak 1 · Masa Kecil', text: '18 peristiwa, 6 latihan, dan takdir yang mulai terbentuk.' },
                { icon: 'bookOpen' as const, title: 'Babak 2 · Grimoire & Ujian', text: 'Chapter 1 lima adegan, ujian praktik, dan duel 1v1.' },
                { icon: 'flag' as const, title: 'Babak 3 · Pasukan', text: 'Tawaran pasukan sesuai pilihanmu, lalu dasbor karakter.' },
              ].map((card) => (
                <div key={card.title} className="panel-soft px-3.5 py-3">
                  <span className="mb-1.5 inline-grid h-8 w-8 place-items-center rounded-lg border border-gold/30 bg-gold/10 text-gold">
                    <Icon name={card.icon} size={16} />
                  </span>
                  <p className="text-[13px] font-bold text-silver">{card.title}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-steel">{card.text}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Menu utama */}
          <div className="panel anim-rise relative overflow-hidden p-4 sm:p-5" style={{ animationDelay: '120ms' }}>
            <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-magenta/20 blur-3xl" aria-hidden="true" />
            <p className="section-label mb-3">Menu Utama</p>

            <div className="space-y-2.5">
              <button
                type="button"
                className="btn-gold w-full !justify-start !px-4 !py-3 !text-left"
                onClick={onContinue}
                disabled={!autosaveInfo}
              >
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-ink/15">
                  <Icon name="play" size={17} filled />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-bold">Lanjutkan</span>
                  <span className="block truncate text-[11px] font-medium opacity-80">
                    {autosaveInfo ? slotSummary(autosaveInfo) : 'Belum ada simpanan otomatis'}
                  </span>
                </span>
                <Icon name="arrowRight" size={17} className="shrink-0 opacity-70" />
              </button>

              <button type="button" className="btn-primary w-full !justify-start !px-4 !py-3 !text-left" onClick={() => (autosaveInfo ? setModal('confirm-new') : onNewGame())}>
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white/10">
                  <Icon name="sparkles" size={17} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-bold">Game Baru</span>
                  <span className="block text-[11px] font-medium opacity-85">Buat karakter dan mulai dari usia 6 tahun</span>
                </span>
                <Icon name="arrowRight" size={17} className="shrink-0 opacity-70" />
              </button>

              <div className="grid grid-cols-2 gap-2.5">
                <button type="button" className="btn-ghost !justify-start !px-3.5 !py-3" onClick={() => setModal('load')}>
                  <Icon name="upload" size={16} className="text-gold" />
                  <span className="text-left leading-tight">
                    <span className="block text-sm font-bold">Muat Game</span>
                    <span className="block text-[10px] font-medium text-steel">3 slot &amp; impor JSON</span>
                  </span>
                </button>
                <button type="button" className="btn-ghost !justify-start !px-3.5 !py-3" onClick={() => setModal('settings')}>
                  <Icon name="settings" size={16} className="text-gold" />
                  <span className="text-left leading-tight">
                    <span className="block text-sm font-bold">Pengaturan</span>
                    <span className="block text-[10px] font-medium text-steel">Suara &amp; animasi</span>
                  </span>
                </button>
              </div>

              <button type="button" className="btn-soft w-full !justify-start !px-3.5 !py-3" onClick={() => setModal('credits')}>
                <Icon name="star" size={16} className="text-gold" />
                <span className="flex-1 text-left text-sm font-bold">Kredit</span>
                <Icon name="chevronRight" size={15} className="opacity-60" />
              </button>

              <div
                className="flex w-full items-center gap-3 rounded-xl border border-dashed border-amethyst/50 bg-night/40 px-3.5 py-3 opacity-70"
                aria-disabled="true"
                title="Sandbox tersedia pada tahap pengembangan berikutnya"
              >
                <Icon name="lock" size={16} className="text-steel" />
                <span className="min-w-0 flex-1 text-left leading-tight">
                  <span className="block text-sm font-bold text-steel">Sandbox</span>
                  <span className="block text-[10px] font-medium text-steel/80">Tahap berikutnya — belum tersedia di Tahap 1</span>
                </span>
              </div>
            </div>

            {error && (
              <p role="alert" className="mt-3 flex items-start gap-2 rounded-xl border border-blood/60 bg-blood/20 px-3 py-2 text-xs text-rose">
                <Icon name="alert" size={14} className="mt-0.5 shrink-0" /> {error}
              </p>
            )}

            <p className="mt-4 flex items-start gap-1.5 text-[11px] leading-relaxed text-steel">
              <Icon name="save" size={13} className="mt-0.5 shrink-0" />
              Progres tersimpan otomatis di browser ini (LocalStorage) setiap giliran. Tutup browser lalu tekan
              “Lanjutkan” untuk meneruskan.
            </p>
          </div>
        </section>

        <footer className="border-t border-amethyst/30 pt-4 text-center text-[11px] leading-relaxed text-steel/80">
          Black Clover: Kitab Takdirku — game web fan-made non-komersial buatan penggemar. Seluruh teks, lambang, potret,
          ikon, dan efek dibuat orisinal; tidak memakai aset resmi dan tidak berafiliasi dengan pemegang hak cipta.
        </footer>
      </main>

      {modal === 'load' && <SaveModal mode="load" onClose={() => setModal(null)} />}
      {modal === 'settings' && <SettingsModal onClose={() => setModal(null)} />}
      {modal === 'hint' && <HintModal title={HOME_HINT.title} text={HOME_HINT.text} onClose={() => setModal(null)} />}
      {modal === 'credits' && (
        <Modal title="Kredit" subtitle="Tentang game fan-made ini" icon="star" onClose={() => setModal(null)} size="md">
          <div className="space-y-3 text-sm leading-relaxed text-silver">
            <p>
              <strong className="text-gold">Black Clover: Kitab Takdirku</strong> adalah prototipe Tahap 1 game web
              fan-made non-komersial. Dibuat sebagai proyek penggemar, tanpa iklan, tanpa pembayaran, dan tanpa mata uang
              nyata (semua ekonomi memakai Yul dalam game).
            </p>
            <p>
              Inspirasi dunia berasal dari serial <em>Black Clover</em>. Tidak ada gambar, logo, musik, dialog, atau aset
              resmi yang dipakai. Tokoh kanon hanya disebut namanya; dialog ditulis ulang; lambang, potret, ikon, latar,
              dan efek suara dibuat orisinal di dalam kode.
            </p>
            <ul className="list-inside list-disc space-y-1 text-steel">
              <li>Font judul: UnifrakturCook · font isi: Inter (Google Fonts, lisensi terbuka).</li>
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
