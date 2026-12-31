# Desain Gabungan — Kitab Takdirku (mulai Tahap 2)

Tanggal: 24 Desember 2026. Status: menunggu persetujuan sebelum coding.

## 1. Tujuan

Menggabungkan tiga sumber menjadi satu game yang terasa dan terlihat seperti referensi
BitGrimoire (62 screenshot di `D:\Black clover gambaran game`), sambil mempertahankan
semua yang sudah jadi di `D:\Black Clover Game` (Tahap 1, save v1, 83 tes).

| Sumber | Yang diambil |
|---|---|
| `D:\Black Clover Game` (basis) | arsitektur React/TS/Vite/Tailwind + `useReducer`, save v1, karakter/atribut, grimoire & skill, ujian, pasukan, relasi, lineage, Chapter 1, jurnal, audio, codex, hint, codex |
| `D:\Black Clover River` | seni: `PixelPortrait` (potret pixel SVG) + `FantasyWorld` (lanskap low-poly SVG), palet teal/mint/emas, tipografi judul UnifrakturCook + heading pixel |
| `D:\Black Clover Claude` v2 | loop hidup: AP bulanan, aksi berkategori dengan efek deterministik, event kehidupan pilihan ganda, putaran takdir ber-seed (lock/pity), ambisi, log aktivitas |
| 62 screenshot BitGrimoire | layout: tab atas, rail profil kiri (potret + bar Health/Kebahagiaan), panel aksi berkategori di tengah, feed "Kisah Anda" di kanan, jam dunia + kenaikan usia, kartu-kartu gelap beraksen cyan/emas |

Tidak disalin: nama, logo, aset, teks, angka, atau gameplay 1:1 BitGrimoire. Semua teks, ikon,
portrait, ilustrasi, dan angka ditulis ulang secara orisinal. NPC kanon hanya nama; dialog baru;
elemen kanon ditandai `CEK KANON` seperti sebelumnya.

## 2. Shell & tampilan

Desktop (>= 1024 px), grid `[232px rail] [1fr utama] [296px feed]` + top bar 56 px:

- **Top bar**: logo, jam dunia `Tahun 1 · Bulan 1 · Usia 15`, AP `3/3`, Yul, tombol Jurnal, Simpan, Pengaturan, Menu.
- **Rail kiri**: kartu profil (latar `FantasyWorld` + `PixelPortrait` pemain, nama, gelar, usia, bar HP hijau,
  bar Mana biru, Yul), lalu nav berkelompok:
  - Kehidupan: `Life`, `Actions`
  - Karakter: `Character`, `Status`, `Grimoire & Skills`
  - Dunia: `Squad`, `Relationships`, `Local`, `Lineage`, `Journal`, `Goals`
  - Tahap berikutnya (tetap terkunci, ikon gembok, tidak bisa diklik): `Equipment`, `Career`, `Kingdom`, `Market`, `Settings` pindah ke ikon top bar.
- **Main**: panel lebar penuh (bukan modal sempit) untuk tiap menu; tab `Life` = dasbor dirapikan.
- **Feed kanan**: "Kisah Anda" — 8 entri jurnal terbaru + baris aktivitas bulan ini.
- **Mobile (< 1024 px)**: top bar ringkas (logo, jam dunia, AP), bottom nav 5 item
  (Life, Actions, Character, Grimoire, Menu), rail dibuka sebagai drawer dari Menu.

Palet (token baru di `tailwind.config.js`, token lama dipetakan ulang agar komponen lama ikut berubah):

| Peran | Nilai |
|---|---|
| ground | `#08131a`, `#0c1b23`, panel `#10252b`, tepi `#2c5560` |
| struktur | mint `#74e0c4`, teal `#3d9784`, teal-tua `#1b3d42` |
| uang/milestone | emas `#e5bd6b` |
| status | HP `#74d99a`, mana `#76bed7`, bahaya `#e68c9c`, ungu sihir `#bb92dc` |
| teks | utama `#e6efe9`, redup `#9fb4b4` |

Seni: `SceneBackground`/`PixelAvatar` lama diganti komponen dari River (`FantasyWorld`, `PixelPortrait`)
dengan tipe data yang dipetakan dari karakter yang ada (rambut/jubah/warna mata sudah ada di `Character`).
Semua kelas aksesibilitas lama dipertahankan (kontras AA, fokus terlihat, `aria-label`, drawer bisa ditutup).

## 3. Gameplay yang digabung

### 3.1 Actions — loop bulanan (Fase 1, scope yang sudah dipilih)

- Kalender: `tahun` mulai 1, `bulan` 1..12; usia mulai 15. Bulan berjalan dengan "Akhiri Bulan".
- AP: 3 per bulan, reset saat "Akhiri Bulan". 12 bulan = `tahun + 1`, `usia + 1`, entri jurnal.
- **8 aktivitas, 4 kategori** (data `src/data/activities.json`, typed):
  - Latihan: Latihan Fisik, Latihan Sihir
  - Pekerjaan: Bantu Warga, Jaga Kedai
  - Istirahat: Tidur Cukup, Refleksi Diri
  - Belajar: Baca Buku, Latih Mantra
- Hadiah **tetap & terlihat sebelum dipilih** (Yul/stat/EXP). 1 aktivitas = 1 AP, tanpa RNG.
- Klik kartu → efek diterapkan, toast hasil, bar di rail beranimasi, entri jurnal otomatis.
  AP habis → kartu nonaktif dengan label jelas; tombol "Akhiri Bulan" tetap aktif.
