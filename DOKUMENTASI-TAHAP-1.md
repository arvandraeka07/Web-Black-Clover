# Dokumentasi Tahap 1 — Black Clover: Kitab Takdirku

Status: **Tahap 1 selesai dan terverifikasi** (typecheck, 83 tes unit, build produksi, uji alur penuh di browser).
Tahap 2–11 belum dikerjakan dan tidak ditampilkan sebagai fitur yang bisa dimainkan.

> **Revisi konten (permintaan pengguna):** daftar sifat, grimoire, dan garis keturunan diperluas mengikuti gambar referensi
> di `D:\Black clover gambaran game`, ditambah grimoire kanon anime/manga dari kategori resmi *Magic Attributes* Black
> Clover Wiki. Rincian lengkap ada di **bagian 11**; beberapa angka di bagian 4–10 sudah disesuaikan dengan revisi ini.

---

## 1. Cara instalasi & menjalankan

```powershell
cd "D:\Black Clover Game"
npm install
npm run dev        # buka http://localhost:5173
npm run build      # tsc -b && vite build  -> dist/
npm run preview    # menyajikan dist/
npm test           # Vitest, 4 berkas, 83 tes
node scripts/generate-content.mjs   # opsional: bangkitkan ulang JSON konten
```

Prasyarat: Node.js 20+ (diuji Node `v26.15.0`, npm `11.21.3`).

---

## 2. Struktur folder

```text
D:\Black Clover Game\
├─ index.html                  HTML akar (font Google, meta, #root)
├─ package.json                Skrip & dependensi (React 18, Vite 6, Vitest 2, TS 5.6, Tailwind 3)
├─ vite.config.ts              Konfigurasi Vite + plugin React
├─ vitest.config.ts            Konfigurasi Vitest (environment node)
├─ tsconfig.json / .app.json / .node.json   TypeScript strict, noUnusedLocals/Parameters
├─ tailwind.config.js          Palet dark fantasy, font, keyframes animasi
├─ postcss.config.js           Tailwind + autoprefixer
├─ public/favicon.svg          Favicon semanggi orisinal
├─ scripts/generate-content.mjs Generator konten JSON (95 atribut, bagan elemen, 27 sifat, 34 garis keturunan)
├─ README.md                   Instalasi, menjalankan, ringkasan
├─ DOKUMENTASI-TAHAP-1.md      Dokumen ini
└─ src/
   ├─ main.tsx                 Titik masuk React (GameProvider + App)
   ├─ App.tsx                  Kerangka: beranda / buat karakter / top bar + sidebar + tengah + profil + modal
   ├─ index.css                Tailwind + kelas komponen (.panel, .btn-*, .choice-card, .vn-box, .parchment, animasi, reduced motion)
   ├─ types/game.ts            Seluruh tipe data game (GameState, Character, BattleState, ExamState, dst.)
   ├─ data/                    Konten JSON bertipe + getter (index.ts)
   ├─ game/                    Logika game murni (tanpa React) + tes Vitest
   ├─ state/GameContext.tsx    useReducer akar, autosave, pengaturan, audio, aksi start/continue/load/exit
   ├─ components/              Komponen UI yang dipakai ulang
   └─ screens/                 Layar per fase permainan
```

---

## 3. Penjelasan singkat tiap file

### 3.1 Konfigurasi

| File | Isi |
|---|---|
| `index.html` | Judul, meta deskripsi Bahasa Indonesia, font UnifrakturCook (judul) + Inter (isi), `#root`. |
| `package.json` | Skrip `dev`, `build`, `preview`, `test`, `test:watch`; React 18.3.1, Vite 6, Vitest 2.1.8, TypeScript ~5.6.3, Tailwind 3.4.17. |
| `vite.config.ts` / `vitest.config.ts` | Plugin React; tes berjalan di environment node (logika murni). |
| `tailwind.config.js` | Warna (`night`, `abyss`, `plum`, `grape`, `amethyst`, `magenta`, `rose`, `silver`, `steel`, `gold`, `parchment`, `ink`, `blood`), `font-display`/`font-body`, keyframes `floatUp`, `smoke`, `flicker`, `shimmer`, `pageOpen`, `riseIn`, `pulseRing`. |
| `tsconfig*.json` | Strict, `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch`. |

### 3.2 Konten (`src/data/`)

| File | Isi |
|---|---|
| `attributes.json` | **95 atribut grimoire** (35 dari referensi + 60 kanon anime/manga): nama, gaya, keunggulan/kelemahan elemen (dibangkitkan dari bagan), warna, nama grimoire orisinal, kelangkaan (`rarity`), bobot peluang (`weight`), pengali kekuatan (`powerMultiplier`), 6 jurus (Lv 1–5) + ultimate (unlock Lv 3). Dihasilkan `scripts/generate-content.mjs`. |
| `elements.json` | Bagan elemen 95 atribut: pengali ×1,3 untuk elemen yang dikalahkan, ×0,7 kebalikannya; tanpa siklus dua arah (divalidasi generator). |
| `origins.json` | 4 asal keluarga (Kerajaan, Bangsawan, Rakyat Biasa, Daerah Terbuang) dengan pengali, bonus datar, bonus EXP latihan, flag. |
| `natures.json` | **27 sifat** (4 sifat awal + 23 sifat referensi): nama, deskripsi, efek stat, `effectText`, kelangkaan, bobot roll, `fallbackSquad`. |
| `lineages.json` | **34 garis keturunan**: 29 keluarga referensi (Ayunan … Silvamillion) + 5 garis generik; tiap entri punya kelangkaan, bobot, deskripsi, efek; `elf` tetap tersembunyi (bobot 0,5). Ada penanda `CEK KANON`. |
| `squads.json` | 9 pasukan Magic Knights: kapten, deskripsi, gaya, bonus, prestise, aturan tawaran. |
| `childhoodEvents.json` | 18 peristiwa masa kecil (≥10 syarat spesifikasi), masing-masing 2–4 pilihan dengan efek stat, hubungan, flag, jurnal, konsekuensi. |
| `training.json` | 6 latihan tahunan (Fisik, Sihir, Belajar, Membantu Warga, Kelincahan, Istirahat). |
| `chapter1.json` | Chapter 1 "Awal Takdir": 5 scene (6/5/6/6/5 blok) + pilihan bercabang; penanda `CEK KANON`. |
| `exam.json` | Intro ujian, 4 ujian praktik × 3 opsi, `duelIntro`, `duelMaxScore: 40`. |
| `enemies.json` | Kael (Rival Ujian): atribut acak dari seluruh 95 atribut pemain, basis + pertumbuhan per level, petunjuk. |
| `index.ts` | Ekspor terketik + getter `getAttribute`, `getAttributeSafe`, `getOrigin`, `getNature`, `getSquad`, `getLineage`, `getEnemy`, `getTraining`, `getChildhoodEvent`, `findSkillDef`; konstanta `SELECTABLE_ATTRIBUTES`, `SPECIAL_GRIMOIRES` (Anti-Sihir, 5 bentuk iblis, 8 True Magic — hanya ensiklopedia), `RARITY_LABELS`, `RARITY_ORDER`, `ATTRIBUTE_WEIGHT_TOTAL`, `NATURE_WEIGHT_TOTAL`, `LINEAGE_WEIGHT_TOTAL`. |

### 3.3 Logika game (`src/game/`, murni & tanpa React)

