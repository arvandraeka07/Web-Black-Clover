# Laporan Fase 1 — Shell BitGrimoire + Actions Bulanan

Tanggal: 24 Desember 2026 · Basis: `D:\Black Clover Game` (`main`)

## Ringkasan

Fase 1 dari `docs/DESAIN-GABUNGAN.md` selesai: tema teal/mint/emas, kerangka tiga kolom ala BitGrimoire (rail profil
kiri, panel tengah, kolom kanan "Kisah Anda", bottom nav + drawer di layar kecil), sistem Actions bulanan, kartu ringkas
Aksi Bulan Ini di dasbor, art orisinal gaya River (`PixelPortrait` + `FantasyWorld`), dan save v2 dengan migrasi v1.

## Yang dibuat / diubah

- **Tema** (`tailwind.config.js`, `src/index.css`, `index.html`): token warna di-remap (night `#08131a`, abyss `#0c1b23`,
  plum `#10252b`, grape `#16343a`, amethyst `#2c5560`, magenta `#74e0c4`, rose `#9ff0da`, silver `#e6efe9`, steel
  `#9fb4b4`, gold `#e5bd6b`); ambient/glow teal; kelas `.rail-card`, `.action-card`, `.feed-item`, `.pb-mobilenav`, dan
  kelas seni `.pixel-portrait`, `.fantasy-world`, `.scene-*`, `.world-mote` + keyframes `moteTwinkle`.
- **Logika Actions** (`src/game/actions.ts`, `src/data/activities.json`, tipe di `src/types/game.ts`):
  `AP_MAX=3`, `MONTHS_PER_YEAR=12`, `createActionState`, `calendarLabel`, `activityLockReason`, `doActivity`, `endMonth`.
  8 aktivitas deterministik × 4 kategori (Latihan, Pekerjaan, Istirahat, Belajar):
  Latihan Fisik, Latihan Sihir, Bantu Warga, Jaga Kedai, Tidur Cukup, Refleksi Diri, Baca Buku, Latih Mantra.
  Reducer: aksi `DO_ACTIVITY` dan `END_MONTH`.
- **Save v2** (`src/game/save.ts`): `SAVE_VERSION=2`, validasi ketat `actions` (year ≥ 1, month 1..12, ap ≤ apMax,
  recent ≤ 6). Simpanan v1 diterima dan dimigrasi (menambah Actions awal Tahun 1 Bulan 1 AP 3/3). Key LocalStorage tetap:
  `bcktk:autosave`, `bcktk:slot:1..3`, `bcktk:settings`.
- **Shell** (`src/App.tsx`, `src/nav.ts`): grid `[rail 232px] [main] [feed 296px]`; `RailProfile` (dunia low-poly +
  potret piksel + HP/Mana/Yul), `Sidebar` dikelompokkan (Kehidupan / Karakter / Dunia / Catatan), menu Fase 2+ tetap
  terkunci (Equipment, Career, Kingdom, Market), `WorldFeed` ("Kisah Anda": aktivitas bulan ini + catatan takdir),
  `MobileNav` 5 tujuan (Life, Actions, Character, Grimoire, Menu) + drawer.
- **TopBar** (`src/components/TopBar.tsx`): jam dunia `Tahun X · Bulan Y · Usia Z` saat di dasbor, chip `AP a/b`,
  Yul, Mana, tombol petunjuk, jurnal, simpan/muat, pengaturan.
- **Panel Actions** (`src/components/ActionsPanel.tsx`) dirender inline di panel tengah lewat `Modal inline`
  (`src/components/Modal.tsx`, `src/components/HubPanels.tsx`): kalender, AP pips, filter kategori, kartu aktivitas
  dengan ringkasan hadiah, toast hasil, tombol Akhiri Bulan (konfirmasi bila AP tersisa), riwayat singkat.