- UI: panel `Actions` (tab kategori: Semua/Latihan/Pekerjaan/Istirahat/Belajar; kartu berisi ikon,
  nama, deskripsi, chip hadiah, biaya 1 AP) + kartu ringkas `Aksi Bulan Ini` di tab `Life`
  (bulan, sisa AP, ringkasan 3 aktivitas terakhir, tombol "Buka Aksi").

### 3.2 Denyut kehidupan (Fase 2)

- Tambah `kebahagiaan` (0..100, bar di rail) dan event bulanan: di awal bulan (setelah "Akhiri Bulan")
  satu event pilihan ganda orisinal muncul di tab `Life` (2–3 opsi, efek Yul/stat/relasi/kebahagiaan
  terlihat). Event memakai RNG ber-seed yang sudah ada (`rngState`), deterministik untuk save yang sama.
- Aktivitas Istirahat menaikkan `kebahagiaan`; pekerjaan berat menurunkannya. Nilai kecil membuka
  baris komentar reaksi, bukan hukuman mati.
- Semua event ditulis orisinal; nama kanon bila disebut diberi `CEK KANON` di data.

### 3.3 Putaran Takdir (Fase 3)

- Di layar pembuatan karakter **baru** ditambah tombol opsional "Putar Takdir": satu putaran beranimasi
  mengacak Asal, Sifat, dan Lineage sekaligus, dengan 2 kunci pilihan dan 1 "Putaran Diberkati"
  (minimal hasil Langka) yang dijamin setelah beberapa putaran (pity). Ber-seed, hasil tetap bisa diubah manual.
- Save lama dan alur pembuatan manual tidak berubah.
- Pencapaian kecil (mis. "Bulan Pertama", "Usia 16", "Grimoire 3 Daun") tampil di tab `Goals`.

### 3.4 Tetap terkunci (tidak dianggap fitur)

Semua chapter cerita (Chapter 1–11) dapat dimainkan; tidak ada kartu chapter yang terkunci. `Equipment` (Tahap 13), `Career` dan
`Market` (Tahap 15), serta `Romansa`/keluarga (Tahap 16) sudah aktif. Tidak ada tombol mati atau data palsu.

Tahap 16 menambahkan keluarga pada dua panel yang sudah ada: bagian **Romansa** di panel `Relationships` (8 kandidat
pasangan `src/data/partners.json`, meter Kedekatan/Kepercayaan, tombol Dekati/Resmikan/Menikah) dan bagian **Keluarga**
di panel `Lineage` (input nama anak, tombol lahirkan/latih, pohon keluarga dan total warisan anak). Batasan yang
disengaja: satu pasangan per kehidupan, maksimal 5 anak, satu kunjungan per kandidat per tahun, latihan anak maksimal
5 kali (sekali per tahun). Pasangan dan anak ikut diwariskan ke generasi berikutnya (`LegacyState.partnerName` dan
`LegacyState.children`), dan save naik ke **v17** dengan migrasi yang memberi `romance` kosong plus catatan jurnal
"Catatan Keluarga Baru" pada simpan lama.

Tahap 17 menambah **Rebirth** (`src/game/rebirth.ts`, `src/screens/RebirthScreen.tsx`, fase `rebirth`): setelah epilog
pemain memilih 1 klan (`clans.json`, 6), 1 ras (`races.json`, 5 — bonus + penalti), dan mengundi 1 trait permanen
(`traits.json`, 8, bobot kelangkaan). Semua bonus digabung **aditif** dengan warisan lama lewat `legacyTotalEffects()`
(tidak ada kunci stat yang saling menimpa), menumpuk lintas rebirth tanpa batas, dan diterapkan ke statistik awal generasi
baru. Klan/ras mengikuti pilihan terakhir; trait menumpuk. Rebirth dapat dilewati.

Tahap 18 menambah **Upacara Takdir** (save tetap v18, murni UI + logika lokal): layar penuh spin sebelum formulir Buat
Karakter mengundi **Grimoire** (atribut berbobot), **Sifat** (nature berbobot), dan **Asal Keluarga** (seragam) dengan
**5 putaran + 1 per rebirth**, kunci per slot, animasi putar, dan reveal kelangkaan. Setelah putaran, hasil diterapkan ke
formulir; pemain bisa Terima Takdir, Pilih Manual, atau membuka Upacara lagi dari panel samping selama putaran tersisa.
Logika murni di `src/game/destiny.ts` (`destinySpins`, `canSpin`, `rollDestinyPiece`, `rollDestiny`, `destinySummary`,
`destinyRarity`).

Tahap 19 menambah **Ringkasan "Tahun telah berlalu" + reveal Naik Level** (save tetap v18): `GameContext` mendeteksi
pergantian tahun di fase dashboard (`isYearRollover`) lalu menyusun `buildYearRecap(before, after)` dari `src/game/recap.ts`
dan menampilkannya lewat `src/components/YearRecapModal.tsx` (usia lama → baru, Lv lama → baru, chip `+N Poin Atribut` /
`+N Poin Skill` per level-up, promosi pangkat, chip perubahan statistik naik/turun, catatan jurnal baru, tombol Buka Jurnal
dan Lanjutkan Perjalanan; Esc menutup).

Tahap 20 menambah **COMING UP** (`src/game/comingUp.ts`, `src/components/ComingUpPanel.tsx`): milestone terdekat (pangkat,
level, keluarga, karier, warisan usia 60) dengan bilah progres dan pintasan panel; tampil sebagai panel menu samping dan
kartu ringkas di dasbor.