| File | Isi |
|---|---|
| `rng.ts` | RNG seeded (deterministik) yang disimpan di state; `nextFloat`, `nextInt`, `pickWeighted`. |
| `elements.ts` | `getElementMultiplier`, `getEffectiveness` (strong/weak/neutral). |
| `progression.ts` | Stat dasar, `expToNext` (`50 × level^1,5`), `applyStatEffects`, `gainExp`, `allocateAttrPoint`, `buildInitialStats`, `validateCharacterInput`, `formatEffectSummary`, `STAT_LABELS`, `ALLOCATABLE_STATS`. |
| `character.ts` | `rollLineage`, `rollGrimoire` (4 daun jika `nextFloat < 0,01`), `createCharacter`, `unlockedSkills`, `allSkillIds`, `isUltimateUnlocked`, `pickEnemyAttribute`. |
| `events.ts` | Syarat event/pilihan, pemilihan event berbobot dengan cooldown 5 giliran, `availableChoiceIndices`, `applyEffects`, `applyRelationships`, multiplier EXP latihan. |
| `exam.ts` | `scoreExamCheck` (0–15), bonus strategi dari flag pilihan cerita, `resolveExamTest`, `computeDuelScore`, `makeDuelResult`, `computeExamTotal`, `computeSquadOffers` (9 pasukan, Black Bulls selalu ada, 2–4 tawaran), teks tier; `NATURE_FALLBACK_SQUAD` dibentuk dari `fallbackSquad` di `natures.json`; 27 sifat dikelompokkan ke 4 golongan (brave/calm/ambitious/kind) untuk aturan tawaran. |
| `combat.ts` | Rumus damage `(Magic Power × kekuatan jurus) − Defense × 0,5` min 1; crit ×1,5 (`3% + 0,4%×Luck`, maks 50%); elemen ×1,3/×0,7; regen mana `max(1, floor(5%×MaxMana))` tiap awal giliran; Bertahan memotong 50% sampai giliran sendiri berikutnya; urutan giliran berdasarkan Speed; AI musuh (Bertahan saat HP <30% dengan peluang 22%, ultimate 15%, jurus acak 72%, sisanya serangan dasar); `startBattle`, `performPlayerAction`, `critChancePercent`. |
| `save.ts` | `SAVE_VERSION = 1`, `createEnvelope`, `serializeState`, `parseSave` (validasi bentuk state lengkap; tidak pernah melempar error), `validateGameState`. |
| `storage.ts` | Akses LocalStorage aman: autosave, 3 slot manual, `listSlots/readSlot/writeSlot/deleteSlot`, pengaturan, `createMemoryStorage` untuk tes. |
| `audio.ts` | Efek suara sintetis Web Audio (`playSfx`: click, confirm, cancel, hit, magic, grimoire, victory, defeat, levelup, coin), `setAudioMuted`; dibungkus try/catch. |
| `hints.ts` | `getHint(state)` kontekstual per fase/tahap, `HOME_HINT`, `phaseLabel`. |
| `labels.ts` | `PHASE_NAMES`, `formatSavedAt`, `slotSummary`. |
| `roman.ts` | `toRoman` (usia/tahun/ronde dalam angka Romawi). |
| `reducer.ts` | `gameReducer` + seluruh aksi (`NEW_GAME`, `CHILDHOOD_*`, `GRIMOIRE_*`, `STORY_*`, `EXAM_*`, `BATTLE_*`, `SQUAD_*`, `ALLOCATE_STAT`), `createNewGame`, `createPlaceholderState`, helper `addJournal`/`applyOutcome`. |
| `logic.test.ts` | 38 tes: RNG, elemen (termasuk konsistensi bagan 95 atribut), progresi, karakter, garis keturunan (34 entri), grimoire ~1%, kelengkapan 95 atribut & 27 sifat, event, ujian, tawaran pasukan (termasuk sifat baru), teks. |
| `combat.test.ts` | 26 tes: rumus damage, elemen, crit, bertahan, regen mana, urutan giliran, AI, alur penuh menang/kalah/kabur/ultimate. |
| `save.test.ts` | 12 tes: serialisasi, validasi, versi, data rusak/tak dikenal, slot, autosave, pengaturan. |
| `reducer.test.ts` | 7 tes: alur baru → masa kecil → grimoire → chapter 1 → ujian → duel → pasukan → dasbor, jurnal, alokasi poin. |

### 3.4 State (`src/state/`)

| File | Isi |
|---|---|
| `GameContext.tsx` | Reducer akar (`GameState \| null` + `CLEAR_GAME`), `GameProvider`, `useGame`. Efek autosave (hanya bila state ada dan `phase !== 'create'`), simpan & terapkan pengaturan (`data-reduce` di `<html>`, mute audio), aksi `startNewGame`, `continueGame`, `loadFromState`, `exitToHome`, `play`. |

### 3.5 Komponen (`src/components/`)

| File | Isi |
|---|---|
| `Icon.tsx` | 60 ikon SVG orisinal (clover, parchment, save, settings, elemen, coin, mountain, leaf, snowflake, hourglass, cloud, anvil, mirror, skull, palette, moon, scales, sun, orbit, link, dll.), `attributeIcon` (peta 95 atribut → ikon), `attributeGradientStyle(color)`. |
| `Logo.tsx` | Lambang orisinal: perisai grimoire bergradasi gelap berbingkai emas dengan semanggi empat daun dan kilau magenta. |
| `PixelAvatar.tsx` | Potret karakter SVG orisinal dari gaya/warna rambut, kulit, mata, dengan aura warna atribut. |
| `NpcPortrait.tsx` | Potret NPC orisinal deterministik dari nama (tanpa aset resmi). |
| `SceneBackground.tsx` | Latar suasana SVG orisinal low-poly (gunung, kastil, menara, arena, desa, semanggi raksasa, bintang, partikel) dengan varian `home/village/tower/exam/arena/squad/hub`. |
| `TopBar.tsx` | Bilah atas: nama, kerajaan & lokasi (`currentLocation`), tahun Romawi, Yul, Mana, tombol Langkah Berikutnya / Jurnal / Panel Karakter, menu hamburger mobile. |
| `Sidebar.tsx` | Navigasi samping 16 menu (Life … Settings); menu tahap lanjut berikon kunci & `disabled`. |
| `ProfileCard.tsx` | Panel kanan: potret, nama, usia, level, pangkat, HP/Mana/EXP bar, statistik, asal/sifat/pasukan/garis keturunan, tombol Jurnal/Simpan/Setelan/Beranda. |
| `Modal.tsx` | Dialog aksesibel: `role="dialog"`, `aria-modal`, judul terhubung `aria-labelledby`, Esc menutup, klik latar menutup, focus trap Tab/Shift+Tab, kunci scroll body, kembalikan fokus. |
| `Bars.tsx` | `StatBar` (role progressbar) untuk HP, Mana, EXP, Mastery, HP musuh. |
| `StatsPanel.tsx` | Kisi 10 statistik (mode normal & compact) untuk masa kecil, profil, dasbor. |
| `SkillList.tsx` | Daftar 6 jurus + ultimate: status kunci per level, kekuatan, biaya mana, bar mastery. |
| `RarityChip.tsx` | Lencana kelangkaan berwarna (Umum, Tidak Biasa, Langka, Epik, Legendaris, Mitos) + `rarityTone`. |
| `CodexModal.tsx` | **Ensiklopedia Takdir**: 3 tab (Atribut Grimoire 95 + 14 grimoire khusus kanon, Sifat 27, Garis Keturunan 34), pencarian teks, filter kelangkaan, filter sumber (Referensi gambar 35 / Kanon anime-manga 60), peluang %, pengali kekuatan, efek tiap sifat/garis keturunan. |
| `HubPanels.tsx` | Panel dari sidebar: Character, Status, Grimoire & Skills (kelangkaan, peluang, pengali, tombol Ensiklopedia), Squad, Relationships, Lineage (kelangkaan + tombol Lihat Semua Garis Keturunan), Local, Goals. |
| `JournalModal.tsx` | Jurnal Takdir di atas kertas perkamen, terbaru di atas, dengan usia Romawi. |
| `SettingsModal.tsx` | Saklar aksesibel (checkbox asli): efek suara, kurangi animasi, tombol Langkah Berikutnya. |
| `SaveModal.tsx` | 3 slot manual (simpan/timpa dengan konfirmasi, muat, hapus dengan konfirmasi), info autosave, ekspor unduh/salin/teks JSON, impor tempel/berkas `.json` dengan pesan error validasi. |
| `HintModal.tsx` | Dialog "Langkah Berikutnya". |

