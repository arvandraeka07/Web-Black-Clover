# Black Clover: Kitab Takdirku — Tahap 1

Prototipe **Tahap 1** game web fan-made non-komersial berbahasa Indonesia: RPG kehidupan fantasi dengan pembuatan karakter,
masa kecil usia 6–14, upacara grimoire, Chapter 1 (5 adegan), ujian masuk Magic Knights 5 bagian, duel 1v1 bergiliran,
tawaran 9 pasukan, Jurnal Takdir, dan simpanan otomatis.

Konten pilihan karakter: **95 atribut grimoire** (35 dari daftar referensi + 60 atribut kanon anime/manga), **27 sifat
(Nature)**, dan **34 garis keturunan** (29 keluarga + 5 garis generik). Semua bisa dilihat di **Ensiklopedia Takdir**
(peluang, kelangkaan, efek) dari layar pembuatan karakter, layar Grimoire, atau dasbor.

> Proyek penggemar. Tidak memakai aset resmi (gambar, logo, musik, dialog); semua teks, lambang, potret, ikon, latar, dan
> efek suara dibuat orisinal di dalam kode. Tidak berafiliasi dengan pemegang hak cipta Black Clover.

## Prasyarat

- Node.js 20 atau lebih baru (diuji dengan Node `v26.15.0`, npm `11.21.3`).
- Browser modern dengan LocalStorage dan Web Audio API (Chrome/Edge/Firefox/Safari terbaru).

## Instalasi dan menjalankan

```powershell
cd "D:\Black Clover Game"
npm install
npm run dev
```

Buka alamat yang ditampilkan Vite (biasanya `http://localhost:5173`).

Perintah lain:

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Server pengembangan dengan hot reload. |
| `npm run build` | Cek tipe TypeScript (`tsc -b`) lalu build produksi ke `dist/`. |
| `npm run preview` | Menyajikan hasil build `dist/` secara lokal. |
| `npm test` | Menjalankan seluruh tes Vitest sekali jalan (83 tes, 4 berkas). |
| `npm run test:watch` | Tes Vitest mode watch. |
| `node scripts/generate-content.mjs` | Membangkitkan ulang `src/data/attributes.json`, `elements.json`, `natures.json`, `lineages.json` dari tabel konten di skrip. |

## Alur permainan Tahap 1

1. **Beranda** → `Game Baru` → buat karakter (nama, jenis kelamin, penampilan, sifat, asal keluarga, atribut grimoire;
   garis keturunan diundi rahasia saat mulai). Sifat & atribut bisa difilter per kelangkaan (Umum, Tidak Biasa, Langka,
   Epik, Legendaris, Mitos) dan sumber (Referensi gambar / Kanon anime-manga); tombol “Acak Sifat” & “Acak Atribut”
   mengambil menurut bobot peluang.
2. **Masa kecil usia 6–14** → tiap tahun: 1 peristiwa (pilih 1 dari 2–4 opsi), lihat konsekuensi, pilih 2 latihan, akhiri tahun.
3. **Chapter 1 adegan 1** di Menara Grimoire → **Upacara Grimoire** (buka buku; 3 daun 99% atau 4 daun 1% "What If").
4. **Chapter 1 adegan 2–3** → **Ujian Masuk**: 4 ujian praktik (masing-masing maks. 15 poin).
5. **Chapter 1 adegan 4** → **Duel 1v1** melawan Kael (maks. 40 poin; bisa menang, kalah, atau kabur).
6. **Chapter 1 adegan 5** → rapor ujian, **tawaran pasukan** (2–4 pasukan; Black Bulls selalu tersedia) → pilih pasukan.
7. **Dasbor karakter**: alokasi poin atribut, grimoire & jurus, rapor ujian, roadmap Chapter 2–11 (terkunci), Jurnal Takdir,
   simpan/muat 3 slot, ekspor/impor JSON.
8. Tutup browser lalu buka lagi → tombol **Lanjutkan** di beranda meneruskan dari titik terakhir (autosave setiap perubahan state
   setelah karakter dibuat).

Petunjuk kontekstual tersedia lewat tombol **“Langkah Berikutnya”** (ikon ⓘ di bilah atas/beranda).

## Penyimpanan

- LocalStorage key: `bcktk:autosave` (otomatis), `bcktk:slot:1`…`bcktk:slot:3` (manual), `bcktk:settings` (pengaturan).
- Format simpan ber-versi (`{"version":1,"savedAt":"...","state":{...}}`). Data rusak/versi tak dikenal ditolak dengan pesan,
  bukan crash (`src/game/save.ts`, diuji di `save.test.ts`).
- Ekspor/impor JSON tersedia di dialog **Simpan & Muat Game**.
- Pengaturan: efek suara Web Audio (mute), kurangi animasi (`data-reduce` di `<html>`), tampilkan tombol petunjuk.

## Struktur folder

```text
D:\Black Clover Game\
├─ index.html
├─ package.json / package-lock.json
├─ vite.config.ts / vitest.config.ts
├─ tsconfig.json / tsconfig.app.json / tsconfig.node.json
├─ tailwind.config.js / postcss.config.js
├─ public/favicon.svg
├─ scripts/generate-content.mjs   Generator konten JSON (atribut, elemen, sifat, garis keturunan)
├─ src/
│  ├─ main.tsx, App.tsx, index.css
│  ├─ types/game.ts
│  ├─ data/*.json + index.ts
│  ├─ game/  (logika murni + tes)
│  ├─ state/GameContext.tsx
│  ├─ components/
│  └─ screens/
├─ README.md
└─ DOKUMENTASI-TAHAP-1.md
```