Tahap 21 menambah **Peluang Takdir** (`src/game/odds.ts`, `src/components/OddsScreen.tsx`): layar penuh tabel peluang
Grimoire/Sifat/Asal Keluarga dengan tab slot, tab kelangkaan + total persen, dibuka dari Upacara Takdir dan Buat Karakter.

Tahap 22 menjadikan **Tindakan Tahun Ini** di dasbor bertab (`src/components/QuickActions.tsx`): tab kategori aktivitas dan
kartu aktivitas yang langsung menjalankan alur Timing + `DO_ACTIVITY` dari dasbor.

Tahap 23 menambah **Mode Sandbox** (`src/game/sandbox.ts`, `src/components/SandboxModal.tsx`): dari beranda, atur nama,
atribut, sifat, asal, usia, level, pangkat, Yul lalu langsung mulai di dasbor. Simpanan otomatis Sandbox memakai kunci
terpisah `bcktk:sandbox` (tidak menimpa `bcktk:autosave` maupun `bcktk:legacy`), dengan tombol "Lanjutkan Sandbox" di beranda.

Tahap 24 menambah **musik latar** sintetis Web Audio API (`src/game/bgm.ts`): pola ambient 16 detik (pad akor + melodi
pentatonik), sakelar "Musik latar" di Pengaturan (`Settings.music`, bawaan aktif, mengikuti sakelar Efek suara). Save tetap
v18 saat itu; pengaturan lama dimigrasi dengan `music: true`.

Tahap 25 menambah **Property** (`src/game/property.ts`, `src/components/PropertyPanel.tsx`, `src/data/properties.json`,
save **v19**): 5 properti dibeli dengan Yul lewat `BUY_PROPERTY`, memberi reputasi sekali dan (setiap `Akhiri Tahun`)
pendapatan sewa + kebahagiaan; `SELL_PROPERTY` menjual kembali seharga 70% harga beli. Save v1–v18 dimigrasi otomatis ke
v19 dengan `actions.properties: []`.

Tahap 26 menambah **Chapter 2 — Misi Pertama** (`src/data/chapter2.json`, `src/game/chapter2.ts`, save **v20**): setelah
punya pasukan, kartu Chapter 2 di dasbor memulai cerita 5 adegan (`c2s1`–`c2s5`) lewat aksi `START_CHAPTER2`
(`phase: 'story'`, `story.chapter: 2`). Tiap adegan punya 3 pilihan dengan `efekStat`, `flag`, dan jurnal Keputusan; adegan
terakhir memakai `onComplete: 'dashboard'` sehingga `STORY_CONTINUE` kembali ke dasbor dengan hadiah sekali saja
(`CHAPTER2_REWARD`: Reputasi +6, EXP +60, Yul +150; `CHAPTER2_CLOVERS`: 3 Clover; +1 `missionsDone`), flag `chapter2Done`,
jurnal Pencapaian "Misi Pertama Selesai", goal dan roadmap Chapter 2 selesai, dan tidak bisa diulang. `SceneTrigger`
mendapat nilai `'dashboard'`. Save v1–v19 dimigrasi otomatis ke v20 dengan `story.chapter: 1` + jurnal "Chapter 2 Tersedia".

Tahap 27 menambah **Chapter 3 — Dungeon** (`src/data/chapter3.json`, `src/game/chapter3.ts`, save **v21**): setelah
Chapter 2 selesai, kartu Chapter 3 di dasbor memulai cerita 5 adegan (`c3s1`–`c3s5`) lewat aksi `START_CHAPTER3`
(`phase: 'story'`, `story.chapter: 3`). Tiap adegan punya 3 pilihan dengan `efekStat`, `flag` (`c3_*`), dan jurnal
Keputusan; adegan terakhir memakai `onComplete: 'dashboard'` sehingga `STORY_CONTINUE` kembali ke dasbor dengan hadiah
sekali saja (`CHAPTER3_REWARD`: Reputasi +8, EXP +90, Yul +250; `CHAPTER3_CLOVERS`: 4 Clover; +1 `missionsDone`), flag
`chapter3Done`, jurnal Pencapaian "Eksplorasi Dungeon Selesai", goal dan roadmap Chapter 3 selesai, dan tidak bisa diulang.
Save v1–v20 dimigrasi otomatis ke v21 dengan `story.chapter` 1–3 (chapter 2/3 dipertahankan) + jurnal "Chapter 3 Tersedia".

Tahap 28 menambah **Chapter 4 — Serangan Ibu Kota** (`src/data/chapter4.json`, `src/game/chapter4.ts`, save **v22**): setelah
Chapter 3 selesai, kartu Chapter 4 di dasbor memulai cerita 5 adegan (`c4s1`–`c4s5`) lewat aksi `START_CHAPTER4`
(`phase: 'story'`, `story.chapter: 4`). Tiap adegan punya 3 pilihan dengan `efekStat`, `flag` (`c4_*`), dan jurnal
Keputusan; adegan terakhir memakai `onComplete: 'dashboard'` sehingga `STORY_CONTINUE` kembali ke dasbor dengan hadiah
sekali saja (`CHAPTER4_REWARD`: Reputasi +10, EXP +120, Yul +350; `CHAPTER4_CLOVERS`: 5 Clover; +1 `missionsDone`), flag
`chapter4Done`, jurnal Pencapaian "Serangan Ibu Kota Digagalkan", goal dan roadmap Chapter 4 selesai, dan tidak bisa diulang.
Save v1–v21 dimigrasi otomatis ke v22 dengan `story.chapter` 1–4 (chapter 2–4 dipertahankan) + jurnal "Chapter 4 Tersedia".

