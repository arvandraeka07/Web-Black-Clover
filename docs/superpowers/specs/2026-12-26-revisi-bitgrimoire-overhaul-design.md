# Revisi Kitab Takdirku ke arah BitGrimoire (Clover Overhaul) — Desain

Tanggal: 26 Desember 2026
Status: disetujui pengguna (26 Des 2026); Tahap 4-6 selesai, Tahap 6.5 (syarat konten §8 nomor 3) selesai,
Tahap 7 (alternate timeline, save v12) selesai, Tahap 8 (kematian & legacy, save v13) selesai,
Tahap 9–10 (kalender tahunan, mulai bayi, save v14; aset pixel-art) selesai,
Tahap 11–12 (paket aset lanjutan + Galeri Aset, optimasi bobot) selesai,
Tahap 13 (status tempur, 3 bos, 54 perlengkapan, 5 jenis grimoire, 8 peran warga, 14 latar lokasi, save v15) selesai,
Tahap 14 (semua aset cadangan dipakai: potret karakter, ikon UI, efek heal, 5 monster liar sebagai musuh & misi,
banner kerajaan, latar hutan-malam, ensiklopedia grimoire lengkap; save tetap v15) selesai;
Tahap 14b (perbaikan bug: nomor misi, lokasi TopBar, copy misi mematikan, misi lokal per daftar lokasi, arena duel
360 px anti-tumpuk, perluasan ikon pixel UI; tes 385/29 berkas; save tetap v15) selesai;
Tahap 14c (23 ikon UI pixel baru, manifest 678, status Pendarahan aktif untuk atribut tebasan/pedang/darah dll.,
audit copy basi "Tahap 1"; tes 391/30 berkas; save tetap v15) selesai;
Tahap 15 (Career 5 karier tahunan + lembur, Market 17 barang lokal dengan kuota tahunan, 4 event kehidupan + 6 encounter
perjalanan, rekan satu pasukan & 8 misi khusus pasukan, save v16; tes 423/34 berkas) selesai;
Tahap 16 (Romansa 8 kandidat pasangan di panel Relationships, pernikahan, anak dengan nama bebas maks 5 + latihan,
pohon keluarga di panel Lineage, warisan anak ke generasi berikutnya, save v17; tes 444/35 berkas) selesai;
Tahap 17 (Rebirth/prestige: 6 klan, 5 ras dengan bonus & penalti, 8 trait permanen berbobot yang diundi; bonus menumpuk
aditif di atas warisan lama tanpa batas rebirth; layar Rebirth sebelum pembuatan karakter; chip di profil, dasbor, epilog,
dan pembuatan karakter; aksi reducer REBIRTH_APPLY/REBIRTH_SKIP/REBIRTH_CONFIRM; save v18 + migrasi v1-v17; tes 469/36
berkas) selesai;
Tahap 18 (Upacara Takdir: layar penuh spin pembuka Grimoire/Sifat/Asal Keluarga dengan kunci slot, 5 putaran + 1 per
rebirth, animasi putar & reveal kelangkaan, Terima Takdir / Pilih Manual, logika murni destiny.ts; save tetap v18;
tes 478/37 berkas) selesai;
Tahap 19 (Ringkasan "Tahun telah berlalu" + reveal Naik Level ala BitGrimoire: modal tahunan setelah Akhiri Tahun berisi
usia lama → baru, Lv lama → baru, chip +Poin Atribut/+Poin Skill, promosi pangkat, chip perubahan statistik, catatan
jurnal baru, tombol Buka Jurnal / Lanjutkan Perjalanan; logika murni recap.ts; save tetap v18; tes 483/38 berkas) selesai;
Tahap 20 (COMING UP: panel milestone terdekat — pangkat, level, keluarga, karier, warisan usia 60 — dengan bilah progres,
pintasan ke panel terkait, dan kartu ringkas di dasbor; logika murni comingUp.ts; tes 489/39 berkas) selesai;
Tahap 21 (Peluang Takdir: layar penuh daftar peluang undian dengan tab slot Grimoire/Sifat/Asal Keluarga, tab kelangkaan
+ total persen, 95/27/4 baris peluang, dibuka dari Upacara Takdir & Buat Karakter; logika murni odds.ts; tes 495/40 berkas) selesai;
Tahap 22 (Tindakan Tahun Ini bertab di dasbor: tab Semua/Latihan/Pekerjaan/Istirahat/Belajar dengan kartu aktivitas yang
langsung menjalankan mini-game Timing dan dispatch DO_ACTIVITY; save tetap v18; tes tetap 495/40 berkas) selesai;
Tahap 23 (Mode Sandbox dari beranda: dialog atur nama, atribut, sifat, asal, usia, level, pangkat, Yul; langsung mulai di
dasbor; simpanan otomatis terpisah `bcktk:sandbox` + tombol Lanjutkan Sandbox, tidak menimpa simpanan utama/warisan;
logika murni sandbox.ts; tes 501/41 berkas) selesai;
Tahap 24 (Musik latar/BGM ambient sintetis Web Audio API: pola 16 detik pad akor + melodi pentatonik, sakelar "Musik latar"
di Pengaturan, mengikuti sakelar Efek suara; logika murni bgm.ts; tes 504/42 berkas) selesai;
Tahap 25 (Property: 5 properti dibeli dengan Yul, reputasi sekali, pendapatan sewa + kebahagiaan tiap Akhiri Tahun, jual
kembali 70%; panel Property di sidebar; save v19 + migrasi v1-v18; logika murni property.ts; tes 512/43 berkas) selesai;
Tahap 26 (Chapter 2 — Misi Pertama: 5 adegan pilihan bergaya visual novel dari kartu dasbor setelah punya pasukan, hadiah
sekali Reputasi +6/EXP +60/Yul +150/3 Clover, flag chapter2Done, jurnal & goal selesai; save v20 + migrasi v1-v19;
logika murni chapter2.ts; tes 518/44 berkas) selesai.
Tahap 27 (Chapter 3 — Dungeon: 5 adegan pilihan di reruntuhan kuno melawan Mars, hadiah sekali Reputasi +8/EXP +90/Yul +250/4 Clover,
flag chapter3Done, jurnal & goal selesai, syarat Chapter 2 selesai; save v21 + migrasi v1-v20; logika murni chapter3.ts; tes 524/45 berkas) selesai.
Tahap 28 (Chapter 4 — Serangan Ibu Kota: 5 adegan pilihan saat upacara penghargaan diserang Eye of the Midnight Sun, hadiah sekali
Reputasi +10/EXP +120/Yul +350/5 Clover, flag chapter4Done, jurnal & goal selesai, syarat Chapter 3 selesai; save v22 + migrasi
v1-v21; logika murni chapter4.ts; tes 530/46 berkas) selesai.
Tahap 29 (Chapter 5 — Kuil Bawah Laut: 5 adegan pilihan merebut batu sihir di kuil dasar laut, lengan rekan yang terkutuk, dan
melawan Vetto, hadiah sekali Reputasi +12/EXP +150/Yul +420/6 Clover, flag chapter5Done, jurnal & goal selesai, syarat Chapter 4
selesai; save v23 + migrasi v1-v22; logika murni chapter5.ts; tes 536/47 berkas) selesai.
Tahap 30 (Chapter 6 — Hutan Penyihir: 5 adegan pilihan mencari penawar kutukan di desa penyihir, menahan invasi Diamond Kingdom, dan
menghadapi Fana beserta roh Salamander, hadiah sekali Reputasi +14/EXP +170/Yul +480/7 Clover, flag chapter6Done, jurnal & goal selesai,
syarat Chapter 5 selesai; save v24 + migrasi v1-v23; logika murni chapter6.ts; tes 542/48 berkas) selesai.
Tahap 31 (Chapter 7 — Royal Knights: 5 adegan pilihan seleksi Royal Knights, penyerbuan markas Eye of the Midnight Sun, dan rahasia
grimoire Patry, hadiah sekali Reputasi +16/EXP +190/Yul +540/8 Clover, flag chapter7Done, jurnal & goal selesai,
syarat Chapter 6 selesai; save v25 + migrasi v1-v24; logika murni chapter7.ts; tes 548/49 berkas) selesai.
Tahap 32 (Chapter 8 — Reinkarnasi Elf: 5 adegan pilihan gelombang reinkarnasi Elf, hutan terlarang, iblis Zagred, dan
pembebasan para penyihir, hadiah sekali Reputasi +18/EXP +210/Yul +600/9 Clover, flag chapter8Done, jurnal & goal selesai,
syarat Chapter 7 selesai; save v26 + migrasi v1-v25; logika murni chapter8.ts; tes 554/50 berkas) selesai.
Tahap 33 (Chapter 9 — Heart Kingdom: 5 adegan pilihan pengadilan Magic Parliament, latihan bersama roh penjaga, serangan
Dark Triad, pertempuran di perbatasan, dan janji melindungi Heart Kingdom, hadiah sekali Reputasi +20/EXP +230/Yul +660/10
Clover, flag chapter9Done, jurnal & goal selesai, syarat Chapter 8 selesai; save v27 + migrasi v1-v26; logika murni
chapter9.ts; tes 560/51 berkas) selesai.
Tahap 34 (Chapter 10 — Spade Kingdom: 5 adegan pilihan operasi penyelamatan kapten, penyusupan benteng Spade Kingdom,
Dante/Vanica/Zenon, pembebasan segel kristal, dan kepulangan ke Kerajaan Clover, hadiah sekali Reputasi +22/EXP +250/Yul
+720/11 Clover, flag chapter10Done, jurnal & goal selesai, syarat Chapter 9 selesai; save v28 + migrasi v1-v27; logika
murni chapter10.ts; tes 566/52 berkas) selesai.
Tahap 35 (Chapter 11 — Takdir Terakhir: 5 adegan pilihan bayangan Lucius Zogratis, penyusupan istana Kerajaan Clover,
konfrontasi Lucius, perang takdir, dan fajar di Kerajaan Clover, hadiah sekali Reputasi +24/EXP +270/Yul +780/12 Clover,
flag chapter11Done, jurnal & goal selesai, syarat Chapter 10 selesai; save v29 + migrasi v1-v28; logika murni chapter11.ts;
tes 572/53 berkas) selesai.
Tahap 36 (Party & Roh Iblis: 14 rekan di partyCompanions.json — rekan kanon lewat canonRelations, rekan pasukan lewat
squad+pangkat — dan 6 roh/iblis di spirits.json lewat flag chapter; bonus stat party + bantuan sekali pakai per
pertarungan (strike/heal/buff/guard) di startBattle & BattleScreen; panel PartyPanel di sidebar; aksi PARTY_SET_COMPANION,
SPIRIT_CONTRACT, SPIRIT_SET_ACTIVE; logika murni party.ts; save v30 + migrasi v1-v29; tes 582 tes, 54 berkas) selesai.
Tahap 37 (Relationships penuh: chemistry.json 12 pasangan bersyarat karakter dikenal + bonus stat gabungan totalBattleBonus;
Squad Members dari squads.json (id per anggota) dengan aksi TRAIN_SQUAD_MEMBER 1 AP, sekali per tahun, maks. 5 sesi, bonus
ikatan Max HP/Defense/Luck; seksi baru di RelationshipsPanel; logika murni relationships.ts; save v31 + migrasi v1-v30;
tes 589 tes, 55 berkas) selesai.
Tahap 38 (Kronik alternatif lanjutan: 6 peristiwa bercabang baru berantai di worldEvents.json total 8 — pemicuFlag dari flag
pilihan, kalender tahun 4–6, fallback; WorldState.branchChoices; takenAlternativePaths/alternativeBranchStats; seksi Jalur
Alternatif di ChroniclePanel; save v32 + migrasi v1-v31 + jurnal "Kronik Alternatif Lanjutan"; tes 594 tes, 56 berkas) selesai.
Tahap 39 (Grimoire khusus playable: 14 SPECIAL_GRIMOIRES — Anti-Sihir, 5 bentuk iblis, 8 True Magic — lewat Ritual Grimoire Khusus
berbasis syarat tanpa undian; jenis iblis/sejati/anti-sihir dengan bonus tempur nyata; specialGrimoires.ts + aksi
SPECIAL_GRIMOIRE_RITUAL; grimoire.specialId; seksi ritual di panel Grimoire & Skills dan info di CodexModal; save v33 + migrasi
v1-v32 + jurnal "Grimoire Khusus Tersedia"; tes 600 tes, 57 berkas) selesai.
Tahap 40 (Ekonomi lanjutan: businesses.json 5 usaha dengan syarat level & reputasi, pendapatan bersih + kebahagiaan tahunan,
jual kembali 60%; tradeGoods.json 5 komoditas pasar lanjutan dibeli di kota sumber berkuota lalu dijual untung di kota tujuan;
seksi Usaha & Bisnis di PropertyPanel dan tab Pasar Lokal/Pasar Lanjutan di MarketPanel; business.ts + trade.ts; aksi
BUY_BUSINESS/SELL_BUSINESS/BUY_TRADE_GOOD/SELL_TRADE_GOOD; actions.businesses/tradeStock/tradeBought; save v34 + migrasi
v1-v33 + jurnal "Usaha & Pasar Lanjutan Tersedia"; tes 611 tes, 58 berkas) selesai.
Sumber: `BitGrimoire_Web_v0.3_Design_and_OpenCode_Prompt.md` (isi: Pembaruan Rancangan v0.4) + keputusan pengguna di sesi ini.

