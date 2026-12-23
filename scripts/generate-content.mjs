// Generator konten Tahap 1 yang mengikuti daftar referensi visual (Peluang — Atribut Grimoire,
// Peluang — Alam, Peluang — Keluarga). Jalankan: node scripts/generate-content.mjs
//
// Berkas yang dihasilkan:
//   src/data/attributes.json  95 atribut grimoire (35 referensi + 60 kanon; 6 jurus + ultimate), kelangkaan, bobot, pengali kekuatan
//   src/data/elements.json    bagan keunggulan elemen (x1,3) / kelemahan (x0,7)
//   src/data/natures.json     27 sifat (Nature) beserta kelangkaan, bobot, efek, pasukan cadangan
//   src/data/lineages.json    34 garis keturunan (5 garis lama + 29 keluarga dari referensi)
//
// Teks, nama jurus, deskripsi, dan efek gameplay ditulis orisinal untuk proyek ini.

import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const dataDir = resolve(here, '../src/data');
const readJson = (f) => JSON.parse(readFileSync(resolve(dataDir, f), 'utf8'));
const writeJson = (f, obj) => writeFileSync(resolve(dataDir, f), `${JSON.stringify(obj, null, 2)}\n`, 'utf8');

// ---------------------------------------------------------------------------
// 1. ATRIBUT GRIMOIRE
// ---------------------------------------------------------------------------

const RARITY_MULT = {
  umum: 1,
  'tidak-biasa': 1.03,
  langka: 1.06,
  epik: 1.1,
  legendaris: 1.15,
  mitos: 1.2,
};

const BASE_POWERS = [1, 1.2, 1.4, 1.6, 1.85, 2.1];
const ULT_POWER = 2.55;
const BASE_MANA = [3, 5, 7, 9, 11, 13];
const ULT_MANA = 16;
const UNLOCK = [1, 1, 2, 3, 4, 5];
const SKILL_DESC = [
  'Serangan pembuka sihir {n} yang cepat dan hemat mana.',
  'Hantaman sihir {n} yang lebih terarah dan bertenaga.',
  'Terjangan sihir {n} yang meluas hingga sulit dihindari.',
  'Ledakan sihir {n} berdaya tinggi untuk menekan lawan.',
  'Gelombang sihir {n} besar yang menyapu arena.',
  'Puncak sihir {n} sebelum melepaskan ultimate.',
];