Tahap 29 menambah **Chapter 5 — Kuil Bawah Laut** (`src/data/chapter5.json`, `src/game/chapter5.ts`, save **v23**): setelah
Chapter 4 selesai, kartu Chapter 5 di dasbor memulai cerita 5 adegan (`c5s1`–`c5s5`) lewat aksi `START_CHAPTER5`
(`phase: 'story'`, `story.chapter: 5`). Tiap adegan punya 3 pilihan dengan `efekStat`, `flag` (`c5_*`), dan jurnal
Keputusan; adegan terakhir memakai `onComplete: 'dashboard'` sehingga `STORY_CONTINUE` kembali ke dasbor dengan hadiah
sekali saja (`CHAPTER5_REWARD`: Reputasi +12, EXP +150, Yul +420; `CHAPTER5_CLOVERS`: 6 Clover; +1 `missionsDone`), flag
`chapter5Done`, jurnal Pencapaian "Kuil Bawah Laut Tersegel", goal dan roadmap Chapter 5 selesai, dan tidak bisa diulang.
Save v1–v22 dimigrasi otomatis ke v23 dengan `story.chapter` 1–5 (chapter 2–5 dipertahankan) + jurnal "Chapter 5 Tersedia".

Tahap 30 menambah **Chapter 6 — Hutan Penyihir** (`src/data/chapter6.json`, `src/game/chapter6.ts`, save **v24**): setelah
Chapter 5 selesai, kartu Chapter 6 di dasbor memulai cerita 5 adegan (`c6s1`–`c6s5`) lewat aksi `START_CHAPTER6`
(`phase: 'story'`, `story.chapter: 6`). Tiap adegan punya 3 pilihan dengan `efekStat`, `flag` (`c6_*`), dan jurnal
Keputusan; adegan terakhir memakai `onComplete: 'dashboard'` sehingga `STORY_CONTINUE` kembali ke dasbor dengan hadiah
sekali saja (`CHAPTER6_REWARD`: Reputasi +14, EXP +170, Yul +480; `CHAPTER6_CLOVERS`: 7 Clover; +1 `missionsDone`), flag
`chapter6Done`, jurnal Pencapaian "Hutan Penyihir Ditembus", goal dan roadmap Chapter 6 selesai, dan tidak bisa diulang.
Save v1–v23 dimigrasi otomatis ke v24 dengan `story.chapter` 1–6 (chapter 2–6 dipertahankan) + jurnal "Chapter 6 Tersedia".

Tahap 31 menambah **Chapter 7 — Royal Knights** (`src/data/chapter7.json`, `src/game/chapter7.ts`, save **v25**): setelah
Chapter 6 selesai, kartu Chapter 7 di dasbor memulai cerita 5 adegan (`c7s1`–`c7s5`) lewat aksi `START_CHAPTER7`
(`phase: 'story'`, `story.chapter: 7`). Tiap adegan punya 3 pilihan dengan `efekStat`, `flag` (`c7_*`), dan jurnal
Keputusan; adegan terakhir memakai `onComplete: 'dashboard'` sehingga `STORY_CONTINUE` kembali ke dasbor dengan hadiah
sekali saja (`CHAPTER7_REWARD`: Reputasi +16, EXP +190, Yul +540; `CHAPTER7_CLOVERS`: 8 Clover; +1 `missionsDone`), flag
`chapter7Done`, jurnal Pencapaian "Royal Knights Terbentuk", goal dan roadmap Chapter 7 selesai, dan tidak bisa diulang.
Save v1–v24 dimigrasi otomatis ke v25 dengan `story.chapter` 1–7 (chapter 2–7 dipertahankan) + jurnal "Chapter 7 Tersedia".

Tahap 32 menambah **Chapter 8 — Reinkarnasi Elf** (`src/data/chapter8.json`, `src/game/chapter8.ts`, save **v26**): setelah
Chapter 7 selesai, kartu Chapter 8 di dasbor memulai cerita 5 adegan (`c8s1`–`c8s5`) lewat aksi `START_CHAPTER8`
(`phase: 'story'`, `story.chapter: 8`). Tiap adegan punya 3 pilihan dengan `efekStat`, `flag` (`c8_*`), dan jurnal
Keputusan; adegan terakhir memakai `onComplete: 'dashboard'` sehingga `STORY_CONTINUE` kembali ke dasbor dengan hadiah
sekali saja (`CHAPTER8_REWARD`: Reputasi +18, EXP +210, Yul +600; `CHAPTER8_CLOVERS`: 9 Clover; +1 `missionsDone`), flag
`chapter8Done`, jurnal Pencapaian "Reinkarnasi Elf Berakhir", goal dan roadmap Chapter 8 selesai, dan tidak bisa diulang.
Save v1–v25 dimigrasi otomatis ke v26 dengan `story.chapter` 1–8 (chapter 2–8 dipertahankan) + jurnal "Chapter 8 Tersedia".