### 3.6 Layar (`src/screens/`)

| File | Fase | Isi |
|---|---|---|
| `HomeScreen.tsx` | — | Latar dunia + bara, logo, judul, ringkasan 3 babak, menu utama: Lanjutkan (info autosave), Game Baru (konfirmasi bila autosave ada), Muat Game, Pengaturan, Kredit, Sandbox terkunci; modal pengaturan/muat/kredit/petunjuk/konfirmasi. |
| `CreateCharacterScreen.tsx` | → `childhood` | Potret besar kiri + perkiraan statistik; kanan: identitas, penampilan (gaya + 3 palet warna + Acak Penampilan), **27 sifat** dengan filter kelangkaan + Acak Sifat berbobot + Info Peluang, asal keluarga dengan kelebihan/kekurangan, **95 atribut grimoire** dengan filter kelangkaan & sumber (Referensi/Kanon) + Acak Atribut berbobot + panel detail (grimoire, peluang, ×kekuatan, kuat/lemah, jurus), garis keturunan "???" dengan tombol Lihat Peluang Garis Keturunan, tombol Ensiklopedia Takdir; validasi langsung; bilah aksi bawah. |
| `ChildhoodScreen.tsx` | `childhood` | Empat langkah (Peristiwa → Konsekuensi → Latihan → Akhir Tahun) dengan indikator langkah, peristiwa + pilihan (syarat terkunci ditandai), konsekuensi, 2 latihan dari 6 opsi, ringkasan tahun, tombol Tahun Berikutnya / Menuju Usia 15; panel statistik & milestone. |
| `GrimoireScreen.tsx` | `grimoire` | Buku tertutup bercahaya → animasi `pageOpen` saat dibuka; menampilkan nama grimoire, atribut, kelangkaan, label Kanon, peluang atribut, pengali kekuatan, kuat/lemah elemen, 3 daun (99%) atau 4 daun What If (1%) dengan pesan khusus; daftar jurus awal & ultimate; tombol Lihat Semua Grimoire (Ensiklopedia); Lanjutkan Cerita. |
| `StoryScreen.tsx` | `story` | Visual novel: latar per adegan, potret pembicara NPC/karakter pemain, papan nama, kotak dialog dengan efek ketik (klik untuk menyelesaikan, tombol Percepat teks), Narasi/Dialog/Pikiran, Lewati adegan, Riwayat dialog, bilah progres baris, 3 pilihan bercabang dengan pratinjau efek, konsekuensi + tombol lanjut sesuai `onComplete`. |
| `ExamScreen.tsx` | `exam` | 4 ujian praktik: deskripsi, 3 opsi pendekatan dengan ikon & statistik terkait, layar penilaian juri (skor besar /15, tier, teks), panel rincian progres ujian & cara nilai. |
| `BattleScreen.tsx` | `battle` | Arena: kedua petarung dengan potret, level, HP/Mana bar, status Bertahan/Ultimate, indikator keunggulan elemen, ronde Romawi, urutan giliran, angka damage melayang + label KRITIS/×1,3/×0,7, efek goyang, tombol jurus (biaya & kekuatan, terkunci bila mana kurang), Ultimate sekali per duel, Serangan Dasar, Bertahan, Kabur, log pertarungan, banner hasil Menang/Kalah/Mundur + statistik, tombol Lihat Hasil Ujian; SFX mengikuti peristiwa. |
| `SquadScreen.tsx` | `squad` | Adegan c1s5 (lanjut/lewati), rapor ujian (4 nilai, duel, total /100), kartu tawaran pasukan (kapten, deskripsi, gaya, bonus, aturan tawaran, lencana "Selalu tersedia" untuk Black Bulls), konfirmasi bergabung (pangkat Junior Kelas 5, +2 reputasi) → Lanjut ke Dasbor. |
| `DashboardScreen.tsx` | `dashboard` | Banner pahlawan (potret, nama, atribut + kelangkaan, pangkat, pasukan, usia Romawi, EXP), alokasi poin atribut (kartu per stat + efek per poin), Grimoire & Skills + mastery + kelangkaan + pengali + tombol Ensiklopedia, rapor ujian, roadmap Chapter 1 selesai + Chapter 2–11 kartu terkunci "Tahap berikutnya", statistik lengkap, identitas, jurnal terbaru. |

---

## 4. Tabel validasi spesifikasi (§28)

Kolom: Instruksi | Tahap implementasi | Status | Cara implementasi | Cara pengujian.