// [id, nama, rarity, persen referensi, warna, nama grimoire, gaya, [6 nama jurus], [nama ultimate, deskripsi ultimate]]
// Tiga atribut lama (fire, water, wind) mempertahankan jurus & ultimate yang sudah ada.
const ELEMENTS = [
  // ---------------- UMUM ----------------
  ['fire', 'Api', 'umum', 7.2, '#ff5a36', 'Kitab Bara Merah', 'Penyerang ledakan: damage besar, mana lebih cepat habis.', [], []],
  ['wind', 'Angin', 'umum', 7.2, '#5fe0a0', 'Kitab Angin Zamrud', 'Cepat dan tajam: menyerang lebih dulu, damage konsisten.', [], []],
  ['earth', 'Tanah', 'umum', 7.2, '#c08a4a', 'Kitab Karang Bumi', 'Pondasi kokoh: hantaman tanah yang berat dan sulit ditembus.',
    ['Kerikil Tanah', 'Genggam Lumpur', 'Tombak Karang', 'Dinding Bumi', 'Longsor', 'Gunung Berdiri'],
    ['Gempita Benua', 'Lempeng bumi terangkat lalu meremukkan arena.']],
  ['water', 'Air', 'umum', 7.2, '#4aa8ff', 'Kitab Samudra Biru', 'Seimbang dan mengalir: damage stabil, hemat mana.', [], []],
  ['plant', 'Tanaman', 'umum', 6.5, '#6fd34f', 'Kitab Sulur Hijau', 'Tumbuh cepat dan menjerat: mengendalikan medan dengan akar dan sulur.',
    ['Sulur Muda', 'Cambuk Akar', 'Duri Merambat', 'Pohon Berduri', 'Hutan Menjerat', 'Akar Purba'],
    ['Rimba Menelan', 'Rimba raksasa tumbuh seketika dan menelan segalanya.']],
  ['ice', 'Es', 'umum', 5.8, '#8fd8ff', 'Kitab Kristal Salju', 'Dingin dan presisi: membekukan gerakan lalu menghancurkannya.',
    ['Serpihan Es', 'Jarum Salju', 'Dinding Es', 'Tombak Kristal', 'Badai Salju', 'Danau Beku'],
    ['Zaman Es Kecil', 'Embun beku menyebar dan membekukan seluruh arena.']],
  ['sand', 'Pasir', 'umum', 5.1, '#e8c36a', 'Kitab Gurun Emas', 'Mengalir seperti gurun: mengikis perlahan dan menutup pandangan.',
    ['Butir Pasir', 'Cambuk Pasir', 'Pusaran Gurun', 'Ombak Pasir', 'Badai Debu', 'Kubah Pasir'],
    ['Gurun Menghakimi', 'Gelombang gurun raksasa menenggelamkan lawan.']],
  ['ash', 'Abu', 'umum', 4.3, '#9aa0ad', 'Kitab Debu Kelabu', 'Sisa pembakaran yang menyengat: asap panas dan debu yang membakar.',
    ['Serpihan Abu', 'Asap Panas', 'Selimut Abu', 'Pilar Debu', 'Hujan Abu', 'Badai Kelabu'],
    ['Kiamat Abu', 'Langit kelabu runtuh menjadi hujan abu panas.']],
  ['cotton', 'Kapas', 'umum', 4.3, '#ffd9e6', 'Kitab Awan Kapas', 'Ringan dan kenyal: menyerap hantaman lalu membalas dengan kepulan.',
    ['Bulu Kapas', 'Bantal Kapas', 'Jaring Kapas', 'Awan Kapas', 'Badai Kapas', 'Benteng Kapas'],
    ['Awan Pengap', 'Awan kapas raksasa menekan dan mencekik lawan.']],
  ['bronze', 'Perunggu', 'umum', 4.3, '#d08a3d', 'Kitab Logam Perunggu', 'Logam keras berkilau: menabrak dengan massa dan pertahanan.',
    ['Serpihan Logam', 'Kulit Perunggu', 'Tumbukan Logam', 'Roda Gigi Perunggu', 'Patung Perunggu', 'Hujan Logam'],
    ['Golem Perunggu Raksasa', 'Golem perunggu setinggi menara menghantam dengan segalanya.']],
  // ---------------- TIDAK BIASA ----------------
  ['lightning', 'Petir', 'tidak-biasa', 3.6, '#ffe14a', 'Kitab Halilintar Biru', 'Kilat sekejap: cepat, tajam, dan melumpuhkan.',
    ['Percikan Kilat', 'Sambaran Kilat', 'Cambuk Petir', 'Tombak Halilintar', 'Badai Petir', 'Petir Seribu'],
    ['Langit Terbelah', 'Satu sambaran raksasa membelah langit dan arena.']],
  ['steel', 'Baja', 'tidak-biasa', 3.6, '#b8c4d4', 'Kitab Bilah Baja', 'Disiplin logam: bilah presisi dengan tebasan berlapis.',
    ['Serpihan Baja', 'Bilah Baja', 'Kawat Baja', 'Jeruji Baja', 'Pusaran Bilah', 'Hujan Pedang'],
    ['Roda Pedang Baja', 'Roda raksasa berisi bilah baja berputar tanpa henti.']],
  ['spatial', 'Spasial', 'tidak-biasa', 3.3, '#b18cff', 'Kitab Ruang Kosong', 'Melipat jarak: menyerang dari arah yang tak terduga.',
    ['Retakan Ruang', 'Pintu Sekilas', 'Loncatan Ruang', 'Ruang Terlipat', 'Labirin Ruang', 'Selipan Dimensi'],
    ['Pintu Tanpa Batas', 'Celah dimensi terbuka dan menelan lawan dari segala arah.']],
  ['mirror', 'Cermin', 'tidak-biasa', 3.3, '#bfe6ff', 'Kitab Kaca Embun', 'Memantulkan serangan dan membingungkan lawan dengan bayangan.',
    ['Pecahan Cermin', 'Pantulan', 'Dinding Cermin', 'Labirin Kaca', 'Pantulan Kembar', 'Retak Seribu Kaca'],
    ['Istana Cermin', 'Istana kaca menjebak lawan di antara seribu pantulan.']],
  ['poison', 'Racun', 'tidak-biasa', 3.3, '#a35fd6', 'Kitab Racun Lembayung', 'Merambat pelan tetapi mematikan: racun yang menggerogoti.',
    ['Tetes Racun', 'Kabut Racun', 'Taring Racun', 'Rawa Beracun', 'Hujan Asam', 'Awan Wabah'],
    ['Ratu Racun', 'Racun pekat membentuk raksasa yang sekali sentuh sudah cukup.']],
  ['healing', 'Penyembuhan', 'tidak-biasa', 2.9, '#7fe6b0', 'Kitab Daun Obat', 'Cahaya lembut yang merawat sekaligus menghanguskan yang jahat.',
    ['Cahaya Hangat', 'Salep Hijau', 'Doa Pemulih', 'Hujan Berkat', 'Perisai Nyawa', 'Kebangkitan Fajar'],
    ['Mata Air Kehidupan', 'Mata air cahaya memulihkan sekutu dan menghanguskan lawan.']],
  ['illusion', 'Ilusi', 'tidak-biasa', 2.9, '#ff8fd0', 'Kitab Kabut Tipuan', 'Tipuan indra: lawan melihat apa yang kamu inginkan.',
    ['Bayangan Palsu', 'Kabut Khayal', 'Wajah Lain', 'Labirin Maya', 'Seribu Wajah', 'Panggung Tipuan'],
    ['Pertunjukan Terakhir', 'Seluruh arena berubah menjadi panggung tipuan yang memusingkan.']],
  ['thread', 'Benang', 'tidak-biasa', 2.5, '#d9c8ff', 'Kitab Benang Perak', 'Benang tak terlihat: mengikat, menjerat, dan mengendalikan.',
    ['Untaian Benang', 'Jerat Benang', 'Boneka Benang', 'Jaring Perak', 'Laba-laba Perak', 'Penjara Benang'],
    ['Wayang Tanpa Nama', 'Boneka benang raksasa bergerak sesuai kehendakmu.']],
  ['reconstruction', 'Rekonstruksi', 'tidak-biasa', 2.2, '#f0b070', 'Kitab Susunan Ulang', 'Menyusun ulang materi: setiap pecahan menjadi senjata.',
    ['Kepingan', 'Sambung Cepat', 'Pecah Susun', 'Bentuk Ulang', 'Menara Kepingan', 'Kubah Susunan'],
    ['Dunia yang Disusun Ulang', 'Seluruh arena dibongkar lalu disusun ulang menimpa lawan.']],
  // ---------------- LANGKA ----------------
  ['rose', 'Mawar', 'langka', 1.6, '#ff5f8f', 'Kitab Mawar Berduri', 'Cantik berdurinya: kelopak dan duri menari bersama.',
    ['Kelopak Mawar', 'Duri Mawar', 'Cambuk Berduri', 'Taman Berduri', 'Hujan Kelopak', 'Semak Berduri'],
    ['Ratu Mawar Berduri', 'Taman mawar raksasa mekar dan mencambuk tanpa ampun.']],
  ['paint', 'Cat', 'langka', 1.4, '#ff9a4a', 'Kitab Palet Warna', 'Warna yang menjadi nyata: kuas melukis serangan.',
    ['Coretan Warna', 'Kuas Warna', 'Gelombang Warna', 'Lukisan Hidup', 'Kanvas Pelangi', 'Badai Warna'],
    ['Lukisan Akhir Zaman', 'Lukisan raksasa di langit jatuh menjelma badai warna.']],
  ['dream', 'Mimpi', 'langka', 1.3, '#a0a8ff', 'Kitab Mimpi Biru', 'Kantuk yang manis dan mimpi yang tak bisa dilawan.',
    ['Pasir Kantuk', 'Bantal Mimpi', 'Kabut Tidur', 'Mimpi Buruk', 'Alam Mimpi', 'Tidur Panjang'],
    ['Mimpi Abadi', 'Lawan terjebak dalam mimpi abadi yang menguras tenaganya.']],
  ['shadow', 'Bayangan', 'langka', 1.3, '#8a7fc8', 'Kitab Bayangan Senja', 'Bersembunyi di senja: bayangan menyerang dari segala arah.',
    ['Sentuhan Bayangan', 'Cakar Bayangan', 'Lengan Bayangan', 'Kolam Bayangan', 'Hutan Bayangan', 'Gerhana Bayangan'],
    ['Malam yang Menelan', 'Malam pekat menelan cahaya dan menghantam dari kegelapan.']],
  ['blood', 'Darah', 'langka', 1.2, '#c81e3a', 'Kitab Merah Tua', 'Cairan merah yang menuntut: menekan lawan dengan arus darah.',
    ['Tetes Darah', 'Cambuk Darah', 'Tombak Merah', 'Kungkungan Darah', 'Hujan Merah', 'Samudra Darah'],
    ['Perjamuan Merah', 'Samudra merah membuncah dan menghantam dalam satu gelombang.']],
  ['sealing', 'Penyegelan', 'langka', 1.2, '#e0b84a', 'Kitab Rantai Segel', 'Rantai dan kunci: mengunci gerakan, mana, dan kekuatan.',
    ['Rantai Segel', 'Kunci Segel', 'Peti Segel', 'Kunci Ganda', 'Penjara Segel', 'Segel Seribu Rantai'],
    ['Segel Terakhir', 'Rantai segel raksasa mengunci lawan di dalam peti cahaya.']],
  ['scale', 'Skala', 'langka', 1.0, '#c9d4e0', 'Kitab Timbangan', 'Timbangan yang menimbang dosa: setiap pukulan setara keadilan.',
    ['Sisik Timbangan', 'Keping Skala', 'Dinding Skala', 'Timbangan Berat', 'Hukum Skala', 'Kubah Skala'],
    ['Pengadilan Timbangan', 'Timbangan raksasa menjatuhkan vonis berupa hantaman.']],
  ['clairvoyance', 'Penglihatan Jauh', 'langka', 1.0, '#6fe0e0', 'Kitab Lensa Jernih', 'Mata yang melihat celah: bidikan tepat ke titik terlemah.',
    ['Pandangan Tajam', 'Titik Lemah', 'Tembakan Terarah', 'Mata Elang', 'Kilat Tepat', 'Bidik Sempurna'],
    ['Mata Seribu', 'Seribu garis bidik mengunci satu titik yang mustahil dihindari.']],
  // ---------------- EPIK ----------------
  ['world-tree', 'Pohon Dunia', 'epik', 0.58, '#68d68a', 'Kitab Akar Dunia', 'Akar kehidupan yang purba: tumbuh, melindungi, dan menghakimi.',
    ['Tunas Dunia', 'Akar Dunia', 'Dahan Raksasa', 'Kanopi Hijau', 'Akar Langit', 'Mahkota Dunia'],
    ['Pohon Kehidupan', 'Pohon raksasa menjulang sampai langit lalu meremukkan arena.']],
  ['dark', 'Kegelapan', 'epik', 0.58, '#8a4fd0', 'Kitab Malam Kelam', 'Malam tanpa bintang: menelan cahaya dan harapan.',
    ['Embun Gelap', 'Jari Kegelapan', 'Selimut Malam', 'Tombak Kelam', 'Pusaran Kelam', 'Gerhana Kelam'],
    ['Kegelapan Tanpa Dasar', 'Bola kegelapan pekat menelan apa pun yang tersentuh.']],
  ['light', 'Cahaya', 'epik', 0.58, '#ffe9a8', 'Kitab Fajar Suci', 'Fajar yang menyilaukan: kilau suci yang membakar kegelapan.',
    ['Kilau Cahaya', 'Panah Cahaya', 'Pilar Fajar', 'Lingkaran Suci', 'Hujan Cahaya', 'Pengadilan Fajar'],
    ['Matahari Terbit', 'Matahari kecil terbit di arena dan menyinari semua arah.']],
  ['curse', 'Kutukan', 'epik', 0.43, '#8f5a5a', 'Kitab Kutukan Tua', 'Kutukan tua yang membebani: melemahkan dan menyiksa perlahan.',
    ['Bisikan Kutukan', 'Tanda Kutukan', 'Rantai Kutukan', 'Mata Kutukan', 'Lingkaran Kutukan', 'Kutukan Seribu'],
    ['Kutukan Abadi', 'Kutukan tua dijatuhkan sekaligus dalam satu malam.']],
  ['star', 'Bintang', 'epik', 0.43, '#ffe08a', 'Kitab Bintang Jatuh', 'Cahaya dari kejauhan: hujan meteor dan rasi yang menari.',
    ['Debu Bintang', 'Percikan Bintang', 'Tembakan Bintang', 'Hujan Bintang', 'Rasi Bintang', 'Bintang Jatuh'],
    ['Langit Berbintang', 'Langit malam berubah menjadi hujan bintang yang membara.']],
  // ---------------- LEGENDARIS ----------------
  ['time', 'Waktu', 'legendaris', 0.14, '#e8d27a', 'Kitab Jam Pasir', 'Menguasai detik: memperlambat, memundurkan, dan menghentikan.',
    ['Detik Terhenti', 'Jarum Jam', 'Kelambatan', 'Mundur Sekejap', 'Jam Pasir Pecah', 'Waktu Membeku'],
    ['Kembali ke Nol', 'Waktu di arena berputar mundur ke titik nol.']],
  ['gravity', 'Gravitasi', 'legendaris', 0.12, '#7a86a8', 'Kitab Beban Bumi', 'Beban yang tak terlihat: menarik, menekan, dan meremukkan.',
    ['Tarikan Ringan', 'Beban Berat', 'Medan Gravitasi', 'Tekanan Bumi', 'Lubang Gravitasi', 'Kehancuran Beban'],
    ['Singularitas', 'Titik gravitasi pekat menarik segalanya ke satu titik.']],
  ['body', 'Tubuh', 'legendaris', 0.11, '#f08a6a', 'Kitab Jantung Baja', 'Raga sebagai senjata: otot, tulang, dan jantung yang diperkuat mana.',
    ['Tinju Diperkuat', 'Kulit Keras', 'Otot Baja', 'Jantung Perkasa', 'Raga Raksasa', 'Benteng Tubuh'],
    ['Raga Titan', 'Raga membesar setinggi raksasa dan menghantam dengan seluruh tenaga.']],
];

