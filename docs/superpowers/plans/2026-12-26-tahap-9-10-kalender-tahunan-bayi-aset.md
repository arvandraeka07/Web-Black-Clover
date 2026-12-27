# Tahap 9–10 — Kalender Tahunan, Masa Bayi (save v14) & Aset Pixel-Art

> Hasil kerja setelah Tahap 8, mengikuti permintaan pengguna: "time skip per tahun, mulai dari umur 0/bayi"
> dan paket aset `aset-pixel-art.zip`.

## Tahap 9 — Kalender tahunan & masa bayi (save v14)

1. **Mulai dari bayi (usia 0–5)**
   - `CHILDHOOD_START_AGE = 0`, `BABY_END_AGE = 5`, `CHILDHOOD_END_AGE = 14`.
   - Data baru `src/data/babyEvents.json` (`BABY_EVENTS`, `getBabyEvent(age)`, `[USULAN]`): 6 peristiwa
     `bayi-0`…`bayi-5` (Tangisan Pertama, Langkah Pertama, Kata Pertama, Bermain di Ladang,
     Melihat Anak-Anak Berlatih, Mimpi Pertama), masing-masing 2 pilihan dengan efek kecil & flag.
   - `createNewGame`: karakter & masa kecil mulai usia 0 dengan `eventId: 'bayi-0'`.
   - Reducer: `CHILDHOOD_CONTINUE` di usia ≤ 5 langsung ke `year-end` (tanpa latihan tahunan);
     `CHILDHOOD_TRAIN` ditolak di usia ≤ 5; `CHILDHOOD_NEXT_YEAR` di usia 1–5 memakai `bayi-<usia>`
     (tetap, tanpa undian), usia 6–14 kembali memakai undian `CHILDHOOD_EVENTS` seperti sebelumnya.
   - `ChildhoodScreen`/`getChildhoodEvent` melayani event bayi; usia 15 tetap masuk Chapter 1 & grimoire.
2. **Satu giliran = satu tahun**
   - `AP_MAX = 12` per tahun; `createActionState` tetap `month: 1` (bulan tidak lagi ditampilkan).
   - `calendarLabel(actions)` → `Tahun X`.
   - `endYear(state)` (menggantikan `endMonth`; aksi reducer `END_YEAR`): Tahun +1, usia +1, bulan 1,
     AP penuh, `apPurchases` direset, jurnal tonggak "Usia N Tahun", `advanceWorldYear(next, completedYear)`
     (semua peristiwa dunia bertanggal tahun yang selesai dicatat berurutan menurut bulannya),
     `advanceWorldBranches(next, undefined, 'tahun')` (peristiwa bercabang jatuh tempo bila `def.year <= tahun`
     atau flag pemicu aktif), cek usia tua (`OLD_AGE_LIMIT = 60`), `yearlyRecovery` (20% Max HP / tahun),
     lalu satu peristiwa tahunan (`pendingEventId`) digulir.
   - `src/game/world.ts`: `advanceWorldYear(state, year, timeline)`; `advanceWorld` (bulanan) tetap ada untuk
     pengujian langsung.
   - `src/game/worldEvents.ts`: `WorldBranchSchedule = 'bulan' | 'tahun'`; `worldBranchDue`,
     `dueWorldBranchEvent`, `advanceWorldBranches` menerima mode (bawaan `'bulan'` agar API lama tetap).
   - `src/game/vitality.ts`: `YEARLY_RECOVERY_RATIO = 0.2`, `yearlyRecovery` (fungsi bulanan tetap).
   - `src/game/canon.ts`: kalender tahunan — jadwal `bulan` data kanon dibaca "sepanjang tahun"
     (`canonScheduleLabel` → "Setiap tahun · …", `canonLockReason` tanpa kunci bulan; sekali temu per tahun,
     pesan "tahun ini"/"AP tahun ini habis. Akhiri tahun …").
3. **Simpan v14** (`src/game/save.ts`)
   - `SAVE_VERSION = 14`; migrasi v1..v13 → v14: `actions.month = 1`, `apMax = max(AP_MAX, apMax lama)` (12),
     sisa AP dijepit ke `apMax`. Field lain dipertahankan.
4. **UI**
   - Semua label bulanan → tahunan: "Akhiri Tahun" (Rail kanan, ActionsPanel, ChroniclePanel),
     "Tahun X" (TopBar, WorldFeed, LocalPanel, DashboardScreen), "Aksi Tahun Ini"/"Peristiwa Tahun Ini"
     (DashboardScreen, MonthlyEventCard), "poin aksi tahun ini", "Pemulihan alami 20% / tahun",
     "sisa AP tahun ini hangus" (VitalityPanel, BattleScreen), RelationshipsPanel, ShopPanel
     ("AP tahun ini masih penuh."), pesan kunci aktivitas/misi.
5. **Uji**
   - `actions.test.ts` (endYear: 1 giliran = 1 tahun; tahun 1 mencatat 8 peristiwa dunia berurutan, flag festival
     & pengaruh Clover; tahun 2 hanya peristiwa tahun 2; AP 12), `reducer.test.ts` (masa bayi 0–5 tanpa latihan,
     usia 6 mulai undian, masa bayi+kecil penuh 0..14 → usia 15), `world.test.ts` (advanceWorldYear lewat endYear),
     `save.test.ts` (v14, migrasi & clamp AP), `life.test.ts` (migrasi v2 → v14), `canon.test.ts` &
     `RelationshipsPanel.test.tsx` (jadwal tahunan), `ShopPanel/LocalPanel/VitalityPanel` (angka & teks baru),
     `fate.test.ts` (pity dibuat tidak bergantung seed), `legacy.test.ts` (usia tua lewat endYear).

## Tahap 10 — Aset pixel-art orisinal