| # | Instruksi | Tahap | Status | Cara implementasi | Cara pengujian |
|---|---|---|---|---|---|
| 1 | Konsistensi waktu: masa kecil tahunan, masa Magic Knight bulanan + 3 AP, masa dewasa tahunan; transisi usia/timeskip jelas | Tahap 1 (bulanan/AP & dewasa ditunda) | Jelas untuk Tahap 1 | Masa kecil 9 tahun (usia 6–14): 1 tahun = 1 peristiwa + 2 latihan; `CHILDHOOD_NEXT_YEAR` di usia 14 mengubah usia menjadi 15 dan masuk Chapter 1. Giliran bulanan 3 AP ditunda ke Tahap 3. | `logic.test.ts` & `reducer.test.ts` (alur usia 6→15); uji browser 9 tahun penuh sampai "Menuju Usia 15". |
| 2 | Konsistensi usia: seangkatan Asta/Yuno; romance hanya dengan NPC dewasa saat pemain dewasa; anak bisa jadi karakter utama | Tahap 1 (romance/anak ditunda) | Jelas | Karakter mulai usia 6, usia 15 di Chapter 1; tidak ada konten romance atau pernikahan/anak di Tahap 1. | `createNewGame` age 6 dan transisi 15 diuji di unit test; tidak ada UI romance (tidak diuji karena tidak ada). |
| 3 | Konsistensi grimoire: 3 daun umum, 4 daun What If langka, 5 daun & Anti-Magic hanya Asta | Tahap 1 | Jelas | `rollGrimoire`: 4 daun hanya bila `nextFloat < 0,01` (1%), selain itu 3 daun. Tidak ada grimoire 5 daun, anti-magic, atau jurus khas Asta. What If hanya Jalur langka + teks cerita. | `logic.test.ts` (distribusi roll 3 vs 4 daun ±99%/1%); uji browser menunjukkan "Tiga Daun · 99%" dan "Kitab Angin Zamrud". Varian 4 daun belum diuji manual di browser. |
| 4 | Konsistensi chapter: Chapter 1–11 rencana penuh; Tahap 1 hanya Chapter 1; chapter terkunci jangan tampil bisa dimainkan | Tahap 1 | Jelas | Chapter 1 5 adegan penuh. Chapter 2–11 hanya daftar kartu non-interaktif berlabel `Tahap berikutnya` + ikon kunci di dasbor. | `reducer.test.ts` alur Chapter 1; uji browser alur penuh + tangkapan layar dasbor. |
| 5 | Konsistensi pertarungan: Tahap 1 hanya 1v1 Fire/Water/Wind; party, status, boss multi-fase, chemistry, Spirit Dive, Devil Union ditunda | Tahap 1 | Jelas | `combat.ts` hanya duel 1v1 `exam-duel`; atribut dibatasi `STAGE1_ATTRIBUTES`. Tidak ada kode/UI party, status, boss, combo, Spirit Dive, Devil Union. | `combat.test.ts` (26 tes) + uji browser duel melawan Kael sampai menang. Cabang kalah & kabur diuji di unit test, belum di browser. |
| 6 | Konsistensi warisan: pewarisan atribut/harta berbatas; anak tidak mewarisi semua kemampuan orang tua | Ditunda (Tahap 4) | Ditunda | Di Tahap 1 hanya ada garis keturunan awal berbobot (bonus stat) dengan satu entri tersembunyi; belum ada sistem generasi/anak/pusaka. | `logic.test.ts` untuk tabel bobot & efek garis keturunan. Sistem warisan tidak ada sehingga tidak diuji. |
| 7 | Konsistensi roh & iblis: Spirit Dive butuh roh & ikatan; Devil Union butuh kontrak, durasi, cooldown, risiko | Ditunda (Tahap 5) | Ditunda | Tidak diimplementasikan; tidak ada tombol atau UI yang menampilkannya. | — (tidak ada fitur). |
| 8 | Konsistensi Sandbox: mode terpisah dengan save sendiri | Ditunda (tahap lanjut) | Ditunda | Beranda menampilkan kartu Sandbox `aria-disabled` "Tahap berikutnya — belum tersedia di Tahap 1"; tidak ada penyimpanan sandbox. | Uji browser: kartu Sandbox tidak bisa diklik. |
| 9 | Konsistensi penyimpanan: autosave, 3 slot, ekspor/impor, versioning, pemisahan data aman | Tahap 1 | Jelas | Key terpisah `bcktk:autosave`, `bcktk:slot:1..3`, `bcktk:settings`; amplop `{version, savedAt, state}`; `parseSave` memvalidasi penuh dan mengembalikan error; fase `create` tidak pernah disimpan; sandbox belum ada. | `save.test.ts` (12 tes); uji browser: simpan Slot 1, impor JSON rusak → pesan error, muat ulang halaman → Lanjutkan, Muat Game dari beranda → slot termuat. |
| 10 | Konsistensi konten kanon: jangan mengarang fakta belum pasti; tandai `CEK KANON`; cerita pemain jalur orisinal | Tahap 1 | Jelas | Tokoh kanon hanya disebut nama + potret orisinal; dialog ditulis ulang; `CEK KANON` ada di `chapter1.json` dan `lineages.json` untuk bagian yang perlu dicek. | Tinjauan isi manual; tidak ada aset/dialog resmi yang disalin. |
| 11 | Konsistensi ekonomi: semua biaya/hadiah Yul dalam game; tidak ada uang asli/pay-to-win | Tahap 1 | Jelas | Stat `yul` (awal 100 + bonus asal 40/60/180/300; latihan "Membantu Warga" +5 Yul); tidak ada iklan, pembayaran, atau mata uang nyata. | `logic.test.ts` (stat awal per asal); uji browser menampilkan Yul di top bar & profil. |
| 12 | Konsistensi skala proyek: fitur belum masuk tahap boleh disiapkan arsitekturnya, jangan setengah jadi/ditampilkan berfungsi | Tahap 1 | Jelas | Data atribut lain/9 pasukan sudah ada; menu tahap lanjut di sidebar & Sandbox di beranda dikunci dan tidak bisa diklik; panel Relationships/Lineage/Local menampilkan data Tahap 1 + keterangan fitur yang ditunda; tidak ada tombol mati. | Uji browser: tombol terkunci `disabled`, panel sidebar hanya membuka konten yang berfungsi. |

---

## 5. Tabel kepatuhan kriteria Tahap 1 & referensi visual §29