/** Bagan keunggulan dasar (35 atribut referensi): kunci mengalahkan nilai (x1,3); kebalikannya lemah (x0,7). */
const BASE_BEATS = {
  fire: ['wind', 'ice', 'plant', 'cotton', 'thread'],
  water: ['fire', 'sand', 'ash', 'paint', 'blood'],
  wind: ['water', 'sand', 'ash', 'poison', 'illusion'],
  earth: ['lightning', 'steel', 'poison', 'mirror'],
  plant: ['earth', 'water', 'scale', 'sealing'],
  ice: ['water', 'plant', 'cotton', 'poison'],
  sand: ['earth', 'plant', 'ash', 'reconstruction'],
  ash: ['plant', 'ice', 'cotton', 'thread'],
  cotton: ['poison', 'illusion'],
  bronze: ['ice', 'poison', 'dream', 'healing'],
  lightning: ['water', 'wind', 'bronze', 'mirror'],
  steel: ['ice', 'plant', 'poison', 'thread'],
  spatial: ['steel', 'bronze', 'mirror', 'sealing'],
  mirror: ['light', 'illusion', 'dream', 'clairvoyance'],
  poison: ['plant', 'healing', 'thread', 'sealing'],
  healing: ['curse', 'shadow', 'dream', 'sealing'],
  illusion: ['steel', 'bronze', 'body', 'scale'],
  thread: ['plant', 'mirror', 'cotton', 'dream'],
  reconstruction: ['steel', 'bronze', 'earth', 'scale'],
  rose: ['earth', 'blood', 'poison', 'dream'],
  paint: ['ice', 'plant', 'illusion', 'scale'],
  dream: ['shadow', 'curse', 'steel', 'body'],
  shadow: ['body', 'blood', 'mirror', 'poison'],
  blood: ['healing', 'body', 'thread', 'paint'],
  sealing: ['thread', 'reconstruction', 'illusion', 'dream'],
  scale: ['poison', 'body', 'bronze', 'thread'],
  clairvoyance: ['illusion', 'dream', 'sealing', 'shadow'],
  'world-tree': ['earth', 'steel', 'dark', 'curse', 'scale'],
  dark: ['light', 'star', 'mirror', 'clairvoyance'],
  light: ['shadow', 'curse', 'sealing', 'poison'],
  curse: ['body', 'rose', 'reconstruction', 'scale'],
  star: ['shadow', 'dream', 'illusion', 'clairvoyance'],
  time: ['plant', 'bronze', 'steel', 'reconstruction'],
  gravity: ['wind', 'lightning', 'sand', 'cotton'],
  body: ['bronze', 'steel', 'poison', 'rose'],
};

// ---------------------------------------------------------------------------
// 1b. TAMBAHAN GRIMOIRE KANON (anime/manga) — daftar atribut dari kategori resmi
//     "Magic Attributes" Black Clover Wiki, dengan nama, jurus, dan efek orisinal.
//     [id, nama, rarity, bobot, tema, warna, nama grimoire, gaya, [6 jurus], [ultimate, deskripsi]]
// ---------------------------------------------------------------------------
const CANON_THEMES = {
  udara: { prey: ['fire', 'sand', 'ash', 'poison'], pred: ['earth', 'ice', 'steel'] },
  cair: { prey: ['earth', 'fire', 'sand', 'poison'], pred: ['plant', 'ice', 'water'] },
  tumbuhan: { prey: ['water', 'earth', 'sand', 'light'], pred: ['fire', 'ice', 'wind'] },
  logam: { prey: ['ice', 'plant', 'poison', 'thread'], pred: ['earth', 'lightning', 'fire'] },
  bunyi: { prey: ['illusion', 'dream', 'wind', 'ash'], pred: ['earth', 'steel'] },
  tubuh: { prey: ['plant', 'thread', 'poison', 'sealing'], pred: ['fire', 'steel', 'lightning'] },
  mata: { prey: ['illusion', 'dream', 'clairvoyance', 'shadow'], pred: ['dark', 'light'] },
  pikiran: { prey: ['illusion', 'dream', 'shadow', 'poison'], pred: ['steel', 'lightning'] },
  suci: { prey: ['dark', 'curse', 'shadow', 'sealing'], pred: ['poison', 'blood'] },
};