1. **Aset** (`public/pixel-assets/`, 322 berkas dari `aset-pixel-art.zip` + `manifest.json`,
   `README_OPENCODE.md`): 7 karakter (raka, sekar, bima, ratih, jati, lintang, kael — idle/run/attack/cast/hurt/ko
   + portrait 32×32), 5 monster 2 frame (slime, wolf, golem, wraith, bandit), efek 8 unsur × 5 jenis
   (projectile, slash, impact, shield, heal; 4 frame 48×48), ikon atribut 95, ikon barang 13, ikon UI 10,
   grimoire atribut 95, grimoire kelangkaan 12 (tertutup/terbuka).
2. **Pembaca manifest** (`src/art/assets.ts`, manifest disalin ke `src/art/pixelAssetsManifest.json`)
   - `pixelAssetUrl`, `pixelAssetMeta`, `hasPixelAsset`.
   - `playerSpriteKey` (gender + gaya rambut → raka/bima/lintang/ratih/sekar/jati), `characterSpriteSprite`,
     `monsterSpriteSprite`, `characterPortrait`, `enemySpriteKey` (Kael → karakter kael; iblis → monster wraith;
     lainnya → monster deterministik).
   - `effectElementFor(attribute)` (atribut utama ke 8 unsur; lainnya deterministik) + `effectSprite`.
   - `attributeIconKey`, `itemIconKey`, `uiIconKey`, `grimoireAttributeKey`, `grimoireRarityKey`.
3. **Komponen**
   - `src/art/PixelSprite.tsx`: sprite sheet horizontal, `image-rendering: pixelated`, skala bulat (2x/3x),
     balik horizontal untuk musuh, frame dimajukan timer sesuai `fps` manifest, `loop`/`playKey`,
     berhenti di frame terakhir untuk animasi sekali (attack/cast/hurt/ko).
   - `src/components/PixelIcon.tsx`: `PixelImage` (fallback ke ikon lama via `onError`), `AttributeIcon`,
     `ItemIcon`, `UiIcon`, `GrimoireArt`, `GrimoireRarityArt`.
4. **Integrasi (tanpa mengubah logika game)**
   - `BattleScreen`: sprite pemain & lawan (idle/attack/cast/hurt/ko/run mengikuti `lastEvent`/status),
     efek serangan (slash/projectile/impact/shield sesuai unsur atribut), tombol gerakan memakai ikon UI
     (attack/skill/defend/ultimate), ikon atribut chip elemen; `PixelPortrait` lama tetap di belakang sprite
     sebagai fallback bila gambar gagal dimuat.
   - `ShopPanel`: ikon barang pixel (13 item) dengan fallback ikon lama.
   - `GrimoireScreen`: gambar grimoire atribut (48×48 diperbesar 2×) & sampul grimoire kelangkaan sebelum dibuka.
   - Ikon atribut pixel di `CreateCharacterScreen`, `DashboardScreen`, `ProfileCard`, `SkillList`,
     `HubPanels`, `CodexModal`.
   - `src/index.css`: `.pixel-sprite`, `.pixel-icon-img` (`image-rendering: pixelated`).
5. **Uji**
   - Baru: `src/art/assets.test.ts` (7 tes) — manifest ≥ 300 aset inti, pemetaan sprite pemain/lawan,
     metadata frame, efek 8 unsur × 5 jenis, kelengkapan ikon atribut/barang/UI, grimoire kelangkaan.

## Tahap 11 — Paket aset lanjutan (zip 1–8) & karakter kapten

1. **Paket aset terbaru** (`aset-pixel-art (6).zip` lalu `(8).zip`, superset dari `(1)`–`(7)`): seluruh
   `public/pixel-assets/` diganti dengan paket terbaru (626 berkas): frame karakter/monster/efek **64×64**,
   16 unsur efek, 5 monster beranimasi (idle/attack/hurt), 8 NPC (potret + idle 4 frame), 6 latar 320×180,
   peta dunia `maps/dunia.png`, 19 potongan UI 9-slice, 12 grimoire kelangkaan + 36 grimoire kerajaan
   (sampul, terbuka, animasi `*-buka` & `*-melayang`), 95 ikon atribut + 95 grimoire atribut, 13 ikon barang,
   10 ikon UI, 10 ikon status (belum dipakai — belum ada status di logika game).
   - **Bos** 128×128: `golem-lumut`, `hantu-merah`, `raja-lendir`, `serigala-bara` (idle/attack/hurt).
     Musuh `iblis-reruntuhan` kini memakai bos **hantu-merah** (skala 1 = 128 px, dibalik horizontal).
   - **Kapten original beranimasi** `captains/kapten-01`…`kapten-09` (idle/attack/cast/hurt + potret 44×44),
     dipetakan satu per pasukan lewat `SQUAD_CAPTAIN_SPRITE` (golden-dawn → kapten-01, … aqua-deer → kapten-09);
     `SquadScreen` memakai potret kapten kanon bila ada, lalu kapten original beranimasi, lalu `NpcPortrait` lama.
   - **Senjata** 6 jenis × 6 kelangkaan (`senjata/{dagger,hammer,spear,staff,sword,wand}/{umum…mitos}.png`),
     **bangunan** (markas, penginapan, rumah, toko) & **benda** (peti, koin, pohon, papan misi, dll.): helper
     `weaponKey`, `buildingKey`, `bendaKey` tersedia (dipakai saat tempatnya ada di game).
   - **Cuaca** 4 sprite sheet 8 frame 160×96 (`bara`, `daun`, `hujan`, `salju`): overlay di latar pertarungan
     sesuai kerajaan (Heart = hujan, Spade = salju, Diamond = bara, Clover/hutan = daun) dan dihormati
     dengan mematikan animasi saat Pengaturan → "Kurangi animasi" aktif.