- **Dasbor** (`src/screens/DashboardScreen.tsx`): hero memakai `FantasyWorld` + `PixelPortrait`; kartu "Aksi Bulan Ini"
  dengan kalender, AP, tombol "Buka Aksi", dan 4 aktivitas terakhir.
- **Art** (`src/art/PixelPortrait.tsx`, `src/art/FantasyWorld.tsx`): potret piksel SVG dengan pemetaan warna
  `Character.appearance` → palet (rambut hitam/perak/cokelat/merah, mata biru/hijau/ungu/abu/cokelat, jubah menurut
  atribut) dan lanskap low-poly (lembah, kastil, desa, pohon blok, partikel mana). `PixelAvatar` dan `SceneBackground`
  lama diwarnai ulang ke palet teal.
- **Dokumentasi**: `README.md` diperbarui; dokumen ini.

## Verifikasi

| Cek | Perintah / langkah | Hasil |
|---|---|---|
| Tipe | `npx tsc -b` | exit 0 |
| Unit test | `npm test -- --reporter=dot` | 5 berkas, 95 tes lulus (`actions.test.ts` 9, `save.test.ts` 15, `reducer.test.ts` 7, `combat.test.ts` 26, `logic.test.ts` 38) |
| Build | `npm run build` | exit 0; `dist/` 90 modul, JS 596,99 kB (gzip 149,83 kB) |
| Browser: Actions | `npm run preview` + Chrome DevTools (1280×533): buka Actions, klik "Bantu Warga" | AP 3→2, Yul 175→180, toast "Bantu Warga selesai: Yul +5, Reputasi +2, EXP +6. Sisa AP 2.", Yul di top bar & rail ikut berubah |
| Browser: Akhiri Bulan ×12 | klik Akhiri Bulan (dengan konfirmasi saat AP tersisa) 11× lalu bulan 12 | Tahun 2 · Bulan 1 · Usia 16, AP 3/3, toast "Tahun 2 dimulai. Usia bertambah menjadi 16, AP penuh kembali."; `bcktk:autosave` version 2 |
| Browser: persistensi | reload halaman → "Lanjutkan" | Tahun 2 · Bulan 1 · Usia 16, autosave v2 terbaca |
| Browser: impor v1 | fixture v1 bentuk save Aria (usia 15, Lv 3, Black Bulls, 175 Yul) dimuat lewat dialog Simpan & Muat | diterima: version 2, actions `{year:1,month:1,ap:3,apMax:3,recent:[]}`, Tahun 1 · Bulan 1 · Usia 15, Yul 175 |
| Browser: desktop | 1280 lebar | 3 kolom (rail 232, main 686, feed 296), tanpa overflow horizontal, bottom nav tersembunyi |
| Browser: mobile | lebar 500 (< lg; jendela Chrome minimum 500) | rail tersembunyi, bottom nav fixed 5 tombol + `padding-bottom` 88 px di main; Actions via bottom nav → panel inline, aktivitas Jaga Kedai: AP 2/3, Yul 183; drawer Menu berisi 16 item, 4 terkunci (Equipment, Career, Kingdom, Market), pilih Character → panel inline, tutup panel → kembali ke Life dengan kartu "Aksi Bulan Ini" menampilkan Jaga Kedai; tanpa overflow horizontal |
| Konsol | `list_console_messages` setelah reload & navigasi | tidak ada pesan konsol |

Catatan: save Aria milik pengguna (`Downloads/kitab-takdirku-Aria (1).json`) tidak ditemukan di disk (Downloads, D:, Desktop,
Documents, recycle bin), jadi migrasi v1 diuji dengan fixture v1 bentuk sama (dibuat lewat `createNewGame` lalu diubah ke
bentuk v1) + unit test di `save.test.ts`.

## Belum dikerjakan (Fase berikut)

- Fase 2: kebahagiaan + event bulanan pilihan.
- Fase 3: Putaran Takdir (gacha ber-seed) + pencapaian di Goals.
- Menu terkunci: Equipment, Career, Kingdom, Market.