const CANON_ADDITIONS = [
  // ---- Umum ----
  ['air', 'Udara', 'umum', 3, 'udara', '#d6ecff', 'Kitab Hembusan Langit', 'Ringan dan lapang: menghantam dengan tekanan udara yang tak terlihat.',
    ['Embun Udara', 'Tekanan Udara', 'Pisau Udara', 'Pusaran Udara', 'Badai Udara', 'Langit Kosong'],
    ['Hembusan Terakhir', 'Tekanan udara raksasa meratakan seluruh arena.']],
  ['bubble', 'Gelembung', 'umum', 3, 'cair', '#8fe0ff', 'Kitab Gelembung Sabun', 'Ringan dan licin: gelembung menyerap hantaman lalu meledak.',
    ['Gelembung Kecil', 'Gelembung Licin', 'Selubung Gelembung', 'Gelembung Pecah', 'Hujan Gelembung', 'Istana Gelembung'],
    ['Ledakan Seribu Gelembung', 'Seribu gelembung meledak beruntun di sekitar lawan.']],
  ['copper', 'Tembaga', 'umum', 3, 'logam', '#d98a5a', 'Kitab Tembaga Merah', 'Lentur dan konduktif: kawat tembaga yang membelit dan menghantam.',
    ['Serpih Tembaga', 'Kawat Tembaga', 'Cambuk Tembaga', 'Gulungan Tembaga', 'Hujan Tembaga', 'Benteng Tembaga'],
    ['Patung Tembaga Raksasa', 'Patung tembaga raksasa tumbuh dan menghantam.']],
  ['food', 'Makanan', 'umum', 3, 'tubuh', '#ffd07a', 'Kitab Hidangan Hangat', 'Aneh tetapi mengenyangkan: hidangan yang menjelma senjata.',
    ['Suapan Panas', 'Sup Mendidih', 'Tumpukan Roti', 'Panggangan Panas', 'Jamuan Besar', 'Dapur Berasap'],
    ['Jamuan Terakhir', 'Jamuan raksasa menimpa lawan dari segala arah.']],
  ['hair', 'Rambut', 'umum', 3, 'tubuh', '#8a5a3b', 'Kitab Helai Sutra', 'Lentur dan kuat: helai rambut yang mengikat dan mencambuk.',
    ['Helai Rambut', 'Cambuk Rambut', 'Jalinan Rambut', 'Jaring Rambut', 'Pusaran Rambut', 'Kepang Raksasa'],
    ['Kepang Seribu Helai', 'Kepang raksasa melilit dan membanting lawan.']],
  ['iron', 'Besi', 'umum', 3, 'logam', '#9aa5b5', 'Kitab Besi Tempa', 'Berat dan keras: besi tempa yang menghantam tanpa ampun.',
    ['Serpihan Besi', 'Batang Besi', 'Palu Besi', 'Jeruji Besi', 'Roda Besi', 'Benteng Besi'],
    ['Palu Besi Raksasa', 'Palu besi sebesar menara dijatuhkan dari langit.']],
  ['mud', 'Lumpur', 'umum', 3, 'cair', '#8a6a45', 'Kitab Lumpur Pekat', 'Lengket dan berat: lumpur yang menahan gerak lawan.',
    ['Cipratan Lumpur', 'Bola Lumpur', 'Kolam Lumpur', 'Rawa Lumpur', 'Longsor Lumpur', 'Kubah Lumpur'],
    ['Lahar Lumpur', 'Gelombang lumpur raksasa menelan arena.']],
  ['rock', 'Batu', 'umum', 3, 'logam', '#a8a29a', 'Kitab Batu Gunung', 'Keras dan sederhana: lemparan batu yang menghancurkan.',
    ['Lontaran Batu', 'Kerikil Tajam', 'Batu Berderap', 'Tumpukan Batu', 'Hujan Batu', 'Golem Batu'],
    ['Golem Batu Gunung', 'Golem batu sebesar bukit bangkit dan menghantam.']],
  ['sandstone', 'Batu Pasir', 'umum', 3, 'logam', '#e0b878', 'Kitab Batu Pasir', 'Berbutir dan abrasif: serpihan batu yang mengikis.',
    ['Butir Batu', 'Serpihan Pasir Batu', 'Tombak Batu Pasir', 'Dinding Batu Pasir', 'Hujan Kerikil', 'Menara Batu Pasir'],
    ['Menara Batu Pasir', 'Menara batu pasir runtuh menimpa lawan.']],
  ['smoke', 'Asap', 'umum', 3, 'udara', '#9aa0ad', 'Kitab Asap Kelabu', 'Menyesakkan: asap tebal yang menutup pandangan dan pernapasan.',
    ['Kepulan Asap', 'Cambuk Asap', 'Tirai Asap', 'Pusaran Asap', 'Kabut Asap', 'Badai Asap'],
    ['Langit Berasap', 'Langit dipenuhi asap pekat yang menghantam dari atas.']],
  ['snow', 'Salju', 'umum', 3, 'udara', '#e6f4ff', 'Kitab Salju Lembut', 'Dingin dan tenang: butiran salju yang menumpuk menjadi beban.',
    ['Butir Salju', 'Bola Salju', 'Tumpukan Salju', 'Badai Salju Kecil', 'Longsor Salju', 'Golem Salju'],
    ['Avalan Salju', 'Salju longsor raksasa menyapu arena.']],
  ['stone', 'Bebatuan', 'umum', 3, 'logam', '#a09a92', 'Kitab Bebatuan Purba', 'Kukuh seperti batu: bongkahan yang menghancurkan.',
    ['Bongkahan Kecil', 'Bongkahan Berat', 'Lembing Bebatuan', 'Tembok Bebatuan', 'Hujan Bebatuan', 'Benteng Bebatuan'],
    ['Benteng Bebatuan', 'Benteng bongkahan raksasa tumbuh lalu ambruk menimpa lawan.']],
  ['vine', 'Sulur', 'umum', 3, 'tumbuhan', '#5fbf6a', 'Kitab Sulur Liar', 'Merambat cepat: sulur yang mengikat dan menyeret.',
    ['Sulur Tipis', 'Cambuk Sulur', 'Jerat Sulur', 'Jaring Sulur', 'Pohon Sulur', 'Penjara Sulur'],
    ['Sulur Raksasa', 'Sulur raksasa menjerat lawan dari segala arah.']],
  ['wing', 'Sayap', 'umum', 3, 'udara', '#e8eef7', 'Kitab Sayap Putih', 'Cepat di udara: bulu sayap yang tajam seperti bilah.',
    ['Bulu Sayap', 'Tebasan Sayap', 'Kepakan Sayap', 'Angin Sayap', 'Pusaran Bulu', 'Sayap Raksasa'],
    ['Kepakan Terakhir', 'Kepakan sayap raksasa membelah arena.']],
  ['key', 'Kunci', 'umum', 3, 'logam', '#e8c36a', 'Kitab Kunci Perak', 'Membuka dan mengunci: kunci yang melumpuhkan gerakan.',
    ['Kunci Kecil', 'Anak Kunci', 'Rantai Kunci', 'Kunci Berat', 'Labirin Kunci', 'Kunci Raksasa'],
    ['Kunci Segala', 'Kunci raksasa mengunci seluruh arena.']],
  ['dice', 'Dadu', 'umum', 3, 'bunyi', '#f2f2f2', 'Kitab Dadu Takdir', 'Keberuntungan yang dilempar: hasil dadu menentukan kekuatan.',
    ['Lempar Dadu', 'Dadu Berputar', 'Dadu Tajam', 'Dadu Beruntun', 'Dadu Ganda', 'Dadu Raksasa'],
    ['Dadu Takdir', 'Dadu raksasa jatuh dengan hasil yang selalu menguntungkanmu.']],
  ['nail', 'Kuku', 'umum', 3, 'tubuh', '#d9c8b8', 'Kitab Kuku Tajam', 'Tajam dan tumbuh cepat: kuku yang memanjang menjadi bilah.',
    ['Kuku Tajam', 'Cakaran Kuku', 'Kuku Panjang', 'Hujan Kuku', 'Kuku Berputar', 'Kuku Raksasa'],
    ['Cakaran Seribu Kuku', 'Seribu cakaran kuku menyalip lawan.']],
  ['skin', 'Kulit', 'umum', 3, 'tubuh', '#e0b28a', 'Kitab Kulit Kenyal', 'Elastis dan kenyal: kulit yang meregang untuk menyerap lalu membalas.',
    ['Kulit Kenyal', 'Cambuk Kulit', 'Selaput Kulit', 'Kulit Keras', 'Jaring Kulit', 'Kulit Raksasa'],
    ['Kulit Titan', 'Selaput raksasa menyelimuti arena lalu meremukkan lawan.']],
  ['tongue', 'Lidah', 'umum', 3, 'tubuh', '#ff8a8a', 'Kitab Lidah Panjang', 'Aneh dan licin: lidah panjang yang mencambuk dan melilit.',
    ['Jilatan Lidah', 'Cambuk Lidah', 'Lilitan Lidah', 'Hantaman Lidah', 'Pusaran Lidah', 'Lidah Raksasa'],
    ['Lidah Raksasa', 'Lidah raksasa menyapu seluruh arena.']],
  ['spike', 'Paku', 'umum', 3, 'logam', '#bfc7d1', 'Kitab Paku Runcing', 'Runcing dan banyak: paku yang menghujani dari segala arah.',
    ['Paku Tunggal', 'Hujan Paku', 'Paku Berduri', 'Dinding Paku', 'Pusaran Paku', 'Paku Raksasa'],
    ['Hujan Seribu Paku', 'Seribu paku raksasa jatuh dari langit.']],
  // ---- Tidak Biasa ----
  ['barrier', 'Penghalang', 'tidak-biasa', 2, 'suci', '#9fe8ff', 'Kitab Dinding Pelindung', 'Kukuh dan pelindung: dinding cahaya yang menahan lalu menghantam.',
    ['Dinding Tipis', 'Perisai Cahaya', 'Kubah Pelindung', 'Kotak Pelindung', 'Benteng Pelindung', 'Penjara Pelindung'],
    ['Kubah Terakhir', 'Kubah pelindung raksasa menekan lawan hingga tak berkutik.']],
  ['chain', 'Rantai', 'tidak-biasa', 2, 'logam', '#b8c4d4', 'Kitab Rantai Pengikat', 'Terikat erat: rantai yang melilit, menyeret, dan menghantam.',
    ['Mata Rantai', 'Cambuk Rantai', 'Lilitan Rantai', 'Jangkar Rantai', 'Pusaran Rantai', 'Rantai Raksasa'],
    ['Seribu Rantai', 'Seribu rantai raksasa mengunci dan membanting lawan.']],
  ['compass', 'Kompas', 'tidak-biasa', 2, 'mata', '#f0c060', 'Kitab Kompas Penunjuk', 'Selalu menunjuk sasaran: arah yang tak pernah salah.',
    ['Jarum Kompas', 'Tunjuk Arah', 'Jalur Pasti', 'Kompas Berputar', 'Empat Penjuru', 'Kompas Raksasa'],
    ['Empat Penjuru', 'Empat jarum raksasa menyerang dari segala penjuru.']],
  ['gel', 'Gel', 'tidak-biasa', 2, 'cair', '#9fe0c8', 'Kitab Gel Lengket', 'Lengket dan kenyal: gel yang menjebak lalu meledak.',
    ['Tetes Gel', 'Bola Gel', 'Kolam Gel', 'Jaring Gel', 'Gel Ledak', 'Golem Gel'],
    ['Gel Raksasa', 'Golem gel raksasa menyerap hantaman lalu meledak.']],
  ['glass', 'Kaca', 'tidak-biasa', 2, 'logam', '#bfe6ff', 'Kitab Kaca Bening', 'Tajam dan rapuh: pecahan kaca yang beterbangan seperti bilah.',
    ['Pecahan Kaca', 'Serpihan Kaca', 'Bilah Kaca', 'Hujan Kaca', 'Pusaran Kaca', 'Labirin Kaca'],
    ['Badai Kaca', 'Badai pecahan kaca mengiris seluruh arena.']],
  ['ice-wedge', 'Baji Es', 'tidak-biasa', 2, 'cair', '#a8e4ff', 'Kitab Baji Es', 'Membekukan dan membelah: baji es yang menusuk dari bawah.',
    ['Baji Kecil', 'Baji Es', 'Lantai Beku', 'Tombak Baji', 'Gunung Baji', 'Penjara Baji'],
    ['Gunung Baji Es', 'Gunung baji es menjulang lalu membelah arena.']],
  ['mist', 'Kabut', 'tidak-biasa', 2, 'udara', '#c8d4e0', 'Kitab Kabut Tipis', 'Menyamarkan dan mencekik: kabut yang menyesatkan.',
    ['Selendang Kabut', 'Kabut Tebal', 'Cakar Kabut', 'Labirin Kabut', 'Hujan Kabut', 'Kabut Raksasa'],
    ['Kabut Pekat', 'Kabut pekat menelan arena dan menghantam dari dalam.']],
  ['permeation', 'Penetrasi', 'tidak-biasa', 2, 'pikiran', '#b8a8e8', 'Kitab Tembus Pandang', 'Menembus apa pun: tubuh yang melewati materi lalu menghantam dari dalam.',
    ['Sentuhan Tembus', 'Langkah Tembus', 'Tangan Tembus', 'Selip Tembus', 'Serangan Tembus', 'Raga Tembus'],
    ['Tembus Sempurna', 'Raga menembus segalanya dan menghantam langsung ke inti lawan.']],
  ['slash', 'Tebasan', 'tidak-biasa', 2, 'logam', '#d8e0ea', 'Kitab Bilah Tak Terlihat', 'Cepat dan tak terlihat: tebasan udara yang membelah.',
    ['Tebasan Tipis', 'Silang Tebas', 'Tebasan Ganda', 'Tebasan Berputar', 'Hujan Tebasan', 'Tebasan Bulan'],
    ['Tebasan Purnama', 'Tebasan raksasa berbentuk bulan sabit membelah arena.']],
  ['sound', 'Suara', 'tidak-biasa', 2, 'bunyi', '#c8b8ff', 'Kitab Gema Nyaring', 'Menggetarkan: gelombang suara yang memecah konsentrasi.',
    ['Getaran Suara', 'Gema', 'Ledakan Bunyi', 'Gelombang Suara', 'Badai Gema', 'Guntur Suara'],
    ['Gema Seribu', 'Seribu gema meledak bersamaan di telinga lawan.']],
  ['song', 'Nyanyian', 'tidak-biasa', 2, 'bunyi', '#ffb8d8', 'Kitab Nyanyian Senja', 'Merdu dan menenangkan: nyanyian yang melemahkan tekad lawan.',
    ['Nada Lembut', 'Syair Sedih', 'Paduan Suara', 'Nyanyian Tidur', 'Gema Merdu', 'Koor Raksasa'],
    ['Nyanyian Terakhir', 'Nyanyian agung membalikkan semangat lawan menjadi hantaman.']],
  ['vortex', 'Pusaran', 'tidak-biasa', 2, 'udara', '#8fd8e8', 'Kitab Pusaran Angin', 'Berputar kencang: pusaran yang menyedot dan membanting.',
    ['Pusaran Kecil', 'Putaran Angin', 'Pusaran Sedot', 'Pusaran Ganda', 'Pusaran Raksasa', 'Mata Pusaran'],
    ['Pusaran Terbesar', 'Pusaran raksasa menyedot lawan lalu membuangnya jauh.']],
  ['tree', 'Pohon', 'tidak-biasa', 2, 'tumbuhan', '#7a9a4a', 'Kitab Pohon Tua', 'Tumbuh kokoh: dahan dan akar pohon yang menghantam.',
    ['Getah Pohon', 'Dahan Pohon', 'Akar Pohon', 'Pohon Tumbang', 'Hutan Pohon', 'Pohon Raksasa'],
    ['Pohon Raksasa', 'Pohon raksasa tumbuh dalam sekejap dan meremukkan lawan.']],
  ['sword', 'Pedang', 'tidak-biasa', 2, 'logam', '#dfe6f0', 'Kitab Bilah Pedang', 'Bilah sihir: pedang yang menari sesuai kehendak.',
    ['Pedang Pendek', 'Tebasan Pedang', 'Silang Pedang', 'Hujan Pedang', 'Pusaran Pedang', 'Pedang Raksasa'],
    ['Pedang Raksasa', 'Pedang raksasa tercipta di langit lalu menebas ke bawah.']],
  ['bone', 'Tulang', 'tidak-biasa', 2, 'tubuh', '#e8e0d0', 'Kitab Tulang Putih', 'Keras dan menyeramkan: tulang yang tumbuh menjadi senjata.',
    ['Tulang Kecil', 'Tombak Tulang', 'Tangan Tulang', 'Lengan Tulang', 'Rangka Tulang', 'Golem Tulang'],
    ['Rangka Raksasa', 'Rangka raksasa bangkit dan menghantam dengan tulangnya.']],
  ['mucus', 'Lendir', 'tidak-biasa', 2, 'cair', '#b8e0a8', 'Kitab Lendir Hijau', 'Licin dan menjijikkan: lendir yang melumpuhkan gerakan.',
    ['Tetes Lendir', 'Semburan Lendir', 'Kolam Lendir', 'Jaring Lendir', 'Hujan Lendir', 'Golem Lendir'],
    ['Lendir Raksasa', 'Golem lendir menelan lawan dalam gumpalan raksasa.']],
  ['mineral', 'Mineral', 'tidak-biasa', 2, 'logam', '#c8b890', 'Kitab Mineral Bumi', 'Butiran keras: mineral yang mengeras menjadi kristal serang.',
    ['Butir Mineral', 'Tumbukan Mineral', 'Lempeng Mineral', 'Duri Mineral', 'Hujan Mineral', 'Menara Mineral'],
    ['Menara Mineral', 'Menara mineral raksasa menjulang lalu runtuh menimpa lawan.']],
  ['eye', 'Mata', 'tidak-biasa', 2, 'mata', '#ffe9a8', 'Kitab Mata Ketiga', 'Melihat semua celah: tatapan yang melumpuhkan dan menghukum.',
    ['Tatapan Tajam', 'Bola Mata', 'Pancaran Mata', 'Seribu Mata', 'Mata Penghakiman', 'Mata Raksasa'],
    ['Mata Seribu', 'Seribu mata terbuka di langit dan menghukum lawan.']],
  ['butoh', 'Tari Butoh', 'tidak-biasa', 2, 'bunyi', '#d8c8e8', 'Kitab Tarian Sunyi', 'Tarian aneh yang mengutuk lewat gerak tubuh.',
    ['Langkah Tari', 'Putaran Tari', 'Topeng Tari', 'Irama Tari', 'Panggung Tari', 'Tari Raksasa'],
    ['Tarian Terakhir', 'Tarian agung memaksa lawan menari sampai jatuh.']],
  // ---- Langka ----
  ['beast', 'Binatang', 'langka', 1.5, 'tubuh', '#d89a5a', 'Kitab Cakar Binatang', 'Liar dan instingtif: cakar serta taring binatang sihir.',
    ['Cakar Kecil', 'Taring Binatang', 'Terjangan Buas', 'Lompatan Buas', 'Auman Buas', 'Binatang Raksasa'],
    ['Raja Binatang', 'Roh binatang raksasa menerkam dari dalam bayangan.']],
  ['briar', 'Duri', 'langka', 1.5, 'tumbuhan', '#b85a7a', 'Kitab Semak Berduri', 'Menyakitkan: semak berduri yang melilit dan mencakar.',
    ['Duri Kecil', 'Semak Duri', 'Cambuk Duri', 'Ladang Duri', 'Hutan Duri', 'Penjara Duri'],
    ['Semak Raksasa', 'Semak berduri raksasa melilit lalu meremukkan lawan.']],
  ['cherry-blossom', 'Bunga Sakura', 'langka', 1.5, 'tumbuhan', '#ffb8d0', 'Kitab Bunga Sakura', 'Cantik dan mematikan: kelopak bunga yang menari seperti bilah.',
    ['Kelopak Sakura', 'Pusaran Kelopak', 'Tebasan Kelopak', 'Hujan Sakura', 'Taman Sakura', 'Pohon Sakura'],
    ['Musim Sakura', 'Musim sakura datang sekaligus dan mengiris seluruh arena.']],
  ['crystal', 'Kristal', 'langka', 1.5, 'logam', '#b8e8ff', 'Kitab Kristal Bening', 'Bening dan tajam: kristal yang membiaskan cahaya menjadi serangan.',
    ['Serpih Kristal', 'Tumbuh Kristal', 'Tombak Kristal', 'Dinding Kristal', 'Hujan Kristal', 'Istana Kristal'],
    ['Istana Kristal', 'Istana kristal tumbuh dan menjepit lawan di tengahnya.']],
  ['curse-warding', 'Penangkal Kutukan', 'langka', 1.5, 'suci', '#e8e0b8', 'Kitab Penangkal', 'Melindungi dan membalikkan: segel yang memantulkan kutukan.',
    ['Segel Pelindung', 'Cermin Kutukan', 'Rantai Suci', 'Perisai Suci', 'Lingkaran Penangkal', 'Kubah Suci'],
    ['Penangkal Agung', 'Segel agung memantulkan seluruh kekuatan lawan kembali padanya.']],
  ['eyeball', 'Bola Mata', 'langka', 1.5, 'mata', '#f0d8c8', 'Kitab Bola Mata', 'Menatap tanpa berkedip: bola mata raksasa yang menekan batin.',
    ['Bola Mata Kecil', 'Tatapan Bola Mata', 'Bola Mata Berputar', 'Hujan Bola Mata', 'Satu Mata Raksasa', 'Seribu Bola Mata'],
    ['Mata Raksasa', 'Satu bola mata raksasa terbuka dan melumpuhkan segalanya.']],
  ['fungus', 'Jamur', 'langka', 1.5, 'tumbuhan', '#b090c8', 'Kitab Jamur Purba', 'Tumbuh di mana saja: spora jamur yang menggerogoti.',
    ['Spora Jamur', 'Jamur Berkembang', 'Tudung Jamur', 'Awan Spora', 'Hutan Jamur', 'Jamur Raksasa'],
    ['Awan Spora', 'Awan spora raksasa menyelimuti arena dan melumpuhkan lawan.']],
  ['game', 'Permainan', 'langka', 1.5, 'bunyi', '#ffd07a', 'Kitab Papan Permainan', 'Aturan main yang mengikat: permainan yang menentukan hasil.',
    ['Kartu Permainan', 'Bidak Berjalan', 'Papan Terbalik', 'Aturan Hukuman', 'Akhir Ronde', 'Papan Raksasa'],
    ['Permainan Terakhir', 'Lawan dipaksa menyelesaikan permainan yang mustahil dimenangkan.']],
  ['imitation', 'Tiruan', 'langka', 1.5, 'mata', '#c8d8e8', 'Kitab Tiruan Sempurna', 'Meniru lalu melampaui: salinan serangan lawan.',
    ['Tiruan Pukulan', 'Tiruan Langkah', 'Tiruan Mantra', 'Tiruan Sihir', 'Tiruan Ganda', 'Tiruan Sempurna'],
    ['Tiruan Terakhir', 'Semua yang pernah dilakukan lawan diulang sekaligus untuknya.']],
  ['memory', 'Ingatan', 'langka', 1.5, 'mata', '#d8c8ff', 'Kitab Ingatan Kaca', 'Menyimpan dan menghapus: ingatan yang dijadikan kekuatan.',
    ['Kilas Ingatan', 'Pecahan Ingatan', 'Kabut Ingatan', 'Hapus Ingatan', 'Ingatan Pahit', 'Ingatan Raksasa'],
    ['Ingatan Terburuk', 'Lawan dihujani ingatan terburuknya sendiri.']],
  ['modification', 'Modifikasi', 'langka', 1.5, 'pikiran', '#b0d8c8', 'Kitab Modifikasi', 'Mengubah sifat: menyunting bentuk dan fungsi sihir.',
    ['Sunting Kecil', 'Ubah Bentuk', 'Ubah Arah', 'Ubah Kekuatan', 'Sunting Ganda', 'Modifikasi Raksasa'],
    ['Modifikasi Total', 'Seluruh arena diubah sesuai keinginanmu.']],
  ['poison-plant', 'Tanaman Racun', 'langka', 1.5, 'tumbuhan', '#9a6ac8', 'Kitab Sulur Beracun', 'Tumbuh sambil meracuni: sulur berduri beracun.',
    ['Duri Beracun', 'Sulur Beracun', 'Kelopak Racun', 'Semak Beracun', 'Hutan Racun', 'Pohon Racun'],
    ['Rimba Beracun', 'Rimba beracun tumbuh dan menebar racun ke seluruh arena.']],
  ['red-ochre', 'Oker Merah', 'langka', 1.5, 'logam', '#d85a3a', 'Kitab Oker Merah', 'Pewarna bumi yang panas: oker merah yang membara.',
    ['Serbuk Oker', 'Gumpalan Oker', 'Tombak Oker', 'Dinding Oker', 'Hujan Oker', 'Golem Oker'],
    ['Golem Oker', 'Golem oker merah membara menabrak tanpa ampun.']],
  ['shakudo', 'Shakudo', 'langka', 1.5, 'logam', '#4a4a5a', 'Kitab Logam Shakudo', 'Logam hitam campuran: tajam, gelap, dan tahan lama.',
    ['Serpih Shakudo', 'Bilah Shakudo', 'Rantai Shakudo', 'Perisai Shakudo', 'Pusaran Shakudo', 'Bilah Raksasa Shakudo'],
    ['Bilah Shakudo Raksasa', 'Bilah shakudo raksasa menebas dalam satu tarikan.']],
  ['switching', 'Pertukaran', 'langka', 1.5, 'mata', '#f0b8d8', 'Kitab Pertukaran', 'Menukar posisi dan sifat: membingungkan lawan.',
    ['Tukar Tempat', 'Tukar Arah', 'Tukar Kekuatan', 'Tukar Rasa', 'Tukar Ganda', 'Tukar Total'],
    ['Pertukaran Sempurna', 'Posisi lawan dan seranganmu bertukar dalam sekejap.']],
  ['transmutation', 'Transmutasi', 'langka', 1.5, 'pikiran', '#e8c8a0', 'Kitab Transmutasi', 'Mengubah materi: satu benda menjadi benda lain.',
    ['Ubah Tanah', 'Ubah Logam', 'Ubah Air', 'Ubah Angin', 'Ubah Segalanya', 'Transmutasi Raksasa'],
    ['Transmutasi Agung', 'Segala materi di arena berubah menjadi senjata untukmu.']],
  ['kotodama', 'Kotodama', 'langka', 1.5, 'bunyi', '#f0e0c8', 'Kitab Kata Sakti', 'Kekuatan kata: ucapan yang menjadi kenyataan.',
    ['Kata Tajam', 'Kata Berat', 'Kata Kilat', 'Kata Bakar', 'Kata Beku', 'Kata Raksasa'],
    ['Kata Terakhir', 'Satu kata terakhir mengguncang seluruh arena.']],
  ['black-oil', 'Minyak Hitam', 'langka', 1.5, 'cair', '#3a3540', 'Kitab Minyak Hitam', 'Licin dan mudah terbakar: minyak hitam yang menjebak lalu menyala.',
    ['Tetes Minyak', 'Kolam Minyak', 'Cambuk Minyak', 'Selimut Minyak', 'Hujan Minyak', 'Golem Minyak'],
    ['Laut Minyak', 'Laut minyak hitam menenggelamkan lalu membakar arena.']],
  // ---- Epik ----
  ['mercury', 'Raksa', 'epik', 1, 'cair', '#c8d0dc', 'Kitab Raksa Berat', 'Logam cair yang berat dan beracun: mengalir tanpa celah.',
    ['Tetes Raksa', 'Cambuk Raksa', 'Pasang Raksa', 'Kolam Raksa', 'Samudra Raksa', 'Golem Raksa'],
    ['Banjir Raksa', 'Samudra logam cair menenggelamkan dan meremukkan lawan.']],
  ['legion', 'Legiun', 'epik', 1, 'pikiran', '#d0c0a0', 'Kitab Legiun Bayangan', 'Banyak dalam satu: pasukan salinan yang bergerak serempak.',
    ['Prajurit Pertama', 'Barisan Legiun', 'Tombak Legiun', 'Perisai Legiun', 'Serangan Serempak', 'Legiun Raksasa'],
    ['Legiun Penuh', 'Pasukan legiun lengkap menyerbu dalam satu komando.']],
  ['soul', 'Jiwa', 'epik', 1, 'suci', '#a8d8e8', 'Kitab Jiwa Abadi', 'Menyentuh jiwa: serangan yang menghantam batin, bukan hanya raga.',
    ['Sentuhan Jiwa', 'Rantai Jiwa', 'Nyala Jiwa', 'Tarik Jiwa', 'Badai Jiwa', 'Golem Jiwa'],
    ['Pengadilan Jiwa', 'Jiwa lawan ditimbang lalu dihantam dengan seluruh beratnya.']],
];