2. **Karakter kapten dari lembar gambar** (`Karakter Kapten Sihir.jpeg`): 11 kapten kanon (Asta, Yuno, Yami,
   Nozel, Charlotte, Fuegoleon, William, Dorothy, Jack, Rill, Kaiser) dipotong otomatis dari lembar JPEG
   (segmentasi latar → bounding box sprite, latar dibuat transparan) ke `public/pixel-assets/captains/{slug}.png`.
   - `captainSlugFor(nama/id)` memetakan nama kapten pasukan (`squads.json`) ke slug; `CaptainPortrait` menampilkan
     potret di **SquadScreen** (tawaran & konfirmasi), panel **Squad**, dan avatar **Relationships** untuk Asta & Yuno;
     Gueldre Poizot (tanpa potret) jatuh ke kapten original beranimasi pasukannya (`kapten-08`).
3. **Integrasi lanjutan**
   - `BattleScreen`: latar pertarungan memakai `backgrounds/{arena-ujian|clover|diamond|heart|spade|hutan-malam}.png`
     (`object-fit: cover`, pixelated) di atas `BattleField` (fallback bila gambar gagal), overlay cuaca, sprite
     pemain/lawan skala 2 (2×64 = 128 px), bos skala 1, efek skala 2; `onError` menyembunyikan gambar latar
     sehingga `BattleField` lama tampil.
   - `GrimoireScreen`: sampul grimoire kerajaan Clover (`GrimoireKingdomArt`) sebelum dibuka, gambar grimoire atribut
     sesudah terbuka.
   - Layar pembuatan karakter: teks "Takdir dimulai sejak bayi (usia 0)"; `ChildhoodScreen` menampilkan
     "Masa Bayi · Desa Hage" dan "Usia 0 Tahun · Bayi" untuk usia 0–5 (3 tahap tanpa Latihan).
   - `App.tsx`: fase `create` (setelah `INHERIT_LIFE`) membuka `CreateCharacterScreen` untuk penerus (sebelumnya
     jatuh ke dasbor); batal mengembalikan ke Beranda.
4. **Uji**
   - `src/art/assets.test.ts` diperluas menjadi 11 tes: manifest ≥ 400 aset, bos 128 px, kapten original beranimasi
     & potret, cuaca per latar, senjata 6×6, bangunan/benda, potret kapten lembar kanon.
   - Total tes: 351 tes, 26 berkas.
5. **Pemakaian seluruh aset & perbaikan teks (lanjutan)**
   - **Perbaikan bar teks peristiwa**: `.parchment` (latar gelap) sebelumnya memakai `text-ink` sehingga teks narasi
     hampir tak terbaca; kini teks terang `#e8f2ec` di ChildhoodScreen, StoryScreen, ExamScreen, dan `.parchment`
     punya warna teks bawaan terang.
   - **9-slice UI**: `.panel` → `ui/panel.png`, `.panel-gold` → `ui/panel-emas.png`, `.panel-bahaya` → `ui/panel-bahaya.png`;
     `.btn-primary`/`.btn-gold`/`.btn-danger` memakai `ui/tombol/{utama,emas,bahaya}-{normal,hover,tekan,mati}.png`;
     `StatBar` + bar HP/mana BattleScreen memakai `ui/bar/bingkai.png` + `hp.png`/`mana.png`/`xp.png`.
   - **Konteks permainan**: `LocalPanel` menampilkan strip suasana bangunan (markas/penginapan/rumah/toko) + benda
     (17 benda: pohon, semak, batu, api-unggun, tong, papan-misi, 4 koin, 8 peti buka/tutup); `ShopPanel` memakai
     `senjata/sword/{umum,epik}.png` untuk Pedang/Pedang Perak; `KingdomPanel` memakai `maps/dunia.png` sebagai latar
     peta + lambang grimoire 4 kerajaan; `GrimoireScreen` memakai animasi `clover-melayang` (berulang saat tertutup),
     `clover-buka` (sekali saat dibuka), dan `terbuka.png`; panel Squad menampilkan kapten original beranimasi
     (`captains/kapten-01..09/idle.png` + `potret.png`); Relasi menampilkan NPC idle beranimasi; ikon status
     (`tidur`, `pendarahan`, `pulih`, `tahan-naik`, `serang-naik`) dipakai di VitalityPanel & BattleScreen.
   - **Ensiklopedia → tab Galeri Aset** (`src/components/GaleriAset.tsx`): menampilkan seluruh 611 berkas manifest
     per kelompok (21 kelompok: Karakter, Kapten, Monster, Bos, NPC, Efek, Grimoire Kerajaan/Lainnya/Kelangkaan/Atribut,
     Ikon Atribut/Barang/UI/Status, Latar, Peta, UI 9-slice, Senjata, Bangunan, Benda, Cuaca) dengan sprite beranimasi —
     memastikan semua aset (termasuk 5 ikon status yang belum punya mekanik, bos lain, 6 jenis senjata, grimoire lainnya)
     dapat dilihat di dalam game.
   - Uji: `assets.test.ts` +1 tes (semua kunci manifest tercakup Galeri, 4 bangunan & 17 benda terpakai di suasana
     lokasi, helper status/senjata/grimoire) → total **352 tes, 26 berkas**. Catatan: di mesin ini `npx vitest run`
     penuh bisa OOM saat worker paralel; `npx vitest run --poolOptions.forks.maxForks=2 --poolOptions.forks.minForks=1`
     lulus 352/352.

## Tahap 12 — Optimasi bobot & inventaris aset

- **Ukuran**: `public/pixel-assets` 4,08 MB → **1,07 MB** (11 potret kapten dipotong ulang ke tinggi 144 px: 2,1 MB → 293 KB;
  `galeri.html` 1,1 MB, `preview.png`, `README_OPENCODE.md`, `DAFTAR_ASET.md`, `manifest.json` publik dipindah ke
  `docs/pixel-assets/` sehingga tidak ikut `dist`). Total `dist` 5,0 MB → **2,0 MB**.