Tahap 33 menambah **Chapter 9 — Heart Kingdom** (`src/data/chapter9.json`, `src/game/chapter9.ts`, save **v27**): setelah
Chapter 8 selesai, kartu Chapter 9 di dasbor memulai cerita 5 adegan (`c9s1`–`c9s5`) lewat aksi `START_CHAPTER9`
(`phase: 'story'`, `story.chapter: 9`). Tiap adegan punya 3 pilihan dengan `efekStat`, `flag` (`c9_*`), dan jurnal
Keputusan; adegan terakhir memakai `onComplete: 'dashboard'` sehingga `STORY_CONTINUE` kembali ke dasbor dengan hadiah
sekali saja (`CHAPTER9_REWARD`: Reputasi +20, EXP +230, Yul +660; `CHAPTER9_CLOVERS`: 10 Clover; +1 `missionsDone`), flag
`chapter9Done`, jurnal Pencapaian "Heart Kingdom Terlindungi", goal dan roadmap Chapter 9 selesai, dan tidak bisa diulang.
Save v1–v26 dimigrasi otomatis ke v27 dengan `story.chapter` 1–9 (chapter 2–9 dipertahankan) + jurnal "Chapter 9 Tersedia".

Tahap 34 menambah **Chapter 10 — Spade Kingdom** (`src/data/chapter10.json`, `src/game/chapter10.ts`, save **v28**): setelah
Chapter 9 selesai, kartu Chapter 10 di dasbor memulai cerita 5 adegan (`c10s1`–`c10s5`) lewat aksi `START_CHAPTER10`
(`phase: 'story'`, `story.chapter: 10`). Tiap adegan punya 3 pilihan dengan `efekStat`, `flag` (`c10_*`), dan jurnal
Keputusan; adegan terakhir memakai `onComplete: 'dashboard'` sehingga `STORY_CONTINUE` kembali ke dasbor dengan hadiah
sekali saja (`CHAPTER10_REWARD`: Reputasi +22, EXP +250, Yul +720; `CHAPTER10_CLOVERS`: 11 Clover; +1 `missionsDone`), flag
`chapter10Done`, jurnal Pencapaian "Operasi Spade Berhasil", goal dan roadmap Chapter 10 selesai, dan tidak bisa diulang.
Save v1–v27 dimigrasi otomatis ke v28 dengan `story.chapter` 1–10 (chapter 2–10 dipertahankan) + jurnal "Chapter 10 Tersedia".

Tahap 35 menambah **Chapter 11 — Takdir Terakhir** (`src/data/chapter11.json`, `src/game/chapter11.ts`, save **v29**): setelah
Chapter 10 selesai, kartu Chapter 11 di dasbor memulai cerita 5 adegan (`c11s1`–`c11s5`) lewat aksi `START_CHAPTER11`
(`phase: 'story'`, `story.chapter: 11`). Tiap adegan punya 3 pilihan dengan `efekStat`, `flag` (`c11_*`), dan jurnal
Keputusan; adegan terakhir memakai `onComplete: 'dashboard'` sehingga `STORY_CONTINUE` kembali ke dasbor dengan hadiah
sekali saja (`CHAPTER11_REWARD`: Reputasi +24, EXP +270, Yul +780; `CHAPTER11_CLOVERS`: 12 Clover; +1 `missionsDone`), flag
`chapter11Done`, jurnal Pencapaian "Takdir Terakhir Dituntaskan", goal dan roadmap Chapter 11 selesai, dan tidak bisa diulang.
Save v1–v28 dimigrasi otomatis ke v29 dengan `story.chapter` 1–11 (chapter 2–11 dipertahankan) + jurnal "Chapter 11 Tersedia".

Tahap 36 menambah **Party & Roh Iblis** (`src/data/partyCompanions.json` 14 rekan, `src/data/spirits.json` 6 roh/iblis,
`src/game/party.ts`, panel `src/components/PartyPanel.tsx`, save **v30**): pemain memilih satu rekan aktif (rekan kanon
terbuka lewat pertemuan + ambang `minTrust`/`minAffinity` di `canonRelations`; rekan pasukan lewat `squad` + `minRank`) dan
mengikat kontrak roh/iblis yang flag chapternya aktif (`chapter3Done`–`chapter10Done`). Rekan aktif + roh aktif memberi
`PartyBonus` (maxHp, maxMana, magicPower, defense, speed, luck) yang diteruskan ke `startBattle` → `makePlayerCombatant`
(duel ujian & misi mematikan), serta `BattleAssist[]` di `BattleState.assists` (masing-masing sekali pakai per pertarungan:
`strike` damage berbasis Magic Power, `heal` % Max HP, `buff` Serang Naik + mana, `guard` Tahan Naik + bertahan + heal).
Aksi `PARTY_SET_COMPANION`, `SPIRIT_CONTRACT`, `SPIRIT_SET_ACTIVE`; tombol bantuan tampil di menu aksi `BattleScreen`.
Save v1–v29 dimigrasi otomatis ke v30 dengan `party` kosong (`companion: null, spirits: [], activeSpirit: null`) + jurnal
"Rekan & Roh Iblis Tersedia".