const ALL_ELEMENTS = [
  ...ELEMENTS.map((e) => ({ id: e[0], name: e[1], rarity: e[2], pct: e[3], color: e[4], grimoireName: e[5], style: e[6], skillNames: e[7], ult: e[8], canon: false })),
  ...CANON_ADDITIONS.map((e) => ({ id: e[0], name: e[1], rarity: e[2], weight: e[3], theme: e[4], color: e[5], grimoireName: e[6], style: e[7], skillNames: e[8], ult: e[9], canon: true })),
];

// Susun bagan elemen akhir: bagan lama + hubungan tambahan + serangan antar atribut kanon.
const BEATS = {};
for (const [attacker, list] of Object.entries(BASE_BEATS)) BEATS[attacker] = [...list];
for (const add of CANON_ADDITIONS) {
  BEATS[add[0]] = [];
}
for (const [id, , , , theme, ...rest] of CANON_ADDITIONS) {
  const t = CANON_THEMES[theme];
  if (!t) throw new Error(`Tema tidak dikenal: ${theme}`);
  for (const p of t.prey) if (!BEATS[p] || t.pred.includes(p)) throw new Error(`Tema ${theme} tidak konsisten: ${p}`);
  BEATS[id].push(...t.prey);
  for (const pred of t.pred) BEATS[pred].push(id);
  void rest;
}
const canonCount = CANON_ADDITIONS.length;
CANON_ADDITIONS.forEach((add, i) => {
  BEATS[add[0]].push(CANON_ADDITIONS[(i + 1) % canonCount][0], CANON_ADDITIONS[(i + 3) % canonCount][0]);
});