- **Code-splitting**: semua layar (`CreateCharacterScreen`, `ChildhoodScreen`, `GrimoireScreen`, `StoryScreen`, `ExamScreen`,
  `BattleScreen`, `SquadScreen`, `DashboardScreen`, `EpilogueScreen`), `HubPanels`, modal (Journal/Settings/Save/Hint),
  dan `GaleriAset` dimuat `React.lazy` + `Suspense`; `vite.config.ts` memisahkan chunk `vendor` (165 KB), `data` (308 KB),
  `game` (90 KB), `index` (89 KB) — tidak ada chunk > 500 KB; JS awal ±166 KB gzip (sebelumnya satu chunk 849 KB / 205 KB gzip).
- **Inventaris**: zip `(1)`–`(8)` → `(8)` superset (hanya `(1)`/`(2)` memuat format monster lama `monsters/*.png` 48 px
  yang sudah digantikan `monsters/*/{idle,attack,hurt}.png` 64 px). Paket `(8)`: 615 berkas = **611 PNG + 4 dokumen**;
  seluruh 611 PNG ada di `public/pixel-assets/` + 11 potret kapten kanon tambahan = **622 PNG**. `manifest.json` identik
  dengan `src/art/pixelAssetsManifest.json` (611 kunci).
- **Sudah dipakai di layar**: sprite/efek/latar/cuaca pertarungan, ikon atribut & barang, grimoire atribut/kerajaan/animasi,
  NPC, peta dunia, 9-slice panel/tombol/bar, bangunan & benda (Local), senjata Pedang/Pedang Perak, kapten kanon &
  kapten original, 5 ikon status nyata — sisanya tampil di **Ensiklopedia → Galeri Aset** (semua 611 aset).
- **Belum ada mekanik/data untuk aset ini** (masih galeri): 5 ikon status (beku, lumpuh, racun, terbakar, terikat),
  3 bos lain (golem-lumut, raja-lendir, serigala-bara), 34 senjata lain (belum ada sistem equipment), 5 grimoire
  `lainnya` (kegelapan, kosong, kuno, roh, suci), sebagian NPC role, efek 16 unsur yang dipakai lewat atribut terdekat.
- **Aset yang belum tersedia dari paket** (kalau ingin ditambah nanti): potret khusus 5 karakter kanon selain Asta/Yuno
  (Noelle, Magna, Sister Lily, Father Orsi, Nash), animasi untuk 11 kapten kanon (JPEG hanya diam), latar spesifik 14
  lokasi (baru 6 latar), definisi musuh untuk monster/bos lain di `enemies.json`, logo/art judul, dan art perlengkapan
  non-senjata (zirah/sepatu/jimat).

## Tahap 13 — Aset paket (9) jadi mekanik: status tempur, 3 bos, 54 perlengkapan, grimoire jenis, warga, latar lokasi (save v15)

- **Aset paket `(9)`**: 655 PNG (±1,14 MB) diekstrak ke `public/pixel-assets/` → total **655 kunci manifest**
  (`src/art/pixelAssetsManifest.json` = `docs/pixel-assets/manifest.json`, 1:1 dengan 655 PNG di disk setelah 11 potret
  kapten kanon `captains/{slug}.png` ikut dimasukkan): 14 latar `backgrounds/lokasi/{id}.png`,
  18 ikon `perlengkapan/{zirah,sepatu,jimat}/{rarity}.png`, `ui/judul.png`; 36 `senjata/{jenis}/{rarity}.png`,
  `npc/{8 peran}/{potret,idle}.png`, `icons/status/*.png`, `grimoires/lainnya/*.png` sudah ada sebelumnya.
- **5 status tempur nyata** (`src/game/combat.ts`): `beku`/`lumpuh` melewatkan giliran, `terikat` melarang kabur & −20%
  Defense, `racun`/`terbakar`/`pendarahan` DoT 5%/7%/4% Max HP per giliran, `serang-naik` +15% Magic Power (ultimate),
  `tahan-naik` +25% Defense (bertahan pemain). Skill/ultimate memberi status sesuai atribut penyerang
  (`statusForAttribute`). `BattleScreen` menampilkan chip status aktif (ikon `icons/status/{id}.png`).
- **3 bos baru** (`enemies.json`): `golem-lumut`, `raja-lendir`, `serigala-bara` + 3 misi mematikan (`missions.json`:
  `golem-lumut-purba`, `raja-lendir-pelabuhan`, `serigala-bara-perbatasan`).
- **54 perlengkapan** (`src/game/equipment.ts`): 36 senjata (6 jenis × 6 kelangkaan) + 18 zirah/sepatu/jimat.
  Beli dengan Yul; pakai/lepas mengubah statistik karakter persis (efek lama dikurangkan lebih dulu); jual setengah
  harga (tidak bisa saat sedang dipakai). Panel **Equipment** (`src/components/EquipmentPanel.tsx`) terbuka di Sidebar
  (stage 1) lewat `HubPanels`/`App` (`HubKey`).
- **5 jenis grimoire khusus** (`src/game/grimoire.ts`): diundi deterministik saat `GRIMOIRE_OPEN` (bobot: biasa 70,
  kegelapan 7, kosong 7, kuno 5, roh 5, suci 6); kegelapan +12% Magic Power, kosong +20 Max Mana, kuno +15% EXP,
  roh +10 Max Mana/+2 Luck, suci +3 Defense/+2 Luck. Tampil di layar Grimoire & panel grimoire dengan
  `grimoires/lainnya/{jenis}.png`.
- **8 peran warga** (`src/game/warga.ts`, aksi `MEET_WARGA`): anak/bangsawan/guru/pedagang/pengelana/penjaga/tabib/tetua;
  tiap peran ada di lokasi tertentu dan bisa ditemui 1× per tahun dengan biaya 1 AP. Panel Local menampilkan potret,
  sprite idle, hadiah, dan tombol **Temui**. Relasi kanon memakai field `role` di `canonCharacters.json` untuk
  potret/idle NPC.
- **Latar lokasi & judul**: `backgrounds/lokasi/{id}.png` dipakai di `LocalPanel` dan `battleBackgroundAsset`
  (encounter mematikan memakai latar lokasi, duel ujian tetap arena); `ui/judul.png` di beranda.