## 1. Maksud dan alasan

Pengguna ingin game yang sudah berjalan (`D:\Black Clover Game`, **Black Clover: Kitab Takdirku**, Tahap 3c, commit `f45da55`) direvisi agar mengikuti arah dokumen v0.4 dan terasa mirip referensi **Shazamverse — [CLOVER OVERHAUL!] BitGrimoire** (Roblox).

Dokumen v0.4 menetapkan delapan keputusan:

| Aspek | Keputusan v0.4 |
|---|---|
| Timeline | Paralel, era yang sama dengan Asta dan Yuno |
| Karakter pemain | Original, bukan Asta/Yuno |
| Karakter kanon | Interaksi penuh (relasi, event, rival, mentor, squad, misi) |
| Dunia | Penuh sejak desain (4 kerajaan, wilayah, lokasi, dungeon), akses lewat progres |
| Kebebasan cerita | Alternate timeline; pilihan pemain mengubah dunia |
| Kematian | Legacy; perjalanan berlanjut lewat keturunan/penerus |
| Visual | Hybrid; pertahankan struktur referensi, perbaiki responsivitas & aksesibilitas |
| Kedalaman | Sistem saling terhubung, konsekuensi jangka panjang |

Pengguna memilih **Opsi A — revisi di basis yang ada**: mempertahankan React 18 + `useReducer` + JSON typed + localStorage + Vitest/save v8, lalu merevisi gameplay secara bertahap ke arah v0.4.