const ids = new Set(ALL_ELEMENTS.map((e) => e.id));
if (ids.size !== ALL_ELEMENTS.length) throw new Error('Id atribut duplikat.');
for (const el of ALL_ELEMENTS) {
  const list = BEATS[el.id];
  if (!Array.isArray(list) || list.length === 0) throw new Error(`Elemen tanpa daftar keunggulan: ${el.id}`);
  for (const defender of list) {
    if (!ids.has(defender)) throw new Error(`Elemen sasaran tidak dikenal: ${defender}`);
    if (el.id === defender) throw new Error(`Elemen tidak boleh mengalahkan dirinya: ${el.id}`);
    if ((BEATS[defender] ?? []).includes(el.id)) throw new Error(`Siklus dua arah: ${el.id} <-> ${defender}`);
  }
}
if (Object.keys(BEATS).length !== ALL_ELEMENTS.length) throw new Error('Bagian bagan elemen tidak lengkap.');

const round2 = (n) => Math.round(n * 100) / 100;
const existingAttributes = readJson('attributes.json');
const LEGACY_IDS = ['fire', 'water', 'wind'];
const legacy = (id) =>
  LEGACY_IDS.includes(id) ? existingAttributes.find((a) => a.id === id && Array.isArray(a.skills) && a.skills.length === 6) : undefined;
const nameOf = Object.fromEntries(ALL_ELEMENTS.map((e) => [e.id, e.name]));