- **Save v15** (`src/game/save.ts`): field baru `actions.ownedEquipment`, `actions.equipment` per slot,
  `grimoire.jenis`, `combatant.statuses` (divalidasi bila ada); migrasi v1–v14 mengisi default (`ownedEquipment: []`,
  semua slot null, `jenis: 'biasa'`). Tes baru `src/game/tahap13.test.ts` (23 tes) + update
  `actions.test.ts`/`save.test.ts`/`assets.test.ts`.

## Verifikasi

- `npx tsc -b` exit 0
- `npx vitest run --poolOptions.forks.maxForks=1 --poolOptions.forks.minForks=1` → **376/376 hijau (27 berkas)**
- `npm run build` exit 0 (chunk terpisah; `dist` ±2 MB)
- QA preview `http://127.0.0.1:4188`: beranda menampilkan `ui/judul.png`; save lama (v14) termigrasi otomatis ke v15 saat
  "Lanjutkan"; panel **Equipment** (54 item; beli → pakai → tetap terpakai setelah reload), panel **Local** (latar
  `hage.png`, strip warga + potret/idle + tombol Temui) tampil; konsol bersih.

## Belum

- Career & Market tetap terkunci (perlengkapan sudah aktif; ekonomi lain belum).
- Status `pendarahan` belum diberikan jurus mana pun (mekanik DoT-nya siap; ikon `pendarahan/pulih/tidur` masih tampil di Galeri).

## Tahap 14 - Aset cadangan dipakai di mekanik & UI (save tetap v15)

- **Potret karakter**: 7 `characters/{raka,sekar,bima,ratih,jati,lintang,kael}/portrait.png` dipakai `ProfileCard`
  lewat `characterPortrait(playerSpriteKey(...))` + `PixelImage`; gagal muat jatuh ke `PixelAvatar`.
- **Ikon UI**: `icons/ui/{hp,mana,flee,quest,time,lock}.png` via `UiIcon` di HUD duel (HP/Mana), tombol kabur,
  filter Misi, bilah tahun TopBar, dan menu Sidebar terkunci (fallback ikon lama).
- **Efek heal**: `effects/*/heal.png` via `effectSprite(effectElementFor(attribute), 'heal')` tampil di
  `VitalityPanel` setiap tombol Berobat ditekan.
- **5 monster liar jadi musuh nyata**: 5 musuh baru (`lendir-rawa`, `serigala-abu`, `golem-batu`, `arwah-kabut`,
  `bandit-jalanan`) di `enemies.json` + 5 misi mematikan (`lendir-rawa-hutan`, `serigala-abu-hutan`,
  `golem-batu-reruntuhan`, `arwah-kabut-reruntuhan`, `bandit-jalanan-pelabuhan`) di `missions.json`; total 10 musuh
  dan 17 misi. `enemySpriteKey` memetakan id baru ke `monsters/{slime,wolf,golem,wraith,bandit}/{idle,attack,hurt}.png`
  sehingga tampil di `BattleScreen`; ketiganya juga dipajang di Ensiklopedia -> tab Monster Liar.
- **Latar kerajaan & hutan malam**: `backgrounds/{clover,diamond,heart,spade}.png` via `kingdomBannerKey` menjadi
  banner kerajaan di `KingdomPanel` dan Ensiklopedia; `battleBackgroundAsset` memakai `backgrounds/hutan-malam.png`
  untuk encounter mematikan di lokasi `hutan-penyihir`.
- **Grimoire lengkap**: `grimoireJenisKey(jenis, 'terbuka')` + `grimoireJenisSprite(jenis, 'buka' | 'melayang')`;
  `GrimoireShowcase` (Ensiklopedia -> Atribut Grimoire) menampilkan 9 jenis x 4 varian, 4 kerajaan x (6 tingkat +
  terbuka + buka + melayang), dan 6 tingkat umum (tertutup/terbuka); `GrimoireScreen` memakai varian jenis khusus.
- **Tes**: `src/art/assets.test.ts` (helper baru + pemetaan monster) dan `src/game/tahap14.test.ts` (5 musuh, misi
  mematikan, sprite, `doMission` -> battle). Total **380 tes, 28 berkas**.

### Verifikasi Tahap 14

- `npx tsc -b` exit 0
- `npx vitest run --poolOptions.forks.maxForks=1 --poolOptions.forks.minForks=1` -> **380/380 hijau (28 berkas)**
- `npm run build` exit 0
- Preview `http://127.0.0.1:4188/` 200; aset `backgrounds/hutan-malam.png` 200 `image/png`.
- Belum ada perubahan skema save (tetap v15); manifest tetap 655 kunci (tidak ada PNG baru).

## Tahap 14b - Perbaikan bug & penyesuaian ikon/arena (save tetap v15)

- **Nomor misi benar**: `missionNumber(id)` di `src/game/actions.ts` mengembalikan urutan misi di `MISSIONS`
  (1..17), dipakai `ActionsPanel` menggantikan `minRank + 1` yang menampilkan nomor ganda/salah.
- **Lokasi TopBar saat misi mematikan**: `currentLocation()` memakai nama lokasi dunia bila
  `battle.context === 'lethal-encounter'`; duel ujian tetap "Arena Ujian".
- **Copy misi mematikan netral**: `LocalPanel` tidak lagi menyebut "melawan iblis" untuk semua misi mematikan.
- **Misi mematikan baru tampil di Local**: `localMissions(def)` menggabungkan `misiLokal` dengan misi yang
  `lokasi`-nya memuat id lokasi tersebut (tanpa duplikat); 5 misi monster (Tahap 14) kini muncul di panel
  "Misi di Tempat Ini" lokasi terkait, mis. Reruntuhan Sihir Kuno menampilkan Golem Batu & Arwah Kabut.