## 2. Tujuan

1. Setiap pilar v0.4 (timeline paralel, karakter kanon, dunia penuh, alternate timeline, kematian + legacy) punya sistem nyata di game, dimainkan lewat UI yang ada.
2. Save lama (v1..v8) tetap bisa dimuat/diimpor dan dimigrasi; key `bcktk:*` tetap.
3. Tidak ada tombol mati/fitur setengah jadi; menu yang belum digarap tetap ikon gembok "tahap berikutnya".
4. Tiap tahap selesai dengan `npx tsc -b` 0, `npx vitest run` hijau, `npm run build` 0, QA browser preview 4173 tanpa error konsol, lalu commit & push ke `origin/main`.
5. Bahasa visual dan susunan shell yang sekarang dipertahankan (lihat §7.7).

## 3. Non-goal dan anti-goal

- **Bukan** ganti stack: tidak memakai Zustand, Dexie/IndexedDB, Zod, Phaser, atau Playwright pada revisi ini (lihat §6 keputusan saya).
- **Bukan** ganti model waktu: AP harian 3, 6 hari/tahun, mulai usia 10 dari v0.4 tidak dipakai; kalender bulanan yang ada dipertahankan.
- **Bukan** ganti nama game: tetap "Black Clover: Kitab Takdirku"; "BitGrimoire Web" hanya nama brief/referensi.
- **Bukan** salinan aset, logo, musik, screenshot, atau dialog panjang milik referensi; semua teks, ikon, potret, latar, dan angka baru dibuat orisinal dan berlabel sumber.
- **Bukan** action RPG real-time, visual novel linear, idle/clicker, atau pertarungan auto satu klik.
- **Bukan** multiplayer, akun, backend, iklan, atau transaksi uang nyata.
- Jangan menghapus save otomatis saat karakter meninggal.
- Jangan memunculkan interaksi palsu yang tidak mengubah state.

## 4. Batasan (constraints)