| Instruksi | Status | Cara implementasi | Cara pengujian |
|---|---|---|---|
| Buat karakter (nama, gender, penampilan sederhana, sifat, asal) | Selesai | `CreateCharacterScreen`, `validateCharacterInput`, `NEW_GAME` | Browser: isi nama + acak penampilan + pilih sifat/atribut → Mulai Petualangan; unit test validasi & stat awal |
| Masa kecil usia 6–14, 1 tahun/giliran, 1 event, 2 latihan, ≥10 event | Selesai (18 event, 6 latihan) | `ChildhoodScreen`, `events.ts`, `childhoodEvents.json`, `training.json` | Browser: 9 tahun penuh; unit test pemilihan event, cooldown, efek |
| Upacara grimoire usia 15: 3 daun 99%, 4 daun 1% | Selesai | `GrimoireScreen`, `rollGrimoire` | Browser: buka grimoire 3 daun; unit test rasio roll 4 daun |
| Chapter 1: 5 scene, narasi, dialog, 2–4 pilihan, konsekuensi | Selesai | `StoryScreen` + `chapter1.json` (c1s1–c1s5) | Browser: lewati/pilih/lanjut seluruh 5 adegan; unit test `STORY_*` |
| Ujian masuk 5 bagian (4 praktik + duel), total 100, duel 40 | Selesai | `ExamScreen`, `BattleScreen`, `exam.ts`, `combat.ts` | Browser: 4 ujian praktik + duel; unit test skor 0–15, total clamp 0–100, skor duel |
| Tawaran 9 pasukan (asal, nilai, sifat, pilihan), Black Bulls fallback | Selesai | `computeSquadOffers`, `SquadScreen` | Browser: 4 tawaran (Golden Dawn, Crimson Lion Kings, Green Praying Mantises, Black Bulls) → pilih Black Bulls; unit test aturan & fallback |
| Battle 1v1 Fire/Water/Wind, rumus damage, crit, elemen, mana regen, urutan Speed | Selesai | `combat.ts`, `BattleScreen` | `combat.test.ts` 26 tes; browser: ultimate mengalahkan Kael di ronde 1 (129 damage, ×1,3) |
| Jurnal Takdir | Selesai | `JournalModal`, `addJournal` di reducer | Browser: 20 catatan setelah flow; unit test entri jurnal |
| Autosave, 3 slot manual, versi, ekspor/impor JSON, save rusak tidak crash | Selesai | `storage.ts`, `save.ts`, `SaveModal` | `save.test.ts`; browser: simpan slot, impor rusak, reload, Lanjutkan, Muat slot |
| Beranda: Continue, New Game, Load Game, Settings (+ Credits, Sandbox terkunci) | Selesai | `HomeScreen` | Browser: tombol Lanjutkan nonaktif saat kosong lalu aktif setelah main; modal Muat, Pengaturan, Kredit, Sandbox disabled |
| UI dark fantasy, jam Romawi, semanggi, animasi ringan, audio opsional, aksesibilitas, "Langkah Berikutnya" | Selesai | `index.css`, `Icon`, `Logo`, `SceneBackground`, `audio.ts`, `Modal`, `HintModal`, `SettingsModal`, `TopBar` | Browser: modal Esc & fokus, toggle kurangi animasi (`data-reduce`), layout mobile 500 px tanpa overflow horizontal; ukuran target sentuh & audio tidak diukur/didengar di lingkungan otomatis |
| §29.1 Arah visual (RPG fantasi, pixel-art, dark fantasy, panel gelap, garis neon hijau/turquoise, aksen emas/ungu/merah/biru, partikel) | Selesai untuk Tahap 1 | Palet Tailwind, `.panel-neon`/`.nav-item-active` garis `#5fe0a0`, `PixelAvatar`/`NpcPortrait` pixel-inspired, `SceneBackground`, `ember`, `animate-pulseRing`/`floatUp` | Tinjauan tangkapan layar beranda, buat karakter, masa kecil, cerita, grimoire, ujian, duel, pasukan, dasbor |
| §29.2 Layout 3 kolom (sidebar / tengah / panel kanan) + top bar; mobile drawer/bottom nav; panel kanan buka-tutup | Selesai dengan penyesuaian Tahap 1 | `App.tsx` (sidebar kiri desktop, panel kanan desktop `xl`, drawer kiri/kanan via modal di layar kecil), `TopBar`, `Sidebar`, `ProfileCard`; item AP/Stamina/Peta dunia belum ada (ditunda) | Browser desktop 3 kolom; mobile 500 px: hamburger → drawer menu, ikon profil → drawer profil; uji panel Grimoire & Skills dari drawer |
| §29.3 Menu utama: Continue, New Game, Load Game, Sandbox, Settings, Credits; latar dunia + animasi | Selesai (Sandbox terkunci) | `HomeScreen` + `SceneBackground variant="home"` + bara | Browser: semua tombol kecuali Sandbox berfungsi; Sandbox `aria-disabled` |
| §29.4 Pembuatan karakter: potret besar kiri, semua field, acak penampilan & sifat, ringkasan kelebihan/kekurangan | Selesai | `CreateCharacterScreen` | Browser: potret berubah mengikuti pilihan/acak, ringkasan kekuatan/kelemahan tampil, tombol mulai nonaktif bila nama <2 karakter (validasi) |
| §29.5 Sistem kehidupan penuh (Life, Actions AP, Relationships penuh, aktivitas, Age Up) | Sebagian — Tahap 1 memakai layar masa kecil; sisanya ditunda | `ChildhoodScreen` sebagai pusat simulasi Tahap 1; menu Life = kembali ke layar aktif; Actions/Relationships penuh belum ada | Browser: masa kecil & panel Relationships (nilai hubungan nyata dari pilihan) |
| §29.6 Cerita visual novel: latar, potret, nama, kotak dialog, narasi, pilihan, konsekuensi, riwayat, skip, percepat teks, transisi | Selesai | `StoryScreen` | Browser: riwayat modal, Lewati adegan, Percepat teks, pilihan → konsekuensi; `anim-rise`/`anim-fade` |
| §29.7 Halaman Grimoire (buku, atribut, rarity, jurus, ultimate, terkunci, syarat level, animasi buka) | Selesai untuk Tahap 1 (jumlah halaman belum ada) | `GrimoireScreen`, `SkillList`, panel Grimoire & Skills; 6 jurus + ultimate dengan syarat level | Browser: buka buku (pageOpen), tampil kitab + skill; panel sidebar memuat `Pusaran Langit` |
| §29.8 Arena RPG: petarung, HP/Mana, urutan giliran, panel skill, combat log, animasi serangan/partikel/angka/ultimate | Selesai untuk duel 1v1; party/inventory/boss multi-fase ditunda | `BattleScreen` | Browser: duel penuh sampai banner kemenangan; `combat.test.ts`; angka damage & label kritis/elemen belum berhasil ditangkap di tangkapan layar (hanya terverifikasi lewat log & kode) |
| §29.9 Peta & eksplorasi dunia | Ditunda | Panel `Local` hanya menampilkan lokasi saat ini + 5 lokasi Tahap 1 (tanpa peta interaktif) | Browser: panel Local dibuka lewat sidebar |
| §29.10 Relationships & Lineage penuh | Sebagian | Panel Relationships (nilai hubungan + bar) dan Lineage (garis keturunan + orang tua/pewaris); pohon keluarga, anak, pusaka, chemistry, romance ditunda | Browser: panel Relationships/Lineage; unit test efek hubungan |
| §29.11 Market & Inventory | Ditunda | Menu Market/Equipment terkunci | — |
| §29.12 Sandbox | Ditunda | Kartu terkunci di beranda; tidak ada save sandbox | — |
| §29.13 Animasi & efek (grimoire terbuka, partikel, aura, naik level, item, pangkat, transisi chapter, Spirit Dive, Devil Union, kematian/generasi) | Sebagian Tahap 1 | Grimoire `pageOpen`, `shimmer-sweep`, `anim-shake`, `animate-floatUp` damage, `animate-pulseRing` aura, `anim-rise`/`anim-fade`, ember; naik level memakai SFX `levelup` + catatan jurnal (belum ada animasi khusus); item/pangkat/Spirit Dive/Devil Union/generasi ditunda | Tinjauan visual tangkapan layar & kode; animasi naik level khusus belum ada |
| §29.14 Responsif & aksesibel | Selesai untuk layar yang ada | Mobile-first, drawer, `:focus-visible`, tombol utama berukuran ≥40 px secara desain (belum diaudit), `Modal` focus trap, `aria-*`, pengaturan kurangi animasi + `prefers-reduced-motion`, palet gelap dengan teks terang | Browser 1920×804 & 500×844 (tanpa overflow horizontal); uji keyboard penuh, ukuran target sentuh, kontras terukur, & pembaca layar belum dilakukan |
| §29.15 Komponen reusable | Sebagian (yang dipakai Tahap 1) | MainMenu≈`HomeScreen`, Sidebar, TopBar, ProfileCard, StatBar (`Bars`), DialogueBox≈`StoryScreen`, GrimoirePanel≈`GrimoireScreen`+`SkillList`, BattleHUD≈`BattleScreen`, ChronicleFeed≈`JournalModal`, EventModal≈`Modal`, plus `StatsPanel`, `SkillList`, `HubPanels`, `SceneBackground`, `PixelAvatar`, `NpcPortrait`; InventoryGrid, RelationshipCard, FamilyTree, MapPanel, SandboxPanel ditunda | Tinjauan struktur folder & build |
| §29.16 Kriteria visual (dunia fantasi, karakter, info kehidupan, status, aktivitas, navigasi) | Terpenuhi untuk Tahap 1 | Latar SVG tiap layar, potret besar, panel status/stat, kartu aktivitas/peristiwa, sidebar + top bar + panel kanan | Tangkapan layar beranda, buat karakter, masa kecil, cerita, grimoire, ujian, duel, pasukan, dasbor |

Catatan: seluruh gaya visual diambil sebagai *inspirasi arah* (panel gelap, garis neon hijau/turquoise, potret pixel, kotak dialog visual novel, bar arena) dari tangkapan layar referensi di `D:\Black clover gambaran game`; tidak ada aset, kode, logo, ikon, atau teks yang disalin.

---

## 6. Konflik, ambiguitas, dan keputusan implementasi