const attributes = ALL_ELEMENTS.map((el) => {
  const { id, name, rarity, color, grimoireName, style, skillNames, ult } = el;
  const mult = RARITY_MULT[rarity];
  const strong = BEATS[id].map((x) => nameOf[x]);
  const weak = Object.entries(BEATS)
    .filter(([, list]) => list.includes(id))
    .map(([attacker]) => nameOf[attacker]);
  const strengths = `Unggul atas: ${strong.join(', ')}.`;
  const weaknesses = `Lemah terhadap: ${weak.join(', ')}.`;
  const weight = el.canon ? el.weight : round2(el.pct * 10);
  const old = legacy(id);
  if (old) {
    return {
      id,
      name,
      element: id,
      style: old.style,
      strengths,
      weaknesses,
      color: old.color,
      grimoireName: old.grimoireName,
      rarity,
      weight,
      powerMultiplier: mult,
      skills: old.skills,
      ultimate: old.ultimate,
    };
  }
  const lower = name.toLowerCase();
  const skills = skillNames.map((skillName, i) => ({
    id: `${id}-${i + 1}`,
    name: skillName,
    power: round2(BASE_POWERS[i] * mult),
    manaCost: BASE_MANA[i],
    unlockLevel: UNLOCK[i],
    description: SKILL_DESC[i].replace('{n}', lower),
  }));
  const [ultName, ultDesc] = ult;
  const ultimate = {
    id: `${id}-ult`,
    name: ultName,
    power: round2(ULT_POWER * mult),
    manaCost: ULT_MANA,
    unlockLevel: 3,
    description: `Ultimate: ${ultDesc} Sekali per pertarungan.`,
  };
  return {
    id,
    name,
    element: id,
    style,
    strengths,
    weaknesses,
    color,
    grimoireName,
    rarity,
    weight,
    powerMultiplier: mult,
    skills,
    ultimate,
    ...(el.canon ? { canon: true } : {}),
  };
});

const totalAttrWeight = round2(attributes.reduce((sum, a) => sum + a.weight, 0));
writeJson('attributes.json', attributes);
writeJson('elements.json', BEATS);

// ---------------------------------------------------------------------------
// 2. SIFAT (NATURE)
// ---------------------------------------------------------------------------

const STAT_LABEL = {
  hp: 'HP',
  maxHp: 'Max HP',
  mana: 'Mana',
  maxMana: 'Max Mana',
  magicPower: 'Magic Power',
  strength: 'Strength',
  defense: 'Defense',
  speed: 'Speed',
  intelligence: 'Intelligence',
  luck: 'Luck',
  reputation: 'Reputasi',
  yul: 'Yul',
};
const effectText = (effects) =>
  Object.entries(effects)
    .map(([k, v]) => `${STAT_LABEL[k]} ${v > 0 ? '+' : ''}${v}`)
    .join(', ');

// [id, nama, rarity, bobot, efek, pasukan cadangan, deskripsi]
const NATURES = [
  // 4 sifat awal (dipertahankan agar simpanan lama tetap sah)
  ['brave', 'Pemberani', 'umum', 500, { strength: 2, maxHp: 6, hp: 6 }, 'crimson-lion-kings', 'Maju lebih dulu, menghadapi bahaya tanpa ragu.'],
  ['calm', 'Tenang', 'umum', 500, { intelligence: 2, defense: 2 }, 'aqua-deer', 'Membaca situasi dan menjaga ketenangan di bawah tekanan.'],
  ['ambitious', 'Ambisius', 'umum', 500, { magicPower: 2, luck: 1 }, 'purple-orcas', 'Mengejar puncak dengan tekad mana yang kuat.'],
  ['kind', 'Penyayang', 'umum', 500, { reputation: 3, maxMana: 4, mana: 4 }, 'coral-peacocks', 'Mudah dipercaya orang lain dan peduli pada sekitar.'],
  // Umum
  ['bertekad', 'Bertekad', 'umum', 1100, { strength: 2, defense: 2 }, 'crimson-lion-kings', 'Tidak mudah menyerah: bangkit dan mencoba lagi sampai berhasil.'],
  ['kompetitif', 'Kompetitif', 'umum', 1100, { magicPower: 1, speed: 2 }, 'purple-orcas', 'Selalu ingin berada satu langkah di depan orang lain.'],
  ['keras-kepala', 'Keras Kepala', 'umum', 1100, { defense: 3, intelligence: -1 }, 'crimson-lion-kings', 'Sulit diyakinkan, tetapi paling tahan banting saat terpojok.'],
  ['menggoda', 'Orang yang Suka Menggoda', 'umum', 1100, { reputation: 2, luck: 2, maxMana: 2, mana: 2 }, 'coral-peacocks', 'Ringan tangan dan pandai mencairkan suasana.'],
  ['hati-baik', 'Hati yang Baik', 'umum', 1100, { reputation: 4, maxHp: 4, hp: 4 }, 'coral-peacocks', 'Tulus menolong siapa pun yang kesulitan tanpa mengharap balasan.'],
  ['penasaran', 'Penasaran', 'umum', 1100, { intelligence: 2, luck: 2 }, 'aqua-deer', 'Selalu ingin tahu bagaimana sesuatu bekerja, lalu mencobanya sendiri.'],
  // Tidak Biasa
  ['ahli-strategi', 'Ahli Strategi', 'tidak-biasa', 480, { intelligence: 3, magicPower: 1 }, 'aqua-deer', 'Menyusun rencana sebelum melangkah dan membaca langkah lawan.'],
  ['lahir-beruntung', 'Lahir Beruntung', 'tidak-biasa', 480, { luck: 5 }, 'purple-orcas', 'Koin selalu jatuh di sisi yang menguntungkanmu.'],
  ['haus-pertempuran', 'Haus Pertempuran', 'tidak-biasa', 480, { strength: 3, speed: 1 }, 'crimson-lion-kings', 'Hidup terasa lengkap saat otot dan sihir diuji di medan tempur.'],
  ['pikiran-tenang', 'Pikiran yang Tenang', 'tidak-biasa', 480, { intelligence: 3, defense: 1 }, 'aqua-deer', 'Tekanan tidak membuatmu panik; justru membuatmu makin jernih.'],
  ['perut-mana', 'Perut Mana', 'tidak-biasa', 480, { maxMana: 10, mana: 10 }, 'aqua-deer', 'Wadah mana di dalam tubuhmu lebih lapang dari penyihir biasa.'],
  // Langka
  ['hati-singa', 'Hati Singa', 'langka', 210, { strength: 3, maxHp: 8, hp: 8 }, 'crimson-lion-kings', 'Keberanian yang menyala: makin terancam, makin kuat tekanannya.'],
  ['pemimpin-lahir', 'Pemimpin Lahir', 'langka', 210, { reputation: 5, intelligence: 2 }, 'golden-dawn', 'Orang lain cenderung menoleh dan menunggu arah darimu.'],
  ['diberkati-mana', 'Diberkati Mana', 'langka', 210, { magicPower: 3, maxMana: 4, mana: 4 }, 'aqua-deer', 'Mana mengalir deras sejak lahir, siap dibentuk menjadi sihir apa pun.'],
  ['indra-mana', 'Indra Mana', 'langka', 210, { magicPower: 2, luck: 2, maxMana: 3, mana: 3 }, 'aqua-deer', 'Indra keenam yang membaca aliran mana di sekitarnya.'],
  // Epik
  ['dicintai-roh', 'Dicintai oleh Roh', 'epik', 75, { magicPower: 3, maxMana: 6, mana: 6, reputation: 2 }, 'coral-peacocks', 'Alam dan roh di sekitarmu terasa akrab, seolah menyapamu saat sendiri.'],
  ['tekad-tak-terkalahkan', 'Tekad yang Tak Terkalahkan', 'epik', 75, { strength: 4, defense: 3, maxHp: 8, hp: 8 }, 'crimson-lion-kings', 'Selama masih bisa berdiri, kamu tidak akan mengaku kalah.'],
  ['sensitivitas-ki', 'Sensitivitas Ki', 'epik', 75, { speed: 3, luck: 2, defense: 1 }, 'aqua-deer', 'Merasakan gerakan lawan sebelum bergerak, seperti membaca angin.'],
  // Legendaris
  ['jiwa-elf', 'Jiwa Elf yang Tidak Aktif', 'legendaris', 21, { magicPower: 4, maxMana: 8, mana: 8, speed: 2, intelligence: 2 }, 'aqua-deer', 'Mana elf yang tertidur di dalam darah; belum bangun, tetapi terasa hangat.'],
  ['kapal-setan', 'Kapal Setan', 'legendaris', 21, { strength: 4, magicPower: 4, defense: 4, maxHp: 10, hp: 10, reputation: -2 }, 'crimson-lion-kings', 'Tubuh yang sanggup menampung kekuatan iblis tanpa hancur.'],
  ['lahir-bintang', 'Lahir di Bawah Bintang', 'legendaris', 21, { luck: 4, magicPower: 2, maxMana: 4, mana: 4 }, 'purple-orcas', 'Takdir berpihak padamu sejak tangisan pertama.'],
  // Mitos
  ['tubuh-tanpa-mana', 'Tubuh Tanpa Mana', 'mitos', 5, { strength: 6, defense: 5, speed: 2, maxMana: -8, magicPower: -2 }, 'crimson-lion-kings', 'Mana nyaris tak ada, tetapi raga dan insting bertarungmu setajam bilah.'],
  ['mana-tanpa-dasar', 'Mana Tanpa Dasar', 'mitos', 1, { magicPower: 6, maxMana: 12, mana: 12, intelligence: 2, luck: 2 }, 'golden-dawn', 'Lautan mana tanpa dasar sejak lahir; latihan sekecil apa pun terasa berlipat.'],
];

