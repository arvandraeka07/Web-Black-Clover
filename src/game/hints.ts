import { CHAPTER1, CHAPTER2, CHAPTER3, CHAPTER4, CHAPTER5, CHAPTER6, CHAPTER7, CHAPTER8, CHAPTER9, CHAPTER10, CHAPTER11, EXAM_DATA, getAttribute, getChildhoodEvent, getSquad } from '../data';
import type { ChapterDef } from '../types/game';

function chapterById(id: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11): ChapterDef {
  if (id === 11) return CHAPTER11;
  if (id === 10) return CHAPTER10;
  if (id === 9) return CHAPTER9;
  if (id === 8) return CHAPTER8;
  if (id === 7) return CHAPTER7;
  if (id === 6) return CHAPTER6;
  if (id === 5) return CHAPTER5;
  if (id === 4) return CHAPTER4;
  if (id === 3) return CHAPTER3;
  if (id === 2) return CHAPTER2;
  return CHAPTER1;
}
import type { GameState } from '../types/game';
import { CHILDHOOD_END_AGE } from './reducer';

export interface HintInfo {
  title: string;
  text: string;
}

/** Petunjuk kontekstual "Langkah Berikutnya" sesuai posisi pemain saat ini. */
export function getHint(state: GameState): HintInfo {
  switch (state.phase) {
    case 'create':
      return {
        title: 'Buat Karakter',
        text: 'Isi nama, pilih jenis kelamin, penampilan sederhana, sifat, asal keluarga, dan atribut grimoire pilihanmu (95 atribut dengan tingkat kelangkaan masing-masing). Setelah itu tekan "Mulai Petualangan".',
      };
    case 'childhood': {
      const c = state.childhood;
      if (c.step === 'event') {
        return {
          title: `Usia ${c.age} — Peristiwa`,
          text: 'Baca peristiwa masa kecil, lalu pilih salah satu opsi yang tersedia. Pilihanmu memengaruhi statistik, hubungan, dan catatan di Jurnal Takdir.',
        };
      }
      if (c.step === 'consequence') {
        return {
          title: 'Lihat Konsekuensi',
          text: 'Perhatikan hasil pilihanmu, lalu tekan "Lanjut ke Latihan" untuk memilih latihan tahunan.',
        };
      }
      if (c.step === 'training') {
        return {
          title: 'Latihan Tahunan (1/2)',
          text: `Pilih 2 latihan berbeda tahun ini. Sisa pilihan: ${2 - c.trainingPicks.length}. Latihan memberi statistik dan EXP.`,
        };
      }
      return {
        title: c.age < CHILDHOOD_END_AGE ? 'Akhiri Tahun' : 'Menginjak Usia 15',
        text:
          c.age < CHILDHOOD_END_AGE
            ? 'Periksa ringkasan tahun ini, lalu tekan "Tahun Berikutnya" untuk lanjut ke usia berikutnya.'
            : 'Periksa ringkasan tahun terakhirmu, lalu tekan "Menuju Usia 15" untuk memasuki Chapter 1.',
      };
    }
    case 'grimoire':
      return state.flags.grimoireOpened
        ? {
            title: 'Grimoire Terbuka',
            text: 'Grimoire sudah terbuka. Tekan "Lanjutkan Cerita" untuk berangkat ke ujian masuk.',
          }
        : {
            title: 'Upacara Grimoire',
            text: 'Tekan "Buka Grimoire" untuk melihat kitab sihirmu. Jumlah daun (3 atau 4) sudah ditentukan saat takdir dimulai.',
          };
    case 'story': {
      const chapter = chapterById(state.story.chapter);
      const scene = chapter.scenes[state.story.sceneIndex];
      if (!scene) return { title: 'Cerita', text: 'Lanjutkan petualanganmu.' };
      if (state.story.revealed < scene.blocks.length) {
        return {
          title: `Chapter ${chapter.id} — ${scene.title}`,
          text: 'Tekan "Lanjut" untuk membaca narasi dan dialog berikutnya.',
        };
      }
      if (state.story.chosenIndex === null && scene.choices.length > 0) {
        return {
          title: 'Buat Pilihan',
          text: 'Pilih salah satu opsi. Setiap pilihan punya konsekuensi statistik atau catatan cerita.',
        };
      }
      let text: string;
      if (scene.onComplete === 'grimoire') text = 'Tekan "Lanjut" untuk menuju upacara grimoire.';
      else if (scene.onComplete === 'exam') text = 'Tekan "Lanjut" untuk memulai ujian masuk.';
      else if (scene.onComplete === 'battle') text = 'Tekan "Lanjut" untuk memulai duel ujian melawan Kael.';
      else if (scene.onComplete === 'squad') text = 'Tekan "Lanjut" untuk melihat tawaran pasukan.';
      else if (scene.onComplete === 'dashboard') {
        text =
          chapter.id === 11
            ? 'Tekan "Kembali ke Dasbor" untuk menyelesaikan Chapter 11 — Takdir Terakhir dan menerima hadiah.'
            : chapter.id === 10
            ? 'Tekan "Kembali ke Dasbor" untuk menyelesaikan Chapter 10 — Spade Kingdom dan menerima hadiah.'
            : chapter.id === 9
            ? 'Tekan "Kembali ke Dasbor" untuk menyelesaikan Chapter 9 — Heart Kingdom dan menerima hadiah.'
            : chapter.id === 8
            ? 'Tekan "Kembali ke Dasbor" untuk menyelesaikan Chapter 8 — Reinkarnasi Elf dan menerima hadiah.'
            : chapter.id === 7
            ? 'Tekan "Kembali ke Dasbor" untuk menyelesaikan Chapter 7 — Royal Knights dan menerima hadiah.'
            : chapter.id === 6
            ? 'Tekan "Kembali ke Dasbor" untuk menyelesaikan ekspedisi Hutan Penyihir dan menerima hadiah.'
            : chapter.id === 5
              ? 'Tekan "Kembali ke Dasbor" untuk menyelesaikan Kuil Bawah Laut dan menerima hadiah.'
              : chapter.id === 4
                ? 'Tekan "Kembali ke Dasbor" untuk menyelesaikan Serangan Ibu Kota dan menerima hadiah.'
                : chapter.id === 3
                  ? 'Tekan "Kembali ke Dasbor" untuk menyelesaikan eksplorasi Dungeon dan menerima hadiah.'
                  : 'Tekan "Kembali ke Dasbor" untuk menyelesaikan Misi Pertama dan menerima hadiah.';
      } else text = 'Tekan "Lanjut" untuk melanjutkan ke adegan berikutnya.';
      return { title: 'Lanjutkan Cerita', text };
    }
    case 'exam': {
      const exam = state.exam;
      if (!exam) return { title: 'Ujian Masuk', text: 'Selesaikan ujian masuk.' };
      if (exam.pending) {
        return {
          title: 'Hasil Ujian',
          text: 'Lihat nilaimu, lalu tekan "Lanjut" untuk mengerjakan ujian praktik berikutnya.',
        };
      }
      const test = EXAM_DATA.tests[exam.step];
      return {
        title: `Ujian Praktik ${exam.step + 1}/4 — ${test?.name ?? ''}`,
        text: 'Pilih satu pendekatan. Nilai tiap ujian praktik maksimal 15 poin dan dipengaruhi statistik terkait.',
      };
    }
    case 'battle': {
      const b = state.battle;
      if (!b || b.status !== 'ongoing') {
        return {
          title: 'Duel Selesai',
          text: 'Tekan "Lihat Hasil Ujian" untuk melanjutkan ke pengumuman tawaran pasukan.',
        };
      }
      if (b.queue[0] === 'enemy') {
        return {
          title: 'Giliran Musuh',
          text: 'Musuh sedang bertindak. Selesaikan giliran musuh untuk melanjutkan.',
        };
      }
      return {
        title: 'Giliranmu',
        text: 'Pilih aksi: Serangan Dasar (tanpa mana), Jurus (butuh mana), Bertahan (setengah damage), Ultimate (sekali per duel, level 3), atau Kabur. Perhatikan keunggulan elemen dan sisa mana.',
      };
    }
    case 'squad': {
      if (!state.character.squad) {
        return {
          title: 'Tawaran Pasukan',
          text: 'Baca pengumuman, lalu pilih salah satu pasukan yang menawarkan diri. Black Bulls selalu menjadi pilihan terakhir.',
        };
      }
      const squad = getSquad(state.character.squad);
      return {
        title: 'Bergabung dengan Pasukan',
        text: `Kamu resmi menjadi anggota ${squad?.name ?? 'pasukan'}. Tekan "Lanjut ke Dasbor" untuk melihat ringkasan karakter.`,
      };
    }
    case 'dashboard': {
      const chapter11Done = Boolean(state.flags.chapter11Done);
      const chapter10Done = Boolean(state.flags.chapter10Done);
      const chapter9Done = Boolean(state.flags.chapter9Done);
      const chapter8Done = Boolean(state.flags.chapter8Done);
      const chapter7Done = Boolean(state.flags.chapter7Done);
      const chapter6Done = Boolean(state.flags.chapter6Done);
      const chapter5Done = Boolean(state.flags.chapter5Done);
      const chapter4Done = Boolean(state.flags.chapter4Done);
      const chapter3Done = Boolean(state.flags.chapter3Done);
      const chapter2Done = Boolean(state.flags.chapter2Done);
      const nextChapterText = chapter11Done
        ? 'Semua chapter cerita sudah selesai. Kamu juga bisa membagikan poin atribut, merencanakan tahun di Actions, menjalankan misi, atau menekan "Akhiri Tahun". Bila ingin menutup kehidupan, tekan "Pensiunkan Karakter" — warisannya dibawa ke kehidupan berikutnya.'
        : chapter10Done
        ? 'Chapter 11 — Takdir Terakhir tersedia di kartu "Takdir Terakhir" pada dasbor. Kamu juga bisa membagikan poin atribut, merencanakan tahun di Actions, menjalankan misi, atau menekan "Akhiri Tahun". Bila ingin menutup kehidupan, tekan "Pensiunkan Karakter" — warisannya dibawa ke kehidupan berikutnya.'
        : chapter9Done
        ? 'Chapter 10 — Spade Kingdom tersedia di kartu "Spade Kingdom" pada dasbor. Kamu juga bisa membagikan poin atribut, merencanakan tahun di Actions, menjalankan misi, atau menekan "Akhiri Tahun". Bila ingin menutup kehidupan, tekan "Pensiunkan Karakter" — warisannya dibawa ke kehidupan berikutnya.'
        : chapter8Done
          ? 'Chapter 9 — Heart Kingdom tersedia di kartu "Heart Kingdom" pada dasbor. Kamu juga bisa membagikan poin atribut, merencanakan tahun di Actions, menjalankan misi, atau menekan "Akhiri Tahun". Bila ingin menutup kehidupan, tekan "Pensiunkan Karakter" — warisannya dibawa ke kehidupan berikutnya.'
          : chapter7Done
          ? 'Chapter 8 — Reinkarnasi Elf tersedia di kartu "Reinkarnasi Elf" pada dasbor. Kamu juga bisa membagikan poin atribut, merencanakan tahun di Actions, menjalankan misi, atau menekan "Akhiri Tahun". Bila ingin menutup kehidupan, tekan "Pensiunkan Karakter" — warisannya dibawa ke kehidupan berikutnya.'
          : chapter6Done
          ? 'Chapter 7 — Royal Knights tersedia di kartu "Royal Knights" pada dasbor. Kamu juga bisa membagikan poin atribut, merencanakan tahun di Actions, menjalankan misi, atau menekan "Akhiri Tahun". Bila ingin menutup kehidupan, tekan "Pensiunkan Karakter" — warisannya dibawa ke kehidupan berikutnya.'
          : chapter5Done
          ? 'Chapter 6 — Hutan Penyihir tersedia di kartu "Hutan Penyihir" pada dasbor. Kamu juga bisa membagikan poin atribut, merencanakan tahun di Actions, menjalankan misi, atau menekan "Akhiri Tahun". Bila ingin menutup kehidupan, tekan "Pensiunkan Karakter" — warisannya dibawa ke kehidupan berikutnya.'
          : chapter4Done
          ? 'Chapter 5 — Kuil Bawah Laut tersedia di kartu "Kuil Bawah Laut" pada dasbor. Kamu juga bisa membagikan poin atribut, merencanakan tahun di Actions, menjalankan misi, atau menekan "Akhiri Tahun". Bila ingin menutup kehidupan, tekan "Pensiunkan Karakter" — warisannya dibawa ke kehidupan berikutnya.'
          : chapter3Done
            ? 'Chapter 4 — Serangan Ibu Kota tersedia di kartu "Serangan Ibu Kota" pada dasbor. Kamu juga bisa membagikan poin atribut, merencanakan tahun di Actions, menjalankan misi, atau menekan "Akhiri Tahun". Bila ingin menutup kehidupan, tekan "Pensiunkan Karakter" — warisannya dibawa ke kehidupan berikutnya.'
            : chapter2Done
              ? 'Chapter 3 — Dungeon tersedia di kartu "Dungeon" pada dasbor. Kamu juga bisa membagikan poin atribut, merencanakan tahun di Actions, menjalankan misi, atau menekan "Akhiri Tahun". Bila ingin menutup kehidupan, tekan "Pensiunkan Karakter" — warisannya dibawa ke kehidupan berikutnya.'
              : 'Chapter 2 — Misi Pertama tersedia di kartu "Misi Pertama" pada dasbor. Kamu juga bisa membagikan poin atribut, merencanakan tahun di Actions, menjalankan misi, atau menekan "Akhiri Tahun". Bila ingin menutup kehidupan, tekan "Pensiunkan Karakter" — warisannya dibawa ke kehidupan berikutnya.';
      return {
        title: 'Dasbor Karakter',
        text: `Kamu bisa membaca Jurnal Takdir dan menyimpan ke 3 slot manual atau mengekspor simpanan. ${nextChapterText}`,
      };
    }
    case 'epilogue':
      return {
        title: 'Epilog Kehidupan',
        text: 'Kehidupan ini sudah berakhir. Periksa ringkasan warisan, lalu tekan "Mulai Kehidupan Berikutnya" untuk memilih klan, ras, dan trait lewat Rebirth.',
      };
    case 'rebirth':
      return {
        title: 'Rebirth Keluarga',
        text: 'Pilih klan dan ras untuk generasi berikutnya, lalu undi trait permanen. Bonus klan/ras/trait menumpuk di atas bonus warisan yang sudah ada, tanpa batas jumlah rebirth.',
      };
    default:
      return { title: 'Petunjuk', text: 'Lanjutkan petualanganmu.' };
  }
}