| Isu | Keputusan |
|---|---|
| Atribut untuk Tahap 1 | Hanya Api, Air, Angin yang dapat dipilih dan ada di `attributes.json`; tipe `AttributeId` menyiapkan 12 atribut untuk tahap lanjut. |
| Nama jurus, grimoire, musuh, dan isi cerita tidak ditentukan spesifikasi | Dibuat orisinal: Kitab Bara Merah / Kitab Samudra Biru / Kitab Angin Zamrud; ultimate Mahkota Bara / Gelombang Ratu Air / Pusaran Langit; musuh Kael (Rival Ujian); dialog baru untuk Asta, Yuno, Yami, Kael. |
| Kapan grimoire diundi | Saat `NEW_GAME` (`rollGrimoire`), bukan saat membuka buku di layar upacara; `GRIMOIRE_OPEN` hanya mengungkap dan menandai flag `grimoireOpened`. |
| Apa arti "What If" 4 daun di Tahap 1 | Jalur langka 1% dengan teks cerita khusus dan catatan jurnal; belum ada cabang cerita berbeda (ditunda). |
| Bonus asal & sifat | Kerajaan: Magic Power ×1,15, Max Mana ×1,15, Yul 300, Reputasi +10; Bangsawan: Yul 180, Reputasi +5; Rakyat Biasa: Yul 60, EXP latihan +10%; Daerah Terbuang: Strength ×1,15, Defense ×1,15, Max Mana ×0,85, Yul 40, Reputasi −5. Sifat: Pemberani Strength +2/Max HP +6; Tenang Intelligence +2/Defense +2; Ambisius Magic Power +2/Luck +1; Penyayang Reputasi +3/Max Mana +4. |
| Stat dasar | Level 1, HP 100, Mana 50, Magic Power 20, Strength 12, Defense 10, Speed 12, Intelligence 10, Luck 8, Reputasi 10, Yul 100. |
| Rumus ujian praktik | `clamp(round(8 + (stat − 10) × 0,65 + jitter(−3..3) + bonus), 0, 15)`; flag strategi dari pilihan cerita (`exam_focus_attack`, `exam_steady_strategy`, `exam_save`, `exam_bold`) menambah +1. |
| Nilai duel | Menang 40; kabur 5; kalah `min(25, 10 + round(15 × damage / maxHP musuh))`; total ujian di-clamp 0–100. |
| Tawaran pasukan | Hitung kelayakan tiap pasukan dari total nilai, asal, sifat, stat, flag; ambil maksimal 3 non-Black Bulls berdasarkan `prestige`; Black Bulls selalu ditambahkan terakhir; bila tidak ada yang layak, pakai fallback sesuai sifat; jumlah tawaran 2–4. |
| Rumus pertarungan | Damage `max(1, round(MP × kekuatan − Defense × 0,5))`; serangan dasar kekuatan 0,85 tanpa mana; crit `min(50%, 3% + 0,4% × Luck)` ×1,5; elemen ×1,3/×0,7; mana pulih `max(1, floor(5% × maxMana))` di awal giliran; Bertahan memotong 50% hingga awal giliran pemain berikutnya; urutan giliran dari Speed (seri diacak RNG); AI musuh: HP <30% → 22% Bertahan, 15% Ultimate bila memungkinkan, 72% jurus acak yang mampu, sisanya serangan dasar; Ultimate sekali per duel. |
| Level musuh | Sama dengan level pemain; atribut musuh dipilih acak dari Api/Air/Angin dengan RNG tersimpan. |
| EXP & level | `expToNext = round(50 × level^1,5)`; naik level +3 poin atribut, +1 poin skill; batas level 60; stat yang bisa dialokasikan: Max HP (+8), Max Mana (+5), Magic Power, Strength, Defense, Speed, Intelligence, Luck. |
| Cooldown event masa kecil | 5 giliran; bila kandidat habis, cooldown dilonggarkan lalu semua event dipakai ulang; EXP latihan dikali bonus asal. |
| Autosave | Disimpan setiap state berubah hanya jika `phase !== 'create'`; state placeholder tidak pernah disimpan; `peekAutosave` mengembalikan `null` untuk data rusak/kosong. |
| Pangkat | Awal "Calon Magic Knight"; setelah bergabung "Junior Kelas 5" + Reputasi +2 + catatan jurnal. |
| "Trait" pada §29.4 | Di Tahap 1 Trait = Sifat (Nature) yang dipilih; kartu "Trait · {nama sifat}" menampilkan efeknya. Garis keturunan tidak bisa dipilih (diundi). |
| Tombol panel kanan §29.2 (Inventory, Account, Age Up, Kingdom Chronicles) | Diganti tombol yang berfungsi di Tahap 1: Jurnal (≈ Kingdom Chronicles), Simpan, Setelan, Beranda. Inventory/Account/Age Up tidak dibuat karena belum ada sistemnya. AP, Stamina, mata uang progres, dan Peta Dunia tidak ditampilkan di top bar Tahap 1. |
| Sidebar §29.2 16 menu | Semua nama ditampilkan; menu yang belum ada fiturnya dikunci (`disabled`, ikon kunci, tooltip "tersedia pada tahap berikutnya"): Actions, Equipment, Career, Kingdom, Market. Menu yang aktif: Life, Relationships, Character, Status, Grimoire & Skills, Squad, Local, Journal, Lineage, Goals, Settings. |
| Sandbox §29.3 & §29.12 | Ditampilkan sebagai kartu terkunci di beranda ("Tahap berikutnya"); tidak ada save sandbox. |
| Jumlah halaman grimoire §29.7 | Belum ada sistem halaman; sebagai gantinya jumlah daun, daftar jurus, syarat level, dan mastery 0–100 (+4 per pemakaian di duel). |
| Font & suara | UnifrakturCook + Inter dari Google Fonts; efek suara disintesis Web Audio tanpa berkas audio; tombol mute lewat pengaturan. |
| Penyimpanan aman | Semua akses LocalStorage dibungkus try/catch; bila LocalStorage tidak tersedia, permainan tetap berjalan di memori dan simpan gagal dengan pesan (bukan crash). |
| Versi simpan | Hanya v1 yang didukung; versi > 1 atau < 1 ditolak dengan pesan; kerangka `migrateState` disiapkan untuk versi berikutnya. |
| Bahasa | Seluruh UI, narasi, dan pesan error berbahasa Indonesia. |

---

## 7. Fitur yang dikerjakan pada Tahap 1

- Pembuatan karakter lengkap + validasi + acak penampilan/sifat + ringkasan statistik perkiraan.
- Masa kecil 9 tahun (usia 6–14): 18 peristiwa berbobot dengan syarat & cooldown, 6 latihan, level-up, jurnal, ringkasan tahun.
- Garis keturunan rahasia berbobot (termasuk entri tersembunyi), grimoire 3/4 daun dengan What If 1%.
- Chapter 1 5 adegan (total 6+5+6+6+5 blok) dengan pilihan bercabang yang memengaruhi stat, hubungan, flag strategi ujian, dan tawaran pasukan.
- Ujian masuk: 4 ujian praktik berbasis statistik (maks. 15 masing-masing) + duel 1v1 melawan Kael (maks. 40) dengan elemen, crit, Bertahan, Ultimate, Kabur, AI musuh, dan log.
- Tawaran pasukan: 9 pasukan, aturan kelayakan, jaminan Black Bulls, fallback sifat, 2–4 tawaran, pangkat & reputasi.
- Dasbor: alokasi poin atribut, daftar jurus + mastery, rapor ujian, identitas, roadmap chapter terkunci.
- Jurnal Takdir, dialog petunjuk "Langkah Berikutnya", pengaturan (suara, kurangi animasi, tombol petunjuk).
- Penyimpanan: autosave, 3 slot manual (timpa/hapus berkonfirmasi), ekspor unduh/salin/teks, impor tempel/berkas dengan validasi, penanganan data rusak.
- UI dark fantasy orisinal: lambang, potret pixel-inspired, latar low-poly SVG, panel gelap + aksen neon hijau/turquoise, emas, ungu, magenta; jam Romawi; animasi ringan; layout 3 kolom desktop dengan drawer mobile; aksesibilitas (fokus, keyboard, reduced motion, aria).
- Audio Web Audio sintetis opsional dengan mute.