const natureIds = new Set(NATURES.map((n) => n[0]));
if (natureIds.size !== NATURES.length) throw new Error('Id sifat duplikat.');
const natures = NATURES.map(([id, name, rarity, weight, effects, fallbackSquad, description]) => ({
  id,
  name,
  description,
  effects,
  effectText: effectText(effects),
  rarity,
  weight,
  fallbackSquad,
}));
writeJson('natures.json', natures);

// ---------------------------------------------------------------------------
// 3. GARIS KETURUNAN (LINEAGE / KELUARGA)
// ---------------------------------------------------------------------------

// Garis keturunan generik lama dipertahankan (bobot diperkecil agar keluarga dari referensi mendominasi).
const LEGACY_LINEAGES = [
  { id: 'none', name: 'Darah Biasa', description: 'Tidak ada garis keturunan istimewa. Takdirmu kau tulis sendiri.', weight: 6, rarity: 'umum', effects: {} },
  { id: 'mana-overflow', name: 'Mana Melimpah', description: 'Cadangan mana di atas rata-rata sejak lahir.', weight: 2.5, rarity: 'tidak-biasa', effects: { maxMana: 8, mana: 8 } },
  { id: 'ki-sense', name: 'Perasa Ki', description: 'Peka terhadap aliran mana dan emosi di sekitarnya.', weight: 2.5, rarity: 'tidak-biasa', effects: { speed: 2, luck: 2 } },
  { id: 'forest-witch', name: 'Darah Penyihir Hutan', description: 'Warisan penyihir yang dekat dengan alam.', weight: 1.5, rarity: 'langka', effects: { magicPower: 2, intelligence: 2 } },
  { id: 'elf', name: 'Keturunan Elf', description: 'Tersembunyi. Baru terungkap di arc Elf.', weight: 0.5, rarity: 'mitos', hidden: true, effects: { maxMana: 10, mana: 10, magicPower: 2 } },
];

// [id, nama keluarga, rarity, bobot (persen referensi), efek, deskripsi orisinal]
const HOUSES = [
  // Umum
  ['ayunan', 'Ayunan', 'umum', 9.6, { reputation: 1, luck: 2 }, 'Keluarga saudagar yang lincah menawar dan pandai mencari peluang.'],
  ['bronzazza', 'Bronzazza', 'umum', 9.6, { strength: 2, defense: 2 }, 'Keluarga tukang logam yang keras kepala dan tahan panas.'],
  ['pappitson', 'Pappitson', 'umum', 8.8, { maxHp: 6, hp: 6, defense: 1 }, 'Keluarga petani yang akrab dengan tanah dan cuaca.'],
  ['kembali', 'Kembali', 'umum', 8.0, { speed: 2, luck: 1 }, 'Keluarga perantau yang selalu menemukan jalan pulang.'],
  ['adlai', 'Adlai', 'umum', 8.0, { defense: 2, intelligence: 1 }, 'Keluarga pengrajin sabar yang teliti pada setiap detail.'],
  ['ideale', 'Ideale', 'umum', 7.2, { intelligence: 2, maxMana: 2, mana: 2 }, 'Keluarga guru desa yang tekun mencatat ilmu.'],
  ['portaport', 'Portaport', 'umum', 7.2, { speed: 2, maxHp: 2, hp: 2 }, 'Keluarga pelancong dan pengantar barang antarkota.'],
  // Tidak Biasa
  ['roulacase', 'Roulacase', 'tidak-biasa', 4.4, { yul: 60, reputation: 2 }, 'Keluarga pedagang yang beruntung dan penuh tawa.'],
  ['agrippa', 'Agrippa', 'tidak-biasa', 4.4, { magicPower: 2, intelligence: 2 }, 'Keluarga penjaga catatan dan mantra lama.'],
  ['kacamata', 'Kacamata', 'tidak-biasa', 4.4, { intelligence: 3, luck: 1 }, 'Keluarga peneliti yang melihat hal-hal kecil yang luput dari orang lain.'],
  ['legolant', 'Legolant', 'tidak-biasa', 4.0, { maxHp: 6, hp: 6, reputation: 2, defense: 1 }, 'Keluarga tuan tanah yang murah hati pada warga sekitarnya.'],
  ['ekor-menelan', 'Ekor Menelan', 'tidak-biasa', 3.6, { speed: 2, strength: 2 }, 'Keluarga pemburu yang tak pernah kehilangan jejak buruan.'],
  ['toko-anggur', 'Toko Anggur', 'tidak-biasa', 3.6, { reputation: 2, yul: 40, luck: 1 }, 'Keluarga pemilik kedai anggur tempat banyak rahasia ditukar.'],
  // Langka
  ['vaude', 'Vaude', 'langka', 2.4, { strength: 2, defense: 2, maxHp: 4, hp: 4 }, 'Keluarga penjaga hutan yang tangguh dan sederhana.'],
  ['roselei', 'Roselei', 'langka', 2.4, { magicPower: 2, defense: 2, reputation: 3 }, 'Keluarga bangsawan bersahaja yang memegang disiplin dengan teguh.'],
  ['boismortier', 'Boismortier', 'langka', 2.2, { magicPower: 3, maxMana: 4, mana: 4 }, 'Keluarga seniman dan pemimpi yang imajinasinya liar.'],
  ['unsworth', 'Unsworth', 'langka', 2.1, { intelligence: 3, maxMana: 6, mana: 6 }, 'Keluarga peneliti sihir tidur dan mimpi.'],
  ['faust', 'Faust', 'langka', 1.9, { defense: 3, reputation: 3 }, 'Keluarga pelayan istana yang setia dan tak mudah goyah.'],
  ['balas-dendam', 'Balas Dendam', 'langka', 1.8, { strength: 3, luck: 2 }, 'Keluarga yang tak pernah melupakan utang dan janji.'],
  // Epik
  ['silva', 'Silva', 'epik', 0.8, { magicPower: 4, maxMana: 6, mana: 6, defense: 2 }, 'Keluarga bangsawan penguasa air dan es yang dingin serta megah.'],
  ['merah-jambu', 'Merah Jambu', 'epik', 0.8, { magicPower: 4, strength: 3 }, 'Keluarga bangsawan berdarah api yang membara.'],
  ['yami', 'Yami', 'epik', 0.72, { strength: 5, defense: 3, speed: 2 }, 'Keluarga pendekar pendatang yang mengandalkan tubuh dan ki.'],
  ['kira', 'Kira', 'epik', 0.72, { magicPower: 3, maxMana: 10, mana: 10 }, 'Keluarga bangsawan yang lahir dengan cadangan mana luar biasa.'],
  ['ryuzen', 'Ryuzen', 'epik', 0.64, { speed: 4, strength: 2, luck: 2 }, 'Keluarga pendekar dari negeri timur yang cepat dan disiplin.'],
  // Legendaris
  ['novachrono', 'Novachrono', 'legendaris', 0.24, { magicPower: 5, speed: 4, luck: 3 }, 'Keluarga penguasa waktu yang jarang tampak di depan umum.'],
  ['grinberryall', 'Grinberryall', 'legendaris', 0.24, { magicPower: 5, maxMana: 8, mana: 8, intelligence: 2 }, 'Keluarga bangsawan dari kerajaan tetangga yang penuh rahasia.'],
  ['kiover', 'Kiover', 'legendaris', 0.16, { magicPower: 4, strength: 3, defense: 3, maxHp: 8, hp: 8 }, 'Keluarga bangsawan yang disegani di garis depan pertempuran.'],
  // Mitos
  ['zogratis', 'Zogratis', 'mitos', 0.08, { magicPower: 8, maxMana: 10, mana: 10, strength: 4, reputation: -3 }, 'Nama yang dibisikkan dengan takut: kekuatan gelap dan ambisi tanpa batas.'],
  ['silvamillion', 'Silvamillion', 'mitos', 0.08, { magicPower: 7, intelligence: 4, luck: 5, maxMana: 8, mana: 8 }, 'Keluarga legendaris dari masa lalu kerajaan yang namanya masih dikenang.'],
];

const lineageIds = new Set([...LEGACY_LINEAGES.map((l) => l.id), ...HOUSES.map((h) => h[0])]);
if (lineageIds.size !== LEGACY_LINEAGES.length + HOUSES.length) throw new Error('Id garis keturunan duplikat.');

const lineages = [
  ...LEGACY_LINEAGES,
  ...HOUSES.map(([id, name, rarity, weight, effects, description]) => ({ id, name, description, weight, rarity, effects })),
];

writeJson('lineages.json', {
  _note:
    'Daftar keluarga mengikuti referensi visual (Peluang — Keluarga). Deskripsi dan efek gameplay ditulis orisinal; detail kanon keluarga (CEK KANON) perlu ditinjau manusia. Keturunan Elf tetap tersembunyi.',
  lineages,
});

const totalLineageWeight = round2(lineages.reduce((sum, l) => sum + l.weight, 0));
const totalNatureWeight = round2(natures.reduce((sum, n) => sum + n.weight, 0));
console.log(`attributes: ${attributes.length} (total bobot ${totalAttrWeight})`);
console.log(`natures: ${natures.length} (total bobot ${totalNatureWeight})`);
console.log(`lineages: ${lineages.length} (total bobot ${totalLineageWeight})`);