- React 18 + TypeScript + Vite + Tailwind; logika murni di `src/game/`; konten JSON typed di `src/data/`; state lewat reducer di `src/game/reducer.ts`; UI membaca `useGame()`.
- Simpan: localStorage `bcktk:autosave`, `bcktk:slot:1..3`, `bcktk:settings`, `bcktk:legacy`; envelope ber-versi (`SAVE_VERSION = 8` saat ini); `parseSave` menerima v1..v8 dan menolak data rusak/versi asing dengan pesan.
- Determinisme: hasil penting memakai `rngState` ber-seed yang tersimpan di state.
- Performa: laptop RAM 8 GB; animasi ringan; tanpa dependency berat baru.
- Mobile-first: viewport 360 px tanpa geser horizontal; target sentuh memadai.
- Visual: latar hijau hutan, panel `#0e1b19f2` border 2 px `#2f8f74` radius 10 px, judul Pixelify Sans emas `#f2c96b`, body Nunito, sprite chibi; ikon open-source `pixelarticons`.
- Label sumber di data: `[REF]` fakta publik referensi, `[BC]` kanon Black Clover, `[USULAN]` angka/aturan proyek. Jangan mengarang data kanon; tandai provisional.
- Ekonomi utama Yul; Clover dan Putaran Takdir sebagai hadiah.
- Pengguna sudah pernah meminta: ikuti arahan "semirip overhaul BitGrimoire" saat ragu memilih desain.

## 5. Pendekatan yang dipertimbangkan

| Pendekatan | Isi | Trade-off | Hasil |
|---|---|---|---|
| **A. Revisi di basis yang ada** | Tetap React/useReducer/localStorage/Vitest; tambah pilar v0.4 per tahap | Save & 242 tes terjaga; konten v0.4 (Zustand/Phaser/AP harian) tidak dipakai | **Dipilih pengguna** |
| B. Proyek baru "BitGrimoire Web" | Folder baru, stack v0.4 (Zustand, Dexie, Zod, Phaser, Playwright), AP harian, mulai usia 10 | Membuang game Tahap 1–3c, save lama tidak terbawa, tulis ulang besar | Ditolak pengguna |
| C. Dokumen dulu saja | Tulis `PEMAHAMAN.md` + dokumen desain, tanpa kode | Tidak memenuhi maksud "revisi" | Ditolak pengguna |

## 6. Keputusan yang sudah diambil pengguna

- **Opsi A** (revisi di basis yang ada).
- Keputusan-keputusan lama yang tetap berlaku: `useReducer`, logika murni di `src/game/`, JSON typed, Vitest, mobile-first, aset orisinal, ekonomi Yul + Clover/Putaran, tidak ada tombol mati, menu terkunci tetap ikon gembok, save lama wajib aman, laporan singkat bahasa Indonesia, commit & push tiap tahap.

## 7. Rancangan

### 7.1 Kalender, AP, dan usia — tetap bulanan (keputusan saya)

- 12 bulan = 1 tahun, `character.age` naik di bulan 12; **3 AP/bulan** (`AP_MAX`), isi ulang saat Akhiri Bulan. "Satu hari" di v0.4 dipetakan ke satu putaran bulanan; "Akhiri Hari" v0.4 = **Akhiri Bulan**.
- Masa kecil 6–14 tahun, upacara grimoire usia 15, ujian masuk, pilih pasukan, lalu dasbor — tidak berubah.
- Alasan: mengganti ke AP harian/6 hari per tahun/mulai usia 10 bertentangan dengan save, `childhood`, ujian, dan 242 tes yang ada; tidak sepadan dengan manfaatnya.

### 7.2 Timeline paralel dan Kingdom Chronicles (Tahap 4)

- **Data** `src/data/worldTimeline.json`: daftar peristiwa dunia berjangkar kalender — `{ id, year, month, title, canon: boolean, ringkasan, syarat?, efek?, varian? }`. Fakta kanon ditandai `canon: true` + label sumber; yang `[USULAN]` ditandai.
- **State** baru di `GameState`:
  ```ts
  interface WorldState {
    locationId: string;                       // lokasi sekarang (lihat §7.4)
    chronicle: ChronicleEntry[];              // kronik dunia, terpisah dari journal pribadi
    flags: Record<string, number | boolean>;  // world/timeline flags
    factionStandings: Record<string, number>; // pasukan + kerajaan/org
    firedWorldEvents: string[];               // peristiwa dunia yang sudah terjadi
  }
  ```
  `ChronicleEntry`: `{ id, tahun, bulan, judul, teks, jenis: 'kanon' | 'terjadi' | 'alternatif', sebab?: string }`.
- **Mesin**: saat `endMonth` (setelah bulan maju), `advanceWorld` mengevaluasi peristiwa yang bertanggal bulan itu dan syaratnya terpenuhi; peristiwa dunia bisa terjadi walau pemain tidak hadir. Hasil dicatat di `world.chronicle` dengan cara membedakan:
  - **kanon** — peristiwa dunia yang memang terjadi;
  - **terjadi** — apa yang terjadi di save ini;
  - **alternatif** — akibat pilihan pemain (Tahap 7).
- **UI**: panel baru **Kronik Kerajaan** (`chronicle`) di grup "Kisah Anda"; menampilkan kronik dunia (terbaru di atas) + filter `semua/kanon/terjadi/alternatif`. Jurnal pribadi tetap.
- **Selesai bila**: 12 bulan penuh memicu minimal 2 peristiwa dunia bertanggal; kronik mencatatnya; save v8→v9 termigrasi; tes lulus.

### 7.3 Karakter kanon dengan interaksi penuh (Tahap 5)

