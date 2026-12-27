import { CHAPTER1, EXAM_DATA, getAttribute, getChildhoodEvent, getSquad } from '../data';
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
      const scene = CHAPTER1.scenes[state.story.sceneIndex];
      if (!scene) return { title: 'Cerita', text: 'Lanjutkan petualanganmu.' };
      if (state.story.revealed < scene.blocks.length) {
        return {
          title: `Chapter 1 — ${scene.title}`,
          text: 'Tekan "Lanjut" untuk membaca narasi dan dialog berikutnya.',
        };
      }
      if (state.story.chosenIndex === null && scene.choices.length > 0) {
        return {
          title: 'Buat Pilihan',
          text: 'Pilih salah satu opsi. Setiap pilihan punya konsekuensi statistik, hubungan, atau flag cerita.',
        };
      }
      return {
        title: 'Lanjutkan Cerita',
        text:
          scene.onComplete === 'grimoire'
            ? 'Tekan "Lanjut" untuk menuju upacara grimoire.'
            : scene.onComplete === 'exam'
              ? 'Tekan "Lanjut" untuk memulai ujian masuk.'
              : scene.onComplete === 'battle'
                ? 'Tekan "Lanjut" untuk memulai duel ujian melawan Kael.'
                : 'Tekan "Lanjut" untuk melihat tawaran pasukan.',
      };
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
    case 'dashboard':
      return {
        title: 'Dasbor Karakter',
        text: 'Kamu bisa membagikan poin atribut, membaca Jurnal Takdir, menyimpan ke 3 slot manual, atau mengekspor simpanan. Buka Actions untuk merencanakan tahun ini, jalankan misi pasukan, atau tekan "Akhiri Tahun". Bila ingin menutup kehidupan, tekan "Pensiunkan Karakter" di dasbor — warisannya dibawa ke kehidupan berikutnya.',
      };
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
    case 'story':
      return `Chapter 1 — ${CHAPTER1.scenes[state.story.sceneIndex]?.title ?? 'Cerita'}`;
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