## 8. Fitur yang sengaja ditunda (dan ditandai terkunci/tidak dibuat)

| Fitur | Rencana tahap | Keadaan di Tahap 1 |
|---|---|---|
| Chapter 2–11, event kanon/kritis, What If bercabang, semua ending, New Game+ | Tahap 4 | Kartu terkunci di dasbor |
| Party 3 orang, semua atribut, status, boss multi-fase, combo, skill tree, pangkat lanjut | Tahap 2 | Tidak ada; menu terkait terkunci |
| Giliran bulanan 3 AP, stamina, usia dewasa tahunan, timeskip | Tahap 3 | Tidak ada di top bar |
| Relationships penuh (Friends/Rivals/Romance, Chemistry), side quest, random event lanjutan | Tahap 3 | Panel Relationships menampilkan nilai dasar dari pilihan |
| Market, Inventory, Equipment, Accessories, Magic Tools, Books, Gifts, Materials, Rare Items | Tahap 2/3 | Menu terkunci |
| Pekerjaan, rumah, karier, passive income | Tahap 3/5 | Menu Career terkunci |
| Peta dunia interaktif (Clover, Diamond, Spade, Heart; dungeon, lokasi rahasia) | Tahap 3/4 | Panel Local berisi daftar lokasi Tahap 1 saja |
| Pernikahan, anak, pewaris, pohon keluarga, pusaka keluarga, warisan | Tahap 4 | Panel Lineage menampilkan garis keturunan + orang tua/pewaris |
| Roh, familiar, Spirit Dive, Devil Union | Tahap 5 | Tidak ada |
| Sandbox mode & save terpisah | tahap lanjut | Kartu terkunci di beranda |
| Koleksi grimoire lain, halaman grimoire, jumlah halaman, rarity lanjut | tahap lanjut | Satu grimoire milik pemain + daftar jurus |
| Animasi khusus naik level/pangkat/item/kematian/generasi/transisi chapter | tahap lanjut | SFX + catatan jurnal; transisi `anim-rise`/`anim-fade` umum |
| Halaman Life dengan aktivitas bulanan, Age Up, keluarga | Tahap 3 | Masa kecil berperan sebagai pusat kehidupan Tahap 1 |
| Komponen InventoryGrid, RelationshipCard, FamilyTree, MapPanel, SandboxPanel | tahap lanjut | Belum dibuat |
| Migrasi versi simpan lanjutan | saat format berubah | Kerangka `migrateState` ada; v1 belum perlu migrasi |

---

## 9. Rencana pengujian dan hasil

### 9.1 Otomatis

| Perintah | Hasil | Bukti |
|---|---|---|
| `npx tsc -b` | **exit 0** | Tanpa error tipe (strict, `noUnusedLocals`, `noUnusedParameters`). |
| `npm test -- --reporter=dot` | **exit 0** | 4 berkas lulus, **79 tes lulus**: `save.test.ts` 12, `reducer.test.ts` 7, `combat.test.ts` 26, `logic.test.ts` 34. |
| `npm run build` | **exit 0** | `dist/index.html` 1,07 kB; `dist/assets/index-CBj1Hb9l.css` 57,48 kB (gzip 10,06 kB); `dist/assets/index-DbpNuA3K.js` 378,35 kB (gzip 109,56 kB); 80 modul. |
| `npm run preview -- --port 4173 --strictPort` | Server aktif selama uji browser, dihentikan setelah selesai | — |

Cakupan unit test: RNG deterministik, pengali elemen, EXP/level-up/alokasi, validasi input, roll garis keturunan & grimoire (≈99%/1%), pemilihan event & cooldown, syarat pilihan, resolusi ujian & rentang 0–15, total ujian clamp 0–100, tawaran pasukan (termasuk Black Bulls selalu ada & fallback), rumus damage, crit, elemen, bertahan, regen mana, urutan giliran, AI musuh, hasil akhir menang/kalah/kabur/ultimate, serialisasi & validasi simpan (JSON rusak, versi salah, bentuk salah), slot/autosave/pengaturan, alur reducer Tahap 1 lengkap.

### 9.2 Uji browser (Chrome via Chrome DevTools MCP, `npm run preview`)

Alur yang dijalankan pada build produksi:

1. Beranda: judul, tombol Lanjutkan nonaktif ("Belum ada simpanan otomatis"), Game Baru, Muat Game, Pengaturan, Kredit, Sandbox terkunci.
2. Game Baru → layar buat karakter: isi nama "Aria", Acak Penampilan, pilih sifat Ambisius, pilih atribut Angin (chip & grimoire berubah), Mulai Petualangan.
3. Masa kecil: 9 tahun penuh (usia 6 → 14, tiap tahun peristiwa → Lanjut ke Latihan → 2 latihan → Tahun Berikutnya/Menuju Usia 15) → pindah ke Chapter 1 adegan 1. `localStorage` berisi `bcktk:settings` dan `bcktk:autosave`.
4. Adegan 1: pilih opsi → tombol "Menuju Upacara Grimoire" → layar Grimoire → Buka Grimoire → "Kitab Angin Zamrud", chip "Tiga Daun · 99%", daftar jurus & ultimate → Lanjutkan Cerita.
5. Adegan 2 & 3: Lewati adegan → pilih opsi → Lanjut / Menuju Ujian Masuk.
6. Ujian: 4 ujian praktik dijawab (opsi A tiap ujian); hasil pertama "15/15 Luar biasa"; lanjut sampai "Lanjut ke Adegan Duel".
7. Adegan 4 → pilih opsi → "Menuju Arena Duel" → BattleScreen: urutan giliran Aria–Kael, keunggulan elemen "Unggul ×1,3", peluang kritis ±7%.
8. Duel: memakai Ultimate "Pusaran Langit" → Kael kalah (129 damage, ×1,3) → banner "Kemenangan!" → Lihat Hasil Ujian.
9. Fase pasukan: adegan 5 (5/5), rapor "Nilai Akhir 80/100", 4 tawaran (Golden Dawn, Crimson Lion Kings, Green Praying Mantises, Black Bulls "Selalu tersedia") → pilih Black Bulls → konfirmasi bergabung → Lanjut ke Dasbor.
10. Dasbor: nama, atribut, "Junior Kelas 5", Black Bulls, Usia XV, EXP 129/260, kartu "Poin Atribut" (6 poin). Klik Max HP → poin 5, Max HP 140 → 148 (HP tersimpan 138/148).
11. Jurnal: tombol header membuka modal "Jurnal Takdir" berisi 20 catatan; entri teratas "Bergabung dengan Black Bulls".
12. Simpan & Muat: "Simpan" slot 1 berhasil ("Karakter tersimpan ke Slot 1.", `bcktk:slot:1` muncul). Impor teks `{"rusak": true` → pesan "Data simpan rusak atau bukan JSON yang valid." tanpa crash.
13. Pengaturan: Esc menutup modal; toggle "Kurangi animasi" → `document.documentElement.dataset.reduce === "true"`; simpan ke `bcktk:settings`; toggle suara mati/nyala; dikembalikan ke default.
14. Muat ulang halaman → beranda menampilkan "Lanjutkan · Aria · Usia 15 · Lv 3 · Dasbor Karakter" → klik Lanjutkan → dasbor sama (Junior Kelas 5, Black Bulls, 5 poin atribut, HP 148).
15. Dari profil → Beranda → Muat Game → slot 1 ("Aria · Usia 15 · Lv 3 · ...") → Muat → dasbor termuat, modal tertutup.
16. Mobile 500×844: tidak ada overflow horizontal (`scrollWidth 490 ≤ innerWidth 500`); tombol hamburger membuka drawer menu; pilih "Grimoire & Skills" → panel berisi "Pusaran Langit" → tutup; ikon profil membuka drawer profil → Beranda.
17. Tinjauan tangkapan layar: beranda, buat karakter, masa kecil, cerita, grimoire, ujian, duel (awal & kemenangan), pasukan, dasbor, dasbor setelah perbaikan label stat, mobile.