- **Data** `src/data/canonCharacters.json`: per karakter `{ id, name, squad, profil, personalityTags[], goals[], availability: { bulan?: number[], lokasi?: string[] }, relationshipRules: { suka: string[], tidakSuka: string[] }, dialog: DialogNode[], eventTriggers[], sumber: '[BC]' | '[REF]' | '[USULAN]', provisional?: true }`.
- **State** per karakter (di `GameState`): `canonRelations: Record<string, { affinity: number; trust: number; met: boolean; alive: boolean; lastMonth?: number }>`; relasi lama `relationships` tetap untuk NPC lama.
- **Aturan**:
  - Karakter kanon punya jadwal, tujuan, batasan, dan prioritas; hanya bisa diajak bicara saat tersedia (bulan & lokasi cocok).
  - Interaksi = 1 AP; tampil dialog bercabang; tiap pilihan punya daftar efek eksplisit (affinity/trust/reputation/flags/item/akses) — tidak ada pilihan tanpa konsekuensi.
  - Karakter bisa menolak, netral, atau tidak menyukai pemain; hindari semua kanon otomatis menyukai pemain; tidak ada romance paksa; sesuai usia & konteks.
  - Interaksi tercatat di Jurnal (`yang: 'Relasi'`) dan/atau Kronik bila mengubah dunia.
  - Relasi bisa membuka misi, latihan bersama, duel, event, akses lokasi.
- **UI**: perluas panel **Relationships** (daftar karakter kanon yang sudah ditemui: affinity/trust, status hidup, jadwal/tempat bila diketahui, tombol "Temui" bila tersedia). Dialog memakai modal yang ada dengan pilihan respons + ringkasan efek.
- **Selesai bila**: ≥ 6 karakter kanon terdata; pemain bisa menemui ≥ 1 karakter di dasbor, memilih respons, melihat perubahan affinity/trust, tercatat di jurnal, dan efeknya memengaruhi state (mis. membuka misi/flag); tes lulus.

### 7.4 Dunia penuh dengan gerbang progres + perjalanan (Tahap 6)

- **Data** `src/data/world.json`:
  - 4 kerajaan: Clover, Diamond, Heart, Spade.
  - Wilayah Clover: Noble Realm, Common Realm, Forsaken Realm (termasuk Hage).
  - Lokasi `{ id, name, kingdom, realm, deskripsi, tampilan?, travel: { ap, yul }, gates: { usiaMin?, pangkatMin?, reputasiMin?, misi?, izin?, relasi? }, aktivitasLokal[]?, misiLokal[]?, market?, bahaya? }`.
  - Semua wilayah utama ada sejak data, tapi akses dibuka lewat gate.
- **State**: `world.locationId` (mulai di Hage / lokasi awal).
- **Perjalanan**: dari panel **Kingdom** (peta) atau daftar lokasi; biaya AP (ketuk 1–2 AP) + Yul sesuai jarak; tidak bisa kalau AP kurang atau gate belum terpenuhi. Lokasi terkunci tetap tampil beserta syarat pembukaannya.
- **Lokal**: panel **Local** menampilkan lokasi saat ini — aktivitas lokal, misi lokal, market lokal (bila ada), deskripsi + risiko. Misi/aktivitas global tetap ada.
- **Waktu**: perjalanan memakai AP bulan berjalan (tidak melompati bulan); risiko perjalanan dapat muncul lewat event (Tahap 7).
- **UI**: buka tab **Kingdom** (ikon gembok diganti peta); peta harus bisa dipakai mouse & sentuh; memakai ulang komponen panel/kartu yang ada.
- **Selesai bila**: peta menampilkan 4 kerajaan + ≥ 8 lokasi; ≥ 1 lokasi terkunci dengan alasan jelas; pemain bisa bepergian ke lokasi terbuka, AP/Yul terpotong, `Local` berubah; mobile 360 px tanpa overflow; tes lulus.

### 7.5 Alternate timeline (Tahap 7)

- **Mesin event dunia**: `src/data/worldEvents.json` — `{ id, bulan/tahun? atau pemicu, syarat { flags?, factionStandings?, canonRelations?, locationId? }, pilihan: [{ teks, efek: {...} }], hasilPerPilihan?, fallback }`. Menambah event baru tidak mengubah engine.
- **Efek**: mengubah `world.flags`, `factionStandings`, `canonRelations` (termasuk `alive`), akses lokasi, harga/toko, atau peristiwa dunia berikutnya. Efek harus dapat dilacak sebab-akibatnya; tidak ada perubahan acak tanpa alasan.
- **Konsekuensi**: dunia bisa berubah karena konflik, pilihan pemain, event timeline, ekonomi, faksi — dan tidak selalu menguntungkan pemain.
- **Kronik**: entri `alternatif` menyebut sebabnya (pilihan/event id).
- **Selesai bila**: satu event dunia bercabang punya minimal 2 hasil berbeda yang mengubah state & kronik menurut pilihan pemain, keduanya persisten setelah save/load; fallback jalan bila syarat tak terpenuhi; tes lulus.

### 7.6 Kematian dan Legacy (Tahap 8)

- **Kematian**:
  - Usia tua (`OLD_AGE_LIMIT = 60` / pensiun manual) tetap ada seperti sekarang.
  - Kematian akibat permainan hanya pada **pertarungan berisiko mematikan yang diberi peringatan jelas sebelum masuk** (mis. dungeon/encounter khusus dengan `lethal: true`). Aktivitas biasa, misi normal, dan duel ujian tetap hanya cedera/pingsan seperti Tahap 3c — tidak ada permadeath mendadak.
  - Pengaturan `deathRisk: 'legacy' | 'safe'` di `Settings` (default `legacy`): `safe` menonaktifkan encounter mematikan (kalah = pingsan/cedera).