/** Petunjuk singkat untuk halaman judul (sebelum game dimulai). */
export const HOME_HINT = {
  title: 'Selamat Datang',
  text: 'Tekan "Game Baru" untuk membuat karakter. Bila sudah pernah bermain, tekan "Lanjutkan" untuk meneruskan dari simpanan otomatis, atau "Muat Game" untuk membuka salah satu dari 3 slot manual.',
};

/** Label fase untuk ditampilkan di slot simpan. */
export function phaseLabel(state: GameState): string {
  switch (state.phase) {
    case 'create':
      return 'Membuat karakter';
    case 'childhood':
      return `Masa kecil (usia ${state.character.age})`;
    case 'grimoire':
      return 'Upacara Grimoire';
    case 'story': {
      const chapter = chapterById(state.story.chapter);
      return `Chapter ${chapter.id} — ${chapter.scenes[state.story.sceneIndex]?.title ?? 'Cerita'}`;
    }
    case 'exam':
      return 'Ujian Masuk';
    case 'battle':
      return 'Duel Ujian';
    case 'squad':
      return 'Tawaran Pasukan';
    case 'dashboard':
      return 'Dasbor Karakter';
    case 'epilogue':
      return 'Epilog Kehidupan';
    case 'rebirth':
      return `Rebirth ke-${(state.legacy.rebirths ?? 0) + 1}`;
  }
}

export { getAttribute, getChildhoodEvent };