- **Ikon tidak valid**: `arwah-kabut-reruntuhan` memakai ikon `cloud` (sebelumnya `mist` tidak terdaftar).
- **Teks jurnal kalender tahunan**: `vitality.ts`/`lethal.ts` memakai "tahun ini", bukan "bulan ini".
- **Arena duel responsif (anti-tumpuk 360 px)**: HUD, baris lawan, dan baris pemain keluar dari posisi `absolute`
  menjadi alur flex kolom dengan spacer `flex-1`; kotak HP memakai `min-w-0 flex-1` (lawan `sm:max-w-[248px]`,
  pemain `sm:max-w-[266px]`), sprite mengecil di mobile (`w-[92px]`/`w-[82px]`).
- **Ikon pixel di UI**: HUD duel (quest/attack/defend/time), ikon jenis log (attack/skill/ultimate/defend),
  kunci jurus, pip Mana TopBar, ikon statistik `StatsPanel` & `RailProfile` (hp/mana/skill/attack/defend),
  jam & tombol aksi `LocalPanel`, serta ikon atribut `RailProfile` memakai aset pixel dengan fallback glyph.
- **Tes regresi**: `actions.test.ts` (`missionNumber`), `travel.test.ts` (misi per lokasi + dedupe),
  `LocalPanel.test.tsx` (misi mematikan baru + copy netral; mock `settings`), `TopBar.test.ts` (lokasi saat battle).

### Verifikasi Tahap 14b

- `npx tsc -b` exit 0
- `npx vitest run --poolOptions.forks.maxForks=1 --poolOptions.forks.minForks=1` -> **385/385 hijau (29 berkas)**
- `npm run build` exit 0
- Preview `http://127.0.0.1:4188/` 200; Playwright 360 px: chip HUD berakhir y=126, kotak lawan mulai y=134,
  kotak pemain y=366 (tidak tumpang tindih); `documentElement.scrollWidth` 350 < 360; 0 error konsol; 0 `<img>` rusak.
- `ActionsPanel`: 17 misi bernomor unik 1..17; `LocalPanel` Reruntuhan Sihir Kuno menampilkan misi mematikan baru.
- Save tetap v15; manifest tetap 655 kunci.

## Tahap 14c - Ikon pixel baru, status Pendarahan, audit copy (save tetap v15)

- **23 ikon UI pixel baru 24×24** di `public/pixel-assets/icons/ui/`: `info, sparkles, bolt, coin, star, crown, flag,
  target, user, heart, book-open, parchment, hourglass, compass, menu, settings, save, gift, smile, footprints, home,
  check, alert` (gaya outline gelap `#181222` + palet emas/hijau/biru/merah yang sama dengan 10 ikon UI lama).
  Manifest `src/art/pixelAssetsManifest.json` & `docs/pixel-assets/manifest.json` = **678 kunci**, `DAFTAR_ASET.md`
  diperbarui. `Icon.tsx` memetakan 25 nama (23 ikon baru + `clock` → `time`, `lock` → `lock`) ke PNG untuk ukuran
  ≥ 12 px; ukuran < 12 px dan kegagalan muat gambar jatuh ke ikon vektor pixelarticons lama.
- **Status Pendarahan aktif**: `STATUS_BY_ATTRIBUTE` di `src/game/combat.ts` memetakan `blood, slash, sword, steel,
  bone, nail, spike` → `pendarahan` (DoT 4% Max HP per giliran, 2 giliran); `blood` sebelumnya `racun` dan atribut
  tebasan/pedang tidak memberi status. Tes baru di `src/game/tahap13.test.ts` (pemetaan + DoT + skill `slash-1`).
- **Audit copy basi**: semua teks "Tahap 1 / tahap berikutnya / v0.1 / prototipe" di UI diganti sesuai kondisi
  sekarang — `hints.ts`, `DashboardScreen`, `HomeScreen` (Sandbox & Kredit), `HubPanels` (Goals "Sasaran Hidup",
  catatan pasukan & lineage), `RelationshipsPanel`, `SquadScreen`, `CreateCharacterScreen` ("Bayi · Tahun 0"),
  `Sidebar` ("Kalender Tahunan"), `ChroniclePanel`, `data/index.ts` (atribut iblis/True Magic), `package.json`.
- **Tes**: `src/components/Icon.test.tsx` (4 tes: PNG ≥ 12 px, pemetaan nama, vektor < 12 px/chevron, fallback saat
  `error`), `assets.test.ts` (33 kunci `icons/ui`, panjang manifest 678).

### Verifikasi Tahap 14c

- `npx tsc -b` exit 0
- `npx vitest run --poolOptions.forks.maxForks=1 --poolOptions.forks.minForks=1` -> **391/391 hijau (30 berkas)**
- `npm run build` exit 0
- Preview `http://127.0.0.1:4188/` 200; Playwright 360 px (beranda, dasbor, Actions): `scrollWidth` 350 < 360,
  0 error konsol, 0 `<img>` rusak, 73 ikon PNG UI termuat di dasbor, tidak ada teks "Tahap 1" tersisa.
- Kontak sheet 33 ikon `icons/ui` diperiksa visual (23 baru + 10 lama) — semua terbaca di 24 & 72 px.
- Save tetap v15; manifest 678 kunci (655 + 23 PNG baru).

## Tahap 15 - Career, Market, event kehidupan & encounter perjalanan, pasukan (save v16)

- **Data**: `src/data/careers.json` (5 karier: guru, penjaga, pandai-besi, tabib, perwira; syarat minAge/minLevel/minRank/
  perluPasukan/minStat, gajiDasar, gajiPerLevel, lembur{yul, exp, reputation?, stat?}); `src/data/marketGoods.json`
  (17 barang: 3 dasar + 14 khas lokasi, harga 5-24 Yul, batasPerTahun, efek, kebahagiaan, sembuhLuka); `squads.json`
  menambah `anggota` (rekan satu pasukan: nama, peran, kutipan) untuk 9 pasukan; `missions.json` menambah `squad` pada 8 misi
  (golden-dawn: antar-surat; black-bulls: lendir-rawa-hutan, arwah-kabut-reruntuhan; silver-eagles: bantu-kerajaan;
  crimson-lion-kings: serigala-bara-perbatasan; aqua-deer: raja-lendir-pelabuhan; green-mantises: golem-lumut-purba;
  purple-orcas: telusuri-reruntuhan); `monthlyEvents.json` menambah 4 event kehidupan (pesta-desa, upacara-bendera,
  bazar-buku, pesta-markas-bulls khusus Black Bulls) + 6 encounter perjalanan `perjalanan: true` (pedagang-jalanan,
  gerobak-rusak, hujan-tiba-tiba, penyihir-pengembara, kereta-pasokan, kucing-persimpangan) - total 50 event.