- **Saat meninggal**: `phase: 'epilogue'` dengan data penyebab; tampilkan **ringkasan hidup** — nama, umur, pangkat, pencapaian, gelar, relasi penting, aset, catatan sejarah; lalu pilihan: teruskan via keturunan (warisan) atau kembali ke menu simpan.
- **Yang diwariskan** (transparan di layar): nama keluarga & garis keturunan, sebagian aset (porsi Yul/heirloom), reputasi & gelar keluarga, konsekuensi relasi keluarga, catatan sejarah/pencapaian, trait keturunan dengan peluang, sebagian pengetahuan/item keluarga.
- **Yang tidak diwariskan**: seluruh level/HP/mana/skill/kekuatan, semua relasi personal, semua pangkat/jabatan/akses, semua item pribadi.
- **State**: `LegacyState` diperluas (mis. `titles`, `heirlooms`, `inheritedYul`, `causeOfDeath`, `ageAtDeath`, `chronicleHighlights`); `epilogue` menyimpan sang mendiang di `GameState` agar save tidak hilang; `INHERIT_LIFE` membuat keturunan.
- **Selesai bila**: pemain bisa mencapai kematian (lewat encounter mematikan atau dev/usia tua), melihat ringkasan, membuat penerus yang menerima subset warisan, save tidak terhapus, save lama termigrasi; tes lulus.

### 7.7 UI hybrid (berlaku di semua tahap)

Susunan yang dipertahankan (sudah sesuai dokumen v0.4):
- Top bar (jam dunia, AP, HP, Mana, Yul, Clover) + sidebar kiri (kelompok nav) + panel utama + kolom kanan (Identitas, Jurnal Terbaru, Legacy) + modal; mobile: top bar ringkas + bottom nav + drawer.
- Panel baru (`Kronik Kerajaan`, `Relationships` diperluas, peta `Kingdom`, ringkasan epilog) memakai gaya panel yang ada: `panel`, `chip`, `pixel-tab`, `SectionLabel`, ikon `Icon`.
- Tab terkunci yang tersisa setelah tiap tahap tetap ikon gembok, tanpa tombol mati.
- Tab yang akan dibuka: `Kingdom` (Tahap 6). `Equipment` (Tahap 13), `Career` dan `Market` (Tahap 15) sudah aktif; tidak ada lagi menu sidebar yang terkunci.

### 7.7a Syarat konten: keluarga, lokasi, dan pangkat (Tahap 6.5, §8 nomor 3)

> Tahap 15: `EventRequirement.squad[]` menambah syarat pasukan (diperiksa `contentRequirementMet` dan ditampilkan `requirementLabels`), `MissionDef.squad` mengunci misi ke anggota pasukan tertentu, dan `MonthlyEventDef.perjalanan: true` menandai encounter perjalanan yang hanya dipicu `travel()`. Katalog event kini 50 (44 tahunan + 6 perjalanan).

- **Satu pengecek bersama**: `contentRequirementMet(req, state)` + `locationAllowed(lokasi, state)` di `src/game/world.ts`.
  Dipakai event bulanan, misi pasukan, dan aktivitas — jadi aturannya tidak bercabang.
- **Field baru (opsional, tanpa menaikkan save)**: `EventRequirement.keluarga[]`, `.lokasi[]`, `.minPangkat`, `.maxPangkat`,
  `.perluPasukan`; `MonthlyEventDef.syarat`, `MissionDef.lokasi`/`.syarat`, `ActivityDef.lokasi`/`.syarat`.
- **Lokasi bersifat eksak**: pemain harus benar-benar berada di titik itu (`world.locationId`), supaya peta punya arti.
  Konsekuensi: misi/aktivitas markas hanya bisa dijalankan setelah bepergian.
- **Alasan selalu tampil**: kartu terkunci menampilkan sebab ("Hanya bisa dilakukan di Menara Grimoire atau Akademi.",
  "Misi hanya bisa diambil di …", "Butuh pangkat …"). Tidak ada konten yang disembunyikan.
- **Event bulanan**: yang syaratnya terpenuhi tetap diundi; event dengan `syarat.lokasi` yang persis tempat sekarang
  berbobot 1,5×. Pool kosong jatuh ke seluruh katalog agar bulan tidak pernah tanpa peristiwa.
- **Cakupan data**: 29/40 event bulanan, 9/9 misi, 6/8 aktivitas bersyarat; sisanya sengaja umum (jaring pengaman).
- **Selesai bila**: syarat keluarga/lokasi/pangkat benar-benar memblokir dengan alasan jelas, event di luar syarat tidak
  diundi, `tsc`/`vitest`/`build` hijau, mobile 360 px aman.

### 7.8 Konten yang mengikuti (di luar lima tahap pilar)