Tahap 37 melengkapi **Relationships** (`src/data/chemistry.json` 12 pasangan, `src/game/relationships.ts`, seksi baru di
`src/components/RelationshipsPanel.tsx`, save **v31**): chemistry aktif bila salah satu karakternya dikenal
(`canonRelations[id].met` atau pernah berlatih sebagai anggota pasukan) dan bonusnya digabung dengan `partyBonus` melalui
`totalBattleBonus` ke `startBattle` (duel ujian & misi mematikan). Anggota tiap pasukan di `src/data/squads.json` kini punya
`id`; pemain dengan pasukan bisa memanggil `trainWithMember` (aksi `TRAIN_SQUAD_MEMBER`, 1 AP, sekali per tahun per anggota,
maksimal 5 sesi) yang menaikkan tingkat ikatan (Rekan Latihan → Kawan Dekat → Satu Jiwa) dan memberi bonus Max HP +5,
Defense +1, Luck +1 per tingkat, tercatat di jurnal `yang: 'Relasi'`. Save v1–v30 dimigrasi otomatis ke v31 dengan
`squadBonds` kosong + jurnal "Chemistry & Squad Members Tersedia".

Tahap 38 memperluas **Kronik alternatif** (save **v32**): `worldEvents.json` kini memuat 8 peristiwa bercabang, termasuk
6 peristiwa baru berantai yang dipicu flag pilihan (`pemicuFlag`) — Balas Budi Hutan Penyihir (`hutanAlternatif`) →
Jalur Latihan Resmi (`hutanLatihan`), Sidang Raja Baru (`reformasiClover`), ditambah peristiwa kalender Mimbar Pemilihan
Kepala Kerajaan (tahun 4), Legiun Diamond Menyerang Perbatasan (tahun 5), dan Bisikan dari Kegelapan (tahun 6). Pilihan
tersimpan di `world.branchChoices`; helper `takenAlternativePaths` dan `alternativeBranchStats` di
`src/game/worldEvents.ts` dipakai seksi **Jalur Alternatif** di `ChroniclePanel`. Save v1–v31 dimigrasi otomatis ke v32
dengan `branchChoices` kosong + jurnal "Kronik Alternatif Lanjutan".

Tahap 39 membuat **grimoire khusus** dapat dimainkan (save **v33**): 14 entri `SPECIAL_GRIMOIRES` (Anti-Sihir, 5 bentuk iblis,
8 bentuk True Magic) diperoleh lewat Ritual Grimoire Khusus setelah grimoire terbuka dan syarat level, pangkat, statistik, Yul,
serta AP terpenuhi — tanpa undian. Jenis baru `iblis`, `sejati`, `anti-sihir` di `GRIMOIRE_JENIS_INFO` memberi bonus tempur nyata
(Magic Power, Max Mana, Defense, Luck, EXP). Logika murni `src/game/specialGrimoires.ts`, aksi `SPECIAL_GRIMOIRE_RITUAL`, state
`grimoire.specialId`; save v1–v32 dimigrasi otomatis ke v33 dengan jurnal "Grimoire Khusus Tersedia".

Tahap 40 menambah **ekonomi lanjutan** (save **v34**): (1) **Usaha** — `businesses.json` berisi 5 usaha dengan syarat level &
reputasi, memberi pendapatan bersih (pendapatan kotor dikurangi biaya operasional) dan kebahagiaan tiap Akhiri Tahun, dijual
kembali 60% harga beli (`src/game/business.ts`); (2) **Pasar Lanjutan** — `tradeGoods.json` berisi 5 komoditas yang dibeli di
kota sumber dengan kuota tahunan lalu dijual untung di kota tujuan (`src/game/trade.ts`). Panel Property mendapat seksi Usaha &
Bisnis; panel Market memiliki tab Pasar Lokal / Pasar Lanjutan. State baru `actions.businesses`, `actions.tradeStock`,
`actions.tradeBought`; aksi `BUY_BUSINESS`, `SELL_BUSINESS`, `BUY_TRADE_GOOD`, `SELL_TRADE_GOOD`; save v1–v33 dimigrasi otomatis
ke v34 dengan jurnal "Usaha & Pasar Lanjutan Tersedia".

## 4. Kontrak data & save

- `SAVE_VERSION = 34` (Tahap 40). Sejak Tahap 9 kalender bersifat **tahunan**: `month` selalu 1, `apMax` 12, satu
  giliran = satu tahun (`Akhiri Tahun`), dan `Actions` memakai 12 AP per tahun.
  ```ts
  interface ActionState {
    year: number;        // mulai 1
    month: number;       // selalu 1 (kalender tahunan)
    ap: number;          // 0..apMax
    apMax: number;       // 12
    careerId: string | null;          // v16
    careerOvertimeYear: number | null; // v16
    marketBought: Record<string, number>; // v16
    properties: string[]; // v19 (Tahap 25): id properti yang dimiliki
    businesses: string[]; // v34 (Tahap 40): id usaha yang dimiliki
    tradeStock: Record<string, number>; // v34: stok komoditas dagang
    tradeBought: Record<string, number>; // v34: pembelian komoditas tahun berjalan
    // + luka, misi, kode, takdir, perlengkapan, dsb. dari tahap sebelumnya
  }

  interface RomanceState {           // v17 (Tahap 16)
    partnerId: string | null;
    partnerSince: number | null;
    marriedYear: number | null;
    courtship: Record<string, { affinity: number; trust: number; met: boolean; lastYear: number | null }>;
    children: { id: string; name: string; bornYear: number; bonus: { maxHp: number; maxMana: number; magicPower: number; luck: number }; warisan: string; latihan: number; latihanTahun: number | null; sifat: string }[];
  }

  interface LegacyState {            // field v18 (Tahap 17)
    rebirths?: number;               // jumlah rebirth yang sudah dijalani
    clanId?: string | null;          // klan terpilih terakhir
    raceId?: string | null;          // ras terpilih terakhir
    traits?: string[];               // trait permanen yang menumpuk
  }

  interface PartyState {                                  // v30 (Tahap 36)
    companion: string | null;       // id PartyCompanionDef (partyCompanions.json)
    spirits: string[];              // id SpiritDef yang sudah dikontrak (spirits.json)
    activeSpirit: string | null;    // id roh/iblis yang menemani bertarung
  }

  interface SquadBond {                                   // v31 (Tahap 37)
    sesi: number;                   // 0..5 sesi latihan bersama anggota pasukan
    lastYear?: number;              // tahun terakhir berlatih (sekali per tahun)
  }
  // GameState.squadBonds: Record<memberId, SquadBond> simpan di save v31.

  // WorldState.branchChoices: Record<eventId, choiceIndex> simpan di save v32 (Tahap 38).

  interface BattleAssist {                                // BattleState.assists (opsional)
    id: string;                     // "companion:<id>" | "spirit:<id>"
    source: 'companion' | 'spirit';
    name: string;
    kind: 'strike' | 'heal' | 'buff' | 'guard';
    power: number;
    used: boolean;
  }

  interface StoryState {                                  // chapter v29 (Tahap 35)
    chapter: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11;  // 1 = Awal Takdir, 2 = Misi Pertama, 3 = Dungeon, 4 = Serangan Ibu Kota, 5 = Kuil Bawah Laut, 6 = Hutan Penyihir, 7 = Royal Knights, 8 = Reinkarnasi Elf, 9 = Heart Kingdom, 10 = Spade Kingdom, 11 = Takdir Terakhir
    sceneIndex: number;
    revealed: number;
    chosenIndex: number | null;
  }
  ```