### 9.3 Bug yang ditemukan saat review dan sudah diperbaiki

1. `IconName` ditambah `coin` tetapi entri `PATHS.coin` belum ada → `TS2741`; ditambahkan path ikon koin.
2. Import `getHint` tidak terpakai di `HomeScreen.tsx` → `TS6133`; dihapus.
3. Build Vite gagal: `@apply` tidak boleh memakai utilitas `group` pada `index.css`; `group` dihapus dari `@apply` dan ditambahkan sebagai kelas literal di JSX 7 berkas layar agar `group-hover:` tetap bekerja.
4. Kelas `.pulse-ring` tidak ada di CSS → diganti `animate-pulseRing` (didefinisikan di `tailwind.config.js`).
5. `StoryScreen`: tombol aksi bersarang di dalam tombol kotak dialog (HTML tidak valid) → kotak dialog diubah menjadi `<div>` dengan teks yang bisa diklik untuk menyelesaikan tulisan.
6. `BattleScreen`: tipe `React.ReactNode` dipakai tanpa impor namespace → diganti `ReactNode` yang diimpor.
7. Label statistik terpotong pada `StatsPanel` compact (mis. "MAGIC PO…", "HP 100 / 1…") → padding, ukuran ikon, dan ukuran huruf compact diperkecil; diverifikasi ulang: tidak ada label stat yang terpotong.
8. Panggung visual novel terlalu tinggi sehingga kotak dialog di bawah lipatan layar laptop → tinggi minimum panggung dan ukuran potret dikurangi (cerita 380/440 → 300/350 px; pasukan 300/340 → 250/300 px). Perubahan ini hanya terverifikasi lewat typecheck + build; belum diambil tangkapan layar ulang setelah build akhir.
9. Judul modal `SaveModal` memiliki ekspresi kondisional ganda yang tidak perlu → disederhanakan.

### 9.4 Yang sudah diuji vs belum diuji

**Sudah terverifikasi**
- Typecheck, 79 unit test, build produksi.
- Alur utama penuh di browser build produksi: beranda → buat karakter → 9 tahun masa kecil → Chapter 1 adegan 1 → grimoire → adegan 2–3 → 4 ujian praktik → adegan 4 → duel (menang via Ultimate) → adegan 5 → rapor → tawaran → Black Bulls → dasbor.
- Alokasi poin atribut, Jurnal Takdir, simpan slot 1, penolakan impor JSON rusak, pengaturan (kurangi animasi, suara) dan `data-reduce`, muat ulang + Lanjutkan, Muat Game dari beranda, drawer mobile + panel sidebar di lebar 500 px.
- Tidak ada overflow horizontal di lebar 500 px.

**Belum diuji (atau hanya diuji sebagian)**
- Cabang duel **kalah** dan **kabur** lewat UI (rumus & status diuji unit test `combat.test.ts`); perilaku Bertahan dan jurus non-ultimate lewat UI; pemakaian Ultimate kedua kali (tombol harus nonaktif).
- Grimoire **4 daun (What If 1%)** di UI (distribusi diuji unit test, tampilan khusus belum dilihat langsung).
- Pilihan peristiwa yang **terkunci syarat** di UI, pemilihan event dengan cooldown di UI (logika diuji unit test).
- Timpa slot & hapus slot dengan konfirmasi, unduh berkas JSON, salin ke papan klip, impor berkas `.json` valid lewat UI (impor teks rusak & simpan/muat slot sudah).
- Pesan error bila LocalStorage tidak tersedia/penuh; kuota penuh.
- Animasi & efek visual tidak teramati langsung dalam gerak (hanya tangkapan layar diam): angka damage melayang, label KRITIS/×1,3/×0,7, shake, `pageOpen`, ember; bara & shimmer mungkin tidak muncul di tangkapan layar tertentu.
- Suara Web Audio benar-benar terdengar dan tombol mute memengaruhi bunyi (diverifikasi hanya bahwa pengaturan tersimpan & `sound` false mematikan pemanggilan `playSfx`; lingkungan otomatis tanpa audio).
- Navigasi keyboard penuh (Tab/Shift+Tab/focus trap `Modal`), pembaca layar, dan rasio kontras terukur (WCAG) — struktur ARIA & `:focus-visible` ada tetapi belum diaudit formal.
- Browser selain Chrome (Firefox, Safari), perangkat fisik mobile/tablet, dan zoom 200%.
- Tampilan layar cerita/pasukan setelah pengurangan tinggi panggung (edit terakhir) belum diambil tangkapan layar ulang; hanya lolos typecheck & build.
- Sesi sangat panjang, banyak simpan/muat berulang, dan penyimpanan mendekati kuota.
- Panel Status, Character, Squad, Lineage, Local, Goals, Relationships di desktop (yang diuji di mobile: drawer + Grimoire & Skills; Relationships/Lineage diuji unit test logikanya).
- Akurasi kanon dari teks berpenanda `CEK KANON` (`chapter1.json`, `lineages.json`) — perlu ditinjau manusia.

---

## 10. Review akhir

- **Kriteria selesai Tahap 1:** terpenuhi. Pemain dapat membuat karakter, mencapai usia 15, menerima grimoire, mengikuti ujian (4 praktik + duel), masuk pasukan (Black Bulls terverifikasi; tawaran lain tampil), menutup/memuat ulang browser, lalu melanjutkan dari titik yang sama melalui autosave (terverifikasi di browser) maupun slot manual.
- **Kepatuhan aturan:** tidak ada klaim fitur yang belum diuji; tidak ada tombol mati (menu tahap lanjut dan Sandbox berstatus `disabled` dengan label jelas); Chapter 2–11 hanya kartu terkunci; semua ekonomi memakai Yul dalam game; tidak ada aset resmi; tidak ada backend.
- **Yang tetap terbuka:** item-item pada §9.4 (terutama cabang kalah/kabur, 4 daun, impor berkas/unduh, audit aksesibilitas formal, penampilan ulang layar cerita setelah penyesuaian tinggi). Ini tidak menghalangi kriteria Tahap 1, tetapi wajib dicatat sebelum tahap berikutnya.
- **Instruksi pengguna:** setelah Tahap 1 selesai, berhenti dan tunggu instruksi. Tahap 2 tidak dimulai.