- `Equipment` (Tahap 13), `Career`, `Market`, event kehidupan, encounter perjalanan, dan misi khusus pasukan (Tahap 15) sudah masuk. Tahap 16 menambah **Romansa** (8 kandidat pasangan, kedekatan/kepercayaan, lamaran, pernikahan), **anak** (nama bebas, maks 5, latihan tahunan, warisan stat), dan **pohon keluarga** di panel Lineage. Tahap 17 menambah **Rebirth**: pilih klan (6), ras (5, dengan bonus & penalti), undi trait permanen (8, berbobot), bonus menumpuk aditif dengan warisan lama tanpa batas jumlah rebirth; fase `rebirth` tampil sebelum pembuatan karakter. Tahap 18 menambah **Upacara Takdir** (`src/components/DestinyCeremony.tsx`, `src/game/destiny.ts`): sesi spin pembuka untuk Grimoire, Sifat, dan Asal Keluarga dengan kunci slot, 5 putaran + 1 per rebirth, animasi putar, reveal kelangkaan, serta opsi Terima Takdir / Pilih Manual. Tahap 19 menambah **ringkasan "Tahun telah berlalu" + reveal Naik Level** (`src/components/YearRecapModal.tsx`, `src/game/recap.ts`). Tahap 20 menambah panel **COMING UP** (`src/game/comingUp.ts`, `src/components/ComingUpPanel.tsx`, menu samping + kartu dasbor) untuk milestone pangkat, level, keluarga, karier, dan warisan usia 60 dengan bilah progres. Tahap 21 menambah layar penuh **Peluang Takdir** (`src/game/odds.ts`, `src/components/OddsScreen.tsx`) berisi tabel peluang Grimoire/Sifat/Asal Keluarga dengan tab kelangkaan, dibuka dari Upacara Takdir dan layar Buat Karakter. Tahap 22 menjadikan **Tindakan Tahun Ini** di dasbor bertab (Semua/Latihan/Pekerjaan/Istirahat/Belajar) dengan aktivitas yang bisa dijalankan langsung (`src/components/QuickActions.tsx`). Tahap 23 menambah **Mode Sandbox** (`src/game/sandbox.ts`, `src/components/SandboxModal.tsx`): dari beranda pemain mengatur nama, atribut, sifat, asal, usia, level, pangkat, dan Yul lalu langsung mulai di dasbor; simpanan Sandbox terpisah (`bcktk:sandbox`) dengan tombol "Lanjutkan Sandbox" dan tidak menyentuh simpanan utama maupun warisan. Tahap 24 menambah **musik latar** sintetis Web Audio API (`src/game/bgm.ts`, sakelar "Musik latar" di Pengaturan, `Settings.music`). Tahap 25 menambah **Property** (`src/data/properties.json`, `src/game/property.ts`, `src/components/PropertyPanel.tsx`, save v19): membeli 5 properti dengan Yul, mendapat reputasi sekali, pendapatan sewa + kebahagiaan tiap Akhiri Tahun, dan menjual kembali seharga 70%. Tahap 26 menambah **Chapter 2 — Misi Pertama** (`src/data/chapter2.json`, `src/game/chapter2.ts`, save v20): 5 adegan pilihan dengan efek stat/flag/jurnal, dimulai lewat `START_CHAPTER2` dari dasbor setelah punya pasukan, selesai kembali ke dasbor dengan hadiah sekali (Reputasi +6, EXP +60, Yul +150, 3 Clover), flag `chapter2Done`, roadmap & goal selesai. Tahap 27 menambah **Chapter 3 — Dungeon** (`src/data/chapter3.json`, `src/game/chapter3.ts`, save v21): 5 adegan pilihan melawan Mars, dimulai lewat `START_CHAPTER3` dari dasbor setelah Chapter 2 selesai, selesai dengan hadiah sekali (Reputasi +8, EXP +90, Yul +250, 4 Clover), flag `chapter3Done`, roadmap & goal selesai. Tahap 28 menambah **Chapter 4 — Serangan Ibu Kota** (`src/data/chapter4.json`, `src/game/chapter4.ts`, save v22): 5 adegan pilihan saat upacara penghargaan diserang Eye of the Midnight Sun, dimulai lewat `START_CHAPTER4` dari dasbor setelah Chapter 3 selesai, selesai dengan hadiah sekali (Reputasi +10, EXP +120, Yul +350, 5 Clover), flag `chapter4Done`, roadmap & goal selesai. Tahap 29 menambah **Chapter 5 — Kuil Bawah Laut** (`src/data/chapter5.json`, `src/game/chapter5.ts`, save v23): 5 adegan pilihan di kuil dasar laut menghadapi Vetto, dimulai lewat `START_CHAPTER5` dari dasbor setelah Chapter 4 selesai, selesai dengan hadiah sekali (Reputasi +12, EXP +150, Yul +420, 6 Clover), flag `chapter5Done`, roadmap & goal selesai. Tahap 30 menambah **Chapter 6 — Hutan Penyihir** (`src/data/chapter6.json`, `src/game/chapter6.ts`, save v24): 5 adegan pilihan di desa penyihir menghadapi invasi Diamond Kingdom dan Fana, dimulai lewat `START_CHAPTER6` dari dasbor setelah Chapter 5 selesai, selesai dengan hadiah sekali (Reputasi +14, EXP +170, Yul +480, 7 Clover), flag `chapter6Done`, roadmap & goal selesai. Tahap 31 menambah **Chapter 7 — Royal Knights** (`src/data/chapter7.json`, `src/game/chapter7.ts`, save v25): 5 adegan pilihan seleksi Royal Knights dan penyerbuan markas Eye of the Midnight Sun melawan Patry, dimulai lewat `START_CHAPTER7` dari dasbor setelah Chapter 6 selesai, selesai dengan hadiah sekali (Reputasi +16, EXP +190, Yul +540, 8 Clover), flag `chapter7Done`, roadmap & goal selesai. Tahap 32 menambah **Chapter 8 — Reinkarnasi Elf** (`src/data/chapter8.json`, `src/game/chapter8.ts`, save v26): 5 adegan pilihan gelombang reinkarnasi Elf, hutan terlarang, iblis Zagred, dan pembebasan para penyihir, dimulai lewat `START_CHAPTER8` dari dasbor setelah Chapter 7 selesai, selesai dengan hadiah sekali (Reputasi +18, EXP +210, Yul +600, 9 Clover), flag `chapter8Done`, roadmap & goal selesai. Tahap 33 menambah **Chapter 9 — Heart Kingdom** (`src/data/chapter9.json`, `src/game/chapter9.ts`, save v27): 5 adegan pilihan pengadilan Magic Parliament, latihan bersama roh penjaga, serangan Dark Triad, pertempuran di perbatasan, dan janji melindungi Heart Kingdom, dimulai lewat `START_CHAPTER9` dari dasbor setelah Chapter 8 selesai, selesai dengan hadiah sekali (Reputasi +20, EXP +230, Yul +660, 10 Clover), flag `chapter9Done`, roadmap & goal selesai. Tahap 34 menambah **Chapter 10 — Spade Kingdom** (`src/data/chapter10.json`, `src/game/chapter10.ts`, save v28): 5 adegan pilihan operasi penyelamatan kapten, penyusupan benteng Spade Kingdom, Dante/Vanica/Zenon, pembebasan segel kristal, dan kepulangan ke Kerajaan Clover, dimulai lewat `START_CHAPTER10` dari dasbor setelah Chapter 9 selesai, selesai dengan hadiah sekali (Reputasi +22, EXP +250, Yul +720, 11 Clover), flag `chapter10Done`, roadmap & goal selesai. Tahap 35 menambah **Chapter 11 — Takdir Terakhir** (`src/data/chapter11.json`, `src/game/chapter11.ts`, save v29): 5 adegan pilihan bayangan Lucius Zogratis, penyusupan istana Kerajaan Clover, konfrontasi Lucius, perang takdir, dan fajar di Kerajaan Clover, dimulai lewat `START_CHAPTER11` dari dasbor setelah Chapter 10 selesai, selesai dengan hadiah sekali (Reputasi +24, EXP +270, Yul +780, 12 Clover), flag `chapter11Done`, roadmap & goal selesai. Seluruh 11 chapter cerita kini dapat dimainkan. Yang belum: Relationships Chemistry/Squad Members penuh (di luar romansa), Kronik alternatif lanjutan, grimoire bentuk iblis/True Magic/Anti-Sihir yang dapat dimainkan, dan ekonomi lanjutan lain.