- `src/game/actions.ts`: logika murni `createActionState()`, `doActivity()`, `endYear()` (reset AP tahunan, naikkan usia,
  gaji karier, pemulihan vitalitas, peristiwa tahunan), validasi id.
- `migrateState(raw, fromVersion)`: setiap versi lama 1–29 dinormalkan ke v30 tanpa menghapus data lama. v13→v14 memaksa
  kalender tahunan; v14→v16 menambah perlengkapan/karier/pasar; **v16→v17** memberi `romance` kosong dan menambah jurnal
  "Catatan Keluarga Baru"; **v17→v18** mengisi field rebirth default dan menambah jurnal "Rebirth Keluarga Tersedia";
  **v18→v19** mengisi `actions.properties: []` (id asing dibuang) dan menambah jurnal "Properti Tersedia"; **v19→v20**
  mengisi `story.chapter: 1` dan menambah jurnal "Chapter 2 Tersedia"; **v20→v21** mempertahankan `story.chapter` (1–3) dan
  menambah jurnal "Chapter 3 Tersedia"; **v21→v22** mempertahankan `story.chapter` (1–4) dan menambah jurnal "Chapter 4 Tersedia";
  **v22→v23** mempertahankan `story.chapter` (1–5) dan menambah jurnal "Chapter 5 Tersedia"; **v23→v24** mempertahankan
  `story.chapter` (1–6) dan menambah jurnal "Chapter 6 Tersedia"; **v24→v25** mempertahankan `story.chapter` (1–7) dan
  menambah jurnal "Chapter 7 Tersedia"; **v25→v26** mempertahankan `story.chapter` (1–8) dan menambah jurnal
  "Chapter 8 Tersedia"; **v26→v27** mempertahankan `story.chapter` (1–9) dan menambah jurnal "Chapter 9 Tersedia";
  **v27→v28** mempertahankan `story.chapter` (1–10) dan menambah jurnal "Chapter 10 Tersedia"; **v28→v29** mempertahankan
  `story.chapter` (1–11) dan menambah jurnal "Chapter 11 Tersedia"; **v29→v30** memberi `party` kosong
  (`companion: null, spirits: [], activeSpirit: null`, id asing dibersihkan) dan menambah jurnal "Rekan & Roh Iblis Tersedia".
  `parseSave` menerima v1–v29 (dimigrasi) dan v30; versi > 30 ditolak; `party.companion`, `party.spirits`, `party.activeSpirit`
  divalidasi terhadap data rekan/roh, `battle.assists` opsional tetapi tervalidasi bila ada; `story.chapter` selain
  1/2/3/4/5/6/7/8/9/10/11 ditolak.
- Semua key localStorage dipertahankan: `bcktk:autosave`, `bcktk:slot:1..3`, `bcktk:settings`.
- Save `kitab-takdirku-Aria (1).json` (v1) wajib bisa diimpor, tampil normal, dan langsung bisa dipakai Actions.

## 5. Fase & batas selesai

| Fase | Isi | Selesai bila |
|---|---|---|
| 1 | Shell visual baru (teal/gold + River art + rail/top bar/feed/mobile nav) dan Actions lengkap (kalender, AP, 8 aktivitas, panel, kartu dasbor, save v2 + migrasi v1) | `npx tsc -b`, `npm test -- --reporter=dot`, `npm run build` exit 0; Aria v1 terimpor; 1 aktivitas & 1 "Akhiri Bulan" dan 12 bulan → usia +1 berjalan di browser; desktop + mobile dicek; dokumen diperbarui |
| 2 | Kebahagiaan + event bulanan pilihan + reaksi | Tes logika & save; main di browser |
| 3 | Putaran Takdir di pembuatan karakter + pencapaian di Goals | Tes logika & browser; save v1 tetap aman |