Penjelasan tiap file, tabel validasi spesifikasi, keputusan/asumsi, daftar fitur, rencana pengujian, serta daftar yang sudah
dan belum diuji ada di **[DOKUMENTASI-TAHAP-1.md](./DOKUMENTASI-TAHAP-1.md)**.

## Konten sifat, grimoire, dan garis keturunan

- **Grimoire (95 atribut, masing-masing 6 jurus + 1 ultimate, semua punya bagan kuat/lemah elemen):**
  - 35 atribut dari daftar referensi “Peluang — Atribut Grimoire”: Api, Angin, Tanah, Air, Tanaman, Es, Pasir, Abu, Kapas,
    Perunggu, Petir, Baja, Spasial, Cermin, Racun, Penyembuhan, Ilusi, Benang, Rekonstruksi, Mawar, Cat, Mimpi, Bayangan,
    Darah, Penyegelan, Skala, Penglihatan Jauh, Pohon Dunia, Kegelapan, Cahaya, Kutukan, Bintang, Waktu, Gravitasi, Tubuh.
  - 60 atribut kanon anime/manga (kategori resmi *Magic Attributes*): Udara, Gelembung, Tembaga, Makanan, Rambut, Besi,
    Lumpur, Batu, Batu Pasir, Asap, Salju, Bebatuan, Sulur, Sayap, Kunci, Dadu, Kuku, Kulit, Lidah, Paku, Penghalang, Rantai,
    Kompas, Gel, Kaca, Baji Es, Kabut, Penetrasi, Tebasan, Suara, Nyanyian, Pusaran, Pohon, Pedang, Tulang, Lendir, Mineral,
    Mata, Tari Butoh, Binatang, Duri, Bunga Sakura, Kristal, Penangkal Kutukan, Bola Mata, Jamur, Permainan, Tiruan, Ingatan,
    Modifikasi, Tanaman Racun, Oker Merah, Shakudo, Pertukaran, Transmutasi, Kotodama, Minyak Hitam, Raksa, Legiun, Jiwa.
  - Grimoire khusus kanon yang **hanya tampil di Ensiklopedia** (tidak dapat dipilih pemain): Anti-Sihir (Asta), 5 bentuk
    iblis, dan 8 bentuk “True Magic”.
  - Kelangkaan & pengali kekuatan: Umum ×1,00 · Tidak Biasa ×1,03 · Langka ×1,06 · Epik ×1,10 · Legendaris ×1,15.
- **Sifat / Nature (27):** 4 sifat awal (Pemberani, Tenang, Ambisius, Penyayang) + 23 sifat dari referensi “Peluang — Alam”:
  Bertekad, Kompetitif, Keras Kepala, Orang yang Suka Menggoda, Hati yang Baik, Penasaran, Ahli Strategi, Lahir Beruntung,
  Haus Pertempuran, Pikiran yang Tenang, Perut Mana, Hati Singa, Pemimpin Lahir, Diberkati Mana, Indra Mana, Dicintai oleh
  Roh, Tekad yang Tak Terkalahkan, Sensitivitas Ki, Jiwa Elf yang Tidak Aktif, Kapal Setan, Lahir di Bawah Bintang, Tubuh
  Tanpa Mana, Mana Tanpa Dasar.
- **Garis keturunan (34):** 29 keluarga dari referensi “Peluang — Keluarga” (Ayunan, Bronzazza, Pappitson, Kembali, Adlai,
  Ideale, Portaport, Roulacase, Agrippa, Kacamata, Legolant, Ekor Menelan, Toko Anggur, Vaude, Roselei, Boismortier,
  Unsworth, Faust, Balas Dendam, Silva, Merah Jambu, Yami, Kira, Ryuzen, Novachrono, Grinberryall, Kiover, Zogratis,
  Silvamillion) + 5 garis generik (Darah Biasa, Mana Melimpah, Perasa Ki, Darah Penyihir Hutan, Keturunan Elf tersembunyi).
- Rincian peluang, kelangkaan, efek, dan teks lengkap ada di `DOKUMENTASI-TAHAP-1.md` bagian 11 dan di dalam game lewat
  tombol **Ensiklopedia Takdir**.

## Batasan

- Tahap 1 saja. Fitur Tahap 2–5 (Chapter 2–11, party, status, boss, AP bulanan, market, relationship penuh, lineage tree,
  Sandbox, Spirit Dive, Devil Union, dll.) **tidak** diimplementasikan; menu yang belum ada ditampilkan terkunci dan tidak bisa
  diklik. Grimoire bentuk iblis/“True Magic” dan Anti-Sihir hanya tampil sebagai catatan ensiklopedia (tidak dapat dimainkan).
- Tidak ada backend, akun, iklan, atau transaksi uang nyata. Semua ekonomi memakai Yul dalam game.
- Font judul UnifrakturCook dan font isi Inter dimuat dari Google Fonts; tanpa internet game tetap berjalan memakai font cadangan.