## 8. Kontrak data dan save

- Semua field baru adalah field opsional yang diisi nilai default oleh migrasi; field lama tidak dihapus.
- Setiap tahap yang menambah field persisten menaikkan `SAVE_VERSION` (Tahap 4 → v9, dst.) dan memperbarui `validateGameState` + `migrateState` (v1..versi lama → versi baru).
- Key localStorage tidak berubah: `bcktk:autosave`, `bcktk:slot:1..3`, `bcktk:settings`, `bcktk:legacy`.
- Determinisme: semua hasil acak penting memakai `rngState`; `worldEvents` yang dipicu keadaan tidak memakai `Math.random()` langsung.

## 9. Tahapan, kriteria lulus, verifikasi

| Tahap | Isi | Selesai bila |
|---|---|---|
| 4 | Dunia: `WorldState`, `worldTimeline.json`, mesin peristiwa dunia di `endMonth`, panel Kronik Kerajaan, save v9 | Peristiwa dunia bertanggal terpicu dan tercatat (kanon/terjadi/alternatif); migrasi v8→v9; tes hijau |
| 5 | Karakter kanon: `canonCharacters.json`, `canonRelations`, dialog bercabang berefek, panel Relationships diperluas | ≥ 6 karakter; interaksi berefek nyata, tercatat; save v10; tes hijau |
| 6 | Dunia & perjalanan: `world.json`, peta Kingdom, gate, biaya AP/Yul, `Local` per lokasi | 4 kerajaan + ≥ 8 lokasi; lokasi terkunci beralasan; perjalanan mengubah lokasi & menu lokal; mobile aman; save v11; tes hijau |
| 7 | Alternate timeline: flags, faction standings, `worldEvents.json` bercabang, sebab-akibat di Kronik | 1 event bercabang dengan ≥ 2 hasil berbeda, persisten setelah save/load; fallback; tes hijau |
| 8 | Kematian & Legacy: encounter mematikan berperingatan, ringkasan hidup, warisan diperluas, penerus, `deathRisk` | Kematian bisa dicapai, ringkasan tampil, penerus mewarisi subset, save tidak terhapus; save versi terakhir; tes hijau |

Tiap tahap ditutup dengan urutan: `npx tsc -b` → `npx vitest run` → `npm run build` → QA preview 4173 (desktop + 360 px, cek konsol) → commit & push ke `origin/main`. Tidak ada tahap yang menggabungkan dua pilar sekaligus agar drain/kematian tidak pernah aktif tanpa jalan pemulihan.

## 10. Risiko dan mitigasi

- **Save pecah**: field baru selalu opsional + migrasi + tes v1..v_lama → terbaru; tanpa menghapus key.
- **Konten kanon salah**: semua data kanon diberi label sumber & `provisional`; dialog ditulis orisinal; tidak menyalin dialog panjang.
- **Game membengkak di RAM 8 GB**: data JSON dimuat statis, tanpa library baru, animasi ringan.
- **UI sempit di 360 px**: tiap panel baru diuji di 360 px; pakai grid yang ada, tidak ada lebar tetap.
- **Keseimbangan**: efek interaksi/event di data, mudah disetel; semua efek eksplisit & terlihat sebelum dipilih.

## 11. Yang diserahkan ke builder

- Nama field/berkas persis, bentuk tipe TypeScript, dan isi konten tiap JSON (nama karakter, teks dialog, angka efek, tanggal peristiwa).
- Rincian UI: tata letak peta, komponen dialog, filter kronik.
- Urutan commit di dalam satu tahap, daftar kasus uji, dan skema migrasi rinci.
- Apakah `canonRelations` memakai id yang sama dengan `relationships` atau peta terpisah.

---

## Catatan sesi

Pilihan pengguna "A" atas tiga pendekatan (A revisi di basis ada / B proyek baru / C dokumen saja) ditetapkan 26 Des 2026. Dokumen ini belum disetujui sampai pengguna menyatakan setuju.