Fase 2 dan 3 dikerjakan setelah Fase 1 lulus, dengan persetujuan terpisah bila ada perubahan
kontrak save.

## 6. Berkas utama yang disentuh (Fase 1)

- `src/App.tsx` — shell baru, HubKey -> tampilan panel penuh, state tab.
- `src/components/` — `Sidebar`, `TopBar`, `HubPanels`, `SceneBackground`/`PixelAvatar` pengganti,
  komponen baru `ActionsPanel`, `ActionCard`, `WorldFeed`, `MobileNav`.
- `src/screens/DashboardScreen.tsx` — kartu ringkas Aksi + penyederhanaan.
- `src/game/actions.ts` (baru), `src/game/reducer.ts`, `src/game/save.ts`, `src/types/game.ts`.
- `src/data/activities.json` (baru), `src/data/index.ts`.
- `tailwind.config.js`, `src/index.css`, `index.html` (font sudah ada di River / publik).
- Tes: `src/game/actions.test.ts` (baru), `save.test.ts`, `reducer.test.ts`, `logic.test.ts`.
- Dokumen: `README.md`, `docs/DESAIN-GABUNGAN.md`, laporan singkat hasil Fase 1.

## 7. Risiko & keputusan yang diambil

- Restyle menyeluruh menyentuh banyak kelas warna; token lama dipetakan ulang supaya komponen
  yang tidak disentuh ikut berubah tanpa edit massal.
- Mengganti komponen art ke milik River harus mempertahankan tipe `Character` yang ada; bila
  field warna tidak cocok, dibuat fungsi pemetaan di `src/game/presentation.ts`.
- Migrasi save: v1 tetap sumber kebenaran bentuk data; field baru hanya `actions`.

## 8. Revisi v0.4 — Tahap 4 (Kronik Kerajaan & timeline paralel)

Desain lengkap: `docs/superpowers/specs/2026-12-26-revisi-bitgrimoire-overhaul-design.md` (disetujui pengguna 26 Des 2026,
dikerjakan bertahap Tahap 4–8). Tahap 4 selesai:

- **Save v9**: `GameState.world: WorldState { locationId, chronicle, flags, factionStandings, firedWorldEvents }`.
  v1–v8 dimigrasi otomatis (v8 mendapat dunia default); `world` rusak ditolak validasi (`src/game/save.ts`).
- **Data**: `src/data/worldTimeline.json` (`WORLD_TIMELINE`) — peristiwa bertanggal era Asta/Yuno; kanon `[BC]`, usulan `[USULAN]`.
- **Mesin murni** `src/game/world.ts`: `advanceWorld(state, timeline?)` dipanggil `endMonth` setelah bulan maju, tanpa
  menduplikasi peristiwa yang sudah tercatat; `chronicleForDisplay` mengurutkan terbaru lebih dulu + filter jenis.
- **UI**: `ChroniclePanel` (judul "Kronik Kerajaan", filter Semua/Kanon/Terjadi/Alternatif, catatan kaki arti jenis) lewat
  `Sidebar` ("Kisah Anda"), `HubPanels`, dan whitelist `HubKey` di `App.tsx`; tes `world.test.ts`, `save.test.ts`,
  `actions.test.ts`, `ChroniclePanel.test.tsx`.
- **Responsif 360 px**: `TopBar` menyembunyikan pill Yul dan tombol jurnal di < 640 px (kalender tetap membuka jurnal).

## 9. Revisi v0.4 — Tahap 5 (relasi karakter kanon)

Tahap 5 selesai:

- **Save v10**: `GameState.canonRelations: Record<string, CanonRelation>`; v1–v9 dimigrasi otomatis (v9 mendapat objek kosong),
  entri relasi rusak ditolak `validateCanonRelations` (`src/game/save.ts`).
- **Data**: `src/data/canonCharacters.json` — 7 karakter kanon, sumber `[BC]`, `provisional: true`, jadwal bulan, aturan
  suka/tidak suka per tag sifat/asal, dan pohon dialog node `next`. Misi baru `latihan-bersama-asta` dengan
  `MissionDef.syaratFlag` / `syaratPesan`.
- **Mesin murni** `src/game/canon.ts`: `CanonRelation.answered`/`reached` menyimpan id node. Node akar butuh
  `canonLockReason === null`, berbiaya 1 AP, dan mereset riwayat percakapan; node lanjutan gratis, hanya pada bulan yang
  sama, harus `reachableByNext`, sudah ada di `reached`, dan hanya sekali. `canonResumeNodeId`/`canonDialogEntry`
  memulihkan sesi yang belum selesai; `choiceLockReason(state, rel, choice)` memakai `syarat.label` untuk alasan kunci.
- **Efek**: `affinity`/`trust` clamp −100..100, reputasi lewat `applyEffects`, `flags`, `akses_<id>`, barang lewat
  `applyShopItemEffect` (diekstrak dari `shop.ts`), `world.flags`, Kronik `jenis: 'alternatif'` (id
  `canon-<char>-<node>-<idx>`, tidak duplikat), dan Jurnal `yang: 'Relasi'`.
- **UI**: `RelationshipsPanel` (badge sikap, meter affinity/trust, jadwal + sumber, alasan terkunci, dialog bercabang dengan
  ringkasan efek dan tombol Lanjut/Selesai, bagian "Relasi Peristiwa") di grup "Kisah Anda"; tes `canon.test.ts` (17),
  `RelationshipsPanel.test.tsx` (8), `save.test.ts` diperluas.