- **Logika murni**: `src/game/career.ts` (`careerSalary`, `careerLemburEffects`, `careerSyaratChecklist`, `careerLockReason`,
  `chooseCareer`, `overtimeLockReason`, `doOvertime`); `src/game/market.ts` (`marketGoodsAt`, `marketGoodBought`,
  `marketGoodRemaining`, `marketGoodSummary`, `marketGoodLockReason`, `buyMarketGood`); `endYear` membayar gaji karier aktif,
  mereset `careerOvertimeYear` dan `marketBought`; `monthlyEventEligible`/`pickMonthlyEvent` mengecualikan event perjalanan;
  `travel()` memicu `pickTravelEvent` bila belum ada `pendingEventId`; `missionLockReason` menolak misi pasukan lain dengan
  "Hanya untuk anggota <Pasukan>."; `contentRequirementMet` memeriksa `syarat.squad`; `requirementLabels` menambah label pasukan.
- **Reducer**: aksi baru `CHOOSE_CAREER`, `CAREER_OVERTIME`, `BUY_MARKET_GOOD`.
- **Save v16** (`src/game/save.ts`): field baru `actions.careerId` (null), `actions.careerOvertimeYear` (null),
  `actions.marketBought` ({}); migrasi v1-v15 + validasi data rusak. `actions.test.ts`, `save.test.ts`, `tahap13.test.ts`
  disesuaikan.
- **UI**: `src/components/CareerPanel.tsx` (karier aktif, gaji tahunan, lembur, checklist syarat 5 karier),
  `src/components/MarketPanel.tsx` (barang di lokasi sekarang, harga, kuota, efek, beli), routing di `HubPanels.tsx`
  (termasuk daftar rekan pasukan di panel Squad dan penggantian copy "belum tersedia"), nav Career/Market dibuka di
  `Sidebar.tsx` + `App.tsx`, `MonthlyEventCard` juga tampil di `LocalPanel.tsx` agar encounter perjalanan bisa langsung
  dijawab; copy `DashboardScreen.tsx` diperbarui.
- **Tes baru**: `src/game/career.test.ts` (9 tes), `src/game/market.test.ts` (8 tes), `src/components/CareerPanel.test.tsx`
  (4 tes), `src/components/MarketPanel.test.tsx` (3 tes), tambahan di `src/game/travel.test.ts` (6 tes: encounter perjalanan,
  pool tahunan, misi & syarat pasukan, anggota pasukan) dan `src/game/save.test.ts` (1 tes migrasi v15 -> v16).

### Verifikasi Tahap 15

- `npx tsc -b` exit 0
- `npx vitest run --poolOptions.forks.maxForks=1 --poolOptions.forks.minForks=1` -> **423/423 hijau (34 berkas)**
- `npm run build` exit 0
- Save v16; manifest aset tetap 678 kunci.

## Tahap 15 - Career, Market, event kehidupan & encounter perjalanan, pasukan (save v16)

- **Data**: `src/data/careers.json` (5 karier: guru, penjaga, pandai-besi, tabib, perwira; syarat minAge/minLevel/minRank/
  perluPasukan/minStat, gajiDasar, gajiPerLevel, lembur{yul, exp, reputation?, stat?}); `src/data/marketGoods.json`
  (17 barang: 3 dasar + 14 khas lokasi, harga 5-24 Yul, batasPerTahun, efek, kebahagiaan, sembuhLuka); `squads.json`
  menambah `anggota` (rekan satu pasukan: nama, peran, kutipan) untuk 9 pasukan; `missions.json` menambah `squad` pada 8 misi
  (golden-dawn: antar-surat; black-bulls: lendir-rawa-hutan, arwah-kabut-reruntuhan; silver-eagles: bantu-kerajaan;
  crimson-lion-kings: serigala-bara-perbatasan; aqua-deer: raja-lendir-pelabuhan; green-mantises: golem-lumut-purba;
  purple-orcas: telusuri-reruntuhan); `monthlyEvents.json` menambah 4 event kehidupan (pesta-desa, upacara-bendera,
  bazar-buku, pesta-markas-bulls khusus Black Bulls) + 6 encounter perjalanan `perjalanan: true` (pedagang-jalanan,
  gerobak-rusak, hujan-tiba-tiba, penyihir-pengembara, kereta-pasokan, kucing-persimpangan) - total 50 event.
- **Logika murni**: `src/game/career.ts` (`careerSalary`, `careerLemburEffects`, `careerSyaratChecklist`, `careerLockReason`,
  `chooseCareer`, `overtimeLockReason`, `doOvertime`); `src/game/market.ts` (`marketGoodsAt`, `marketGoodBought`,
  `marketGoodRemaining`, `marketGoodSummary`, `marketGoodLockReason`, `buyMarketGood`); `endYear` membayar gaji karier aktif,
  mereset `careerOvertimeYear` dan `marketBought`; `monthlyEventEligible`/`pickMonthlyEvent` mengecualikan event perjalanan;
  `travel()` memicu `pickTravelEvent` bila belum ada `pendingEventId`; `missionLockReason` menolak misi pasukan lain dengan
  "Hanya untuk anggota <Pasukan>."; `contentRequirementMet` memeriksa `syarat.squad`; `requirementLabels` menambah label pasukan.
- **Reducer**: aksi baru `CHOOSE_CAREER`, `CAREER_OVERTIME`, `BUY_MARKET_GOOD`.
- **Save v16** (`src/game/save.ts`): field baru `actions.careerId` (null), `actions.careerOvertimeYear` (null),
  `actions.marketBought` ({}); migrasi v1-v15 + validasi data rusak. `actions.test.ts`, `save.test.ts`, `tahap13.test.ts`
  disesuaikan.
- **UI**: `src/components/CareerPanel.tsx` (karier aktif, gaji tahunan, lembur, checklist syarat 5 karier),
  `src/components/MarketPanel.tsx` (barang di lokasi sekarang, harga, kuota, efek, beli), routing di `HubPanels.tsx`
  (termasuk daftar rekan pasukan di panel Squad dan penggantian copy "belum tersedia"), nav Career/Market dibuka di
  `Sidebar.tsx` + `App.tsx`, `MonthlyEventCard` juga tampil di `LocalPanel.tsx` agar encounter perjalanan bisa langsung
  dijawab; copy `DashboardScreen.tsx` diperbarui.
- **Tes baru**: `src/game/career.test.ts` (9 tes), `src/game/market.test.ts` (8 tes), `src/components/CareerPanel.test.tsx`
  (4 tes), `src/components/MarketPanel.test.tsx` (3 tes), tambahan di `src/game/travel.test.ts` (6 tes: encounter perjalanan,
  pool tahunan, misi & syarat pasukan, anggota pasukan) dan `src/game/save.test.ts` (1 tes migrasi v15 -> v16).

### Verifikasi Tahap 15

- `npx tsc -b` exit 0
- `npx vitest run --poolOptions.forks.maxForks=1 --poolOptions.forks.minForks=1` -> **423/423 hijau (34 berkas)**
- `npm run build` exit 0
- Save v16; manifest aset tetap 678 kunci.

## Tahap 16 - Romansa, pernikahan, anak & pohon keluarga (save v17)

- **Data**: `src/data/partners.json` (8 kandidat: noelle, magna, lily, tabib-sari, penjaga-kern, penyair-lys,
  pedagang-mira, kapten-vela; tiap kandidat punya `peran`, `deskripsi`, `kutipan`, `icon`, `lokasi`, `suka`/`tidakSuka`
  (tag sifat/asal), `syarat` {minAge, minAffinity, minTrust}, `warisanAnak` {maxHp, maxMana, magicPower, luck},
  `warisanNama`); diekspor sebagai `PARTNERS` + `getPartner(id)` di `src/data/index.ts`.
- **Tipe** (`src/types/game.ts`): `RomanceState` (partnerId, partnerSince, marriedYear, courtship, children),
  `CourtshipEntry` (affinity, trust, met, lastYear), `ChildRecord` (id, name, bornYear, bonus, warisan, latihan,
  latihanTahun, sifat), `LegacyChild`, `PartnerDef`; `GameState.romance`, `LegacyState.partnerName`/`children`.
- **Logika murni** (`src/game/romance.ts`): `emptyRomance`, `courtshipOf`, `romancePartner`, `isMarried`,
  `partnerAttitude`, `courtshipLockReason` (1 AP, sekali per tahun per kandidat, harus di lokasi kandidat),
  `partnerLockReason` (usia/kedekatan/kepercayaan), `marriageLockReason`, `childLockReason`, `childTrainLockReason`,
  `courtPartner`, `choosePartner`, `marryPartner` (+2 reputasi, +10 kebahagiaan), `haveChild` (nama pemain,
  maks 16 huruf, maks 5 anak), `trainChild` (1 AP, sekali per tahun, maks 5 kali), `childBonus`/`childBonusLabel`,
  `sanitizeChildName`/`childNameError`, `romanceYearlyEffects` (+6 EXP), `romanceYearlyHappiness`, `summarizeRomance`.
- **Warisan**: `src/game/legacy.ts` menambah `legacyChildBonus` dan `legacyFromState` menyimpan `partnerName` +
  `children`; `legacyBonus` menjumlahkan bonus stat anak ke generasi berikutnya.
- **Tahunan**: `endYear` memberi kebahagiaan/EXP dari keluarga dan mereset `latihanTahun` anak.
- **Reducer**: aksi baru `COURT_PARTNER`, `CHOOSE_PARTNER`, `MARRY_PARTNER`, `HAVE_CHILD`, `TRAIN_CHILD`;
  `createNewGame`/`createPlaceholderState` menyertakan `romance: emptyRomance()`.
- **Save v17** (`src/game/save.ts`): `validateRomance` + validasi `legacy.children`/`partnerName`; migrasi v1-v16
  memberi `romance` kosong dan menambah jurnal "Catatan Keluarga Baru".
- **UI**: `src/components/RomanceSection.tsx` (`RomanceSection` untuk panel Relationships: 8 kandidat, meter
  Kedekatan/Kepercayaan, tombol Dekati/Resmikan/Menikah; `FamilySection` untuk panel Lineage: input nama anak,
  tombol lahirkan/latih, pohon keluarga kamu -> pasangan -> anak, total warisan anak); copy "Pohon keluarga ...
  belum tersedia" diganti `FamilySection`; copy "Chemistry, Romance, dan Squad Members belum tersedia" dihapus.
- **Tes**: `src/game/romance.test.ts` (20 tes: data kandidat, pendekatan, lamaran, pernikahan, anak, latihan,
  efek tahunan, warisan); `src/game/save.test.ts` (+1 tes migrasi v16 -> v17, termasuk penolakan data rusak).

### Verifikasi Tahap 16

- `npx tsc -b` exit 0
- `npx vitest run --poolOptions.forks.maxForks=1 --poolOptions.forks.minForks=1` -> hijau (lihat ringkasan akhir)
- `npm run build` exit 0
- QA preview 360 px: Relationships menampilkan kandidat + kedekatan, Lineage menampilkan keluarga/pohon, 0 error konsol.
- Save v17; manifest aset tetap 678 kunci.

