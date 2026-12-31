# Black Clover: Kitab Takdirku — Tahap 1

Prototipe game web fan-made non-komersial berbahasa Indonesia: RPG kehidupan fantasi dengan pembuatan karakter,
masa bayi 0–5 lalu masa kecil 6–14, upacara grimoire, Chapter 1 (5 adegan), ujian masuk Magic Knights 5 bagian, duel 1v1 bergiliran,
Chapter 2 "Misi Pertama", Chapter 3 "Dungeon", dan Chapter 4 "Serangan Ibu Kota" (masing-masing 5 adegan, bisa dimulai dari dasbor setelah punya pasukan; tiap chapter terbuka setelah chapter sebelumnya selesai),
tawaran 9 pasukan, **Actions tahunan** (kalender Tahun 1, 12 AP/tahun, 8 aktivitas, **Akhiri Tahun** — satu giliran = satu tahun),
**shell teal/emas ala BitGrimoire** (rail profil kiri, bilah atas dengan jam dunia/AP, kolom kanan "Kisah Anda", bottom nav di layar kecil),
Jurnal Takdir, dan simpanan otomatis.

**Tahap 6–6.5:** peta dunia 4 kerajaan (14 lokasi, panel **Kingdom** + **Local**), perjalanan antar-lokasi
(biaya AP/Yul, gerbang syarat), serta syarat konten berbasis keluarga, lokasi, dan pangkat untuk event bulanan
(29/40), seluruh misi pasukan (9/9), dan aktivitas (6/8) — kartu terkunci selalu menampilkan alasannya.

**Tahap 7:** alternate timeline lewat peristiwa dunia bercabang (`src/data/worldEvents.json`,
`src/game/worldEvents.ts`, kartu **Peristiwa Dunia**): pilihan pemain mengubah flag dunia, pengaruh faksi,
relasi karakter kanon, akses lokasi (`akses_latihan-asta` → Hutan Penyihir), dan harga Toko Clover;
semuanya tercatat di Kronik `Alternatif` dengan sebab yang terlacak, plus `fallback` bila syarat tak terpenuhi.
Save naik ke **v12** (save v1–v11 dimigrasi otomatis).

**Tahap 8:** kematian & legacy (`src/game/lethal.ts`, `src/game/legacy.ts`, save **v13**): kematian hanya lewat
pertarungan mematikan berperingatan jelas (misi **Hadapi Sarang Iblis** melawan Iblis Reruntuhan; pengaturan
`deathRisk: legacy | safe`, bawaan `legacy`); kalah = gugur → epilog berisi ringkasan hidup (gelar, pencapaian,
relasi penting, aset, catatan sejarah) dan warisan yang lebih kaya (gelar keluarga, pusaka, 10% Yul, catatan sejarah);
Mode Aman membuat kekalahan hanya pingsan. Usia tua & pensiun tetap berakhir di epilog. Save v1–v12 dimigrasi otomatis.

**Tahap 9 (kalender tahunan & masa bayi, save v14):** permainan dimulai dari **bayi (usia 0)** lewat 6 peristiwa
`src/data/babyEvents.json` (usia 0–5, tanpa latihan tahunan) lalu masa kecil 6–14 seperti sebelumnya. Satu giliran =
**satu tahun**: AP **12 per tahun**, tombol **Akhiri Tahun** menaikkan usia +1, mencatat seluruh peristiwa dunia
bertanggal pada tahun yang selesai (berurutan), memproses peristiwa dunia bercabang tahunan, memulihkan 20% HP, dan
menggulir satu peristiwa tahunan. Hubungan kanon: sekali temu per tahun (jadwal bulan dibaca sepanjang tahun).
Save v1–v13 dimigrasi otomatis ke v14.

**Tahap 10–11 (aset pixel-art, paket 1–8):** paket `public/pixel-assets/` (626 berkas, manifest
`src/art/assets.ts`): 64×64 frame — 7 karakter, 5 monster beranimasi, 4 bos 128×128, 9 kapten original beranimasi,
16 unsur efek, 95 ikon atribut, 13 ikon barang, 10 ikon UI, grimoire atribut/kelangkaan/kerajaan, 8 NPC, 6 latar
pertarungan + cuaca, peta dunia, 9-slice UI, senjata/bangunan/benda — ditampilkan `image-rendering: pixelated`
oleh `PixelSprite`/`PixelIcon` di layar pertarungan (sprite pemain & lawan termasuk bos, efek, latar sesuai lokasi,
cuaca), Toko, Grimoire, relasi, profil, dsb. **11 kapten kanon** (Asta, Yuno, Yami, Nozel, Charlotte, Fuegoleon,
William, Dorothy, Jack, Rill, Kaiser) dipotong dari lembar gambar kapten ke `public/pixel-assets/captains/` dan
tampil di tawaran pasukan, panel Squad, serta relasi Asta/Yuno. Gambar gagal dimuat selalu jatuh ke tampilan lama.
Seluruh 678 aset paket juga bisa dilihat di **Ensiklopedia → Galeri Aset**; berkas pengembangan paket (`galeri.html`,
`DAFTAR_ASET.md`, `README_OPENCODE.md`, `preview.png`, `manifest.json` publik) disimpan di `docs/pixel-assets/` agar tidak
membebani `dist`. Layar & modal dimuat *lazy* (code-splitting); `dist` ± 2 MB, `public/pixel-assets` ± 1,1 MB.

**Tahap 13 (status tempur, bos, perlengkapan, grimoire khusus, warga, latar lokasi — save v15):** paket aset `(9)` (14 latar
lokasi, 18 ikon zirah/sepatu/jimat, `ui/judul.png`; total **655 kunci manifest** = 655 PNG) dijadikan mekanik: **5 status
tempur** (beku/lumpuh melewatkan giliran, terikat melarang kabur & −20% Defense, racun/terbakar/pendarahan DoT,
serang-naik +15% Magic Power, tahan-naik +25% Defense) dengan chip ikon di layar pertarungan; **3 bos baru**
(Golem Lumut, Raja Lendir, Serigala Bara) + 3 misi mematikan; **54 perlengkapan** (36 senjata + 18 zirah/sepatu/jimat)
yang bisa dibeli/dipakai/lepas/dijual di panel **Equipment**; **5 jenis grimoire khusus** (kegelapan/kosong/kuno/roh/suci)
diundi saat upacara; **8 peran warga** yang bisa ditemui 1× per tahun (1 AP) di panel Local; latar tiap lokasi untuk
Local & pertarungan, serta gambar judul di beranda. Save v1–v14 dimigrasi otomatis ke **v15**.

**Tahap 14 (aset cadangan kini dipakai di mekanik & UI — save tetap v15):** 7 potret karakter
(`characters/*/portrait.png`) tampil di kartu profil sesuai sprite pemain; 6 ikon UI (`hp`, `mana`, `flee`, `quest`,
`time`, `lock`) dipakai di HUD duel, tombol kabur, filter Misi, bilah tahun, dan menu terkunci; efek `heal` per unsur
tampil di panel Vitalitas setelah Berobat. **5 monster liar** (`monsters/{slime,wolf,golem,wraith,bandit}/`) menjadi
musuh nyata lewat 5 musuh baru di `enemies.json` dan 5 misi mematikan di `missions.json` (Lendir Rawa, Serigala Abu,
Golem Batu, Arwah Kabut, Bandit Jalanan; total 10 musuh & 17 misi); tampil di pertarungan dan Ensiklopedia → Monster
Liar. 5 latar `backgrounds/{clover,diamond,heart,spade,hutan-malam}.png` menjadi banner 4 kerajaan (panel Kingdom &
Ensiklopedia) serta latar encounter mematikan di Hutan Penyihir (`hutan-malam.png`). Seluruh grimoire — 9 jenis × 4
varian (sampul, terbuka, animasi buka, animasi melayang), 4 kerajaan × (6 tingkat + terbuka + buka + melayang), dan 6
tingkat umum (tertutup/terbuka) — tampil di Ensiklopedia → Atribut Grimoire; layar Grimoire memakai varian khusus.

**Tahap 14b (perbaikan bug & ikon/arena):** nomor misi di Actions kini urut 1..17 (bukan peringkat minimum);
TopBar menampilkan lokasi dunia saat misi mematikan; copy peringatan misi mematikan dibuat netral; `localMissions`
kini juga memuat misi yang daftar `lokasi`-nya mencakup tempat itu sehingga 5 misi monster baru muncul di panel
Local; teks jurnal memakai "tahun ini". Arena duel dirombak agar HUD dan kotak HP tidak saling menimpa di layar
360 px. Ikon pixel `icons/ui` dipakai lebih luas: HUD duel, log pertarungan, kunci jurus, pip Mana TopBar, statistik
`StatsPanel`/`RailProfile`, serta jam & aksi `LocalPanel` (selalu dengan fallback glyph). Tes naik menjadi
**385 tes, 29 berkas**.

**Tahap 14c (ikon pixel baru, status Pendarahan, audit copy):** 23 ikon UI pixel-art orisinal 24×24 ditambahkan ke
`public/pixel-assets/icons/ui/` (info, sparkles, bolt, coin, star, crown, flag, target, user, heart, book-open,
parchment, hourglass, compass, menu, settings, save, gift, smile, footprints, home, check, alert; total manifest
**678** kunci) dan otomatis dipakai `Icon` untuk ukuran ≥ 12 px, dengan fallback vektor pixelarticons bila gambar
gagal dimuat atau ikon terlalu kecil. Status **Pendarahan** kini benar-benar dapat diberikan: atribut `blood`,
`slash`, `sword`, `steel`, `bone`, `nail`, dan `spike` memicu DoT 4% Max HP per giliran (sebelumnya status ini tidak
pernah dipakai). Copy lama yang menyebut "Tahap 1 / tahap berikutnya" diperbarui agar sesuai kondisi game saat ini.
Tes naik menjadi **391 tes, 30 berkas**.

**Tahap 15 (Career, Market, event kehidupan & encounter perjalanan, pasukan — save v16):** panel **Career** membuka 5
karier tahunan (`guru`, `penjaga`, `pandai-besi`, `tabib`, `perwira`) dengan syarat usia/level/pangkat/pasukan/stat yang
ditampilkan sebagai checklist; gaji `gajiDasar + gajiPerLevel × (level − 1)` dibayarkan otomatis tiap Akhiri Tahun, dan
lembur (1 AP, sekali per tahun) memberi Yul/EXP/stat atau reputasi. Panel **Market** menjual 17 barang (3 barang dasar
selalu ada + 1 barang khas di masing-masing 14 lokasi) dengan Yul, kuota per tahun yang direset tiap Akhiri Tahun, efek
HP/Mana/stat/EXP, kebahagiaan, dan Ramuan Tabib yang menyembuhkan 1 luka (HP dijepit plafon luka). `monthlyEvents.json`
bertambah 4 event kehidupan (termasuk event khusus Black Bulls dengan syarat `squad`) dan 6 **encounter perjalanan**
(`perjalanan: true`) yang dipicu `travel()` setelah tiba bila belum ada peristiwa tertunda — event perjalanan tidak
pernah masuk pool event tahunan, dan kartunya juga tampil di panel Local. `squads.json` kini memuat `anggota` (rekan satu
pasukan: nama, peran, kutipan) yang tampil di panel Squad; 8 misi di `missions.json` punya `squad` sehingga hanya bisa
diambil anggota pasukan tersebut. Save v1–v15 dimigrasi otomatis ke **v16** (`actions.careerId: null`,
`actions.careerOvertimeYear: null`, `actions.marketBought: {}`). Tes naik menjadi **423 tes, 34 berkas**.

**Tahap 16 (Romansa, pernikahan, anak & pohon keluarga — save v17):** panel **Relationships** kini punya bagian
**Romansa** berisi 8 kandidat pasangan (`src/data/partners.json`: Noelle, Magna, Sister Lily, Sari, Kern, Lys, Mira,
Vela). Mendekati kandidat memakai 1 AP (sekali per tahun per kandidat, hanya di lokasi kandidat) dan menaikkan
**Kedekatan** serta **Kepercayaan** — tambahannya lebih besar bila sifat/asalmu cocok dengan kesukaannya. Setelah
kedekatan/kepercayaan/usia memenuhi syarat, hubungan bisa diresmikan (1 pasangan), lalu **menikah** (1 AP, +2 reputasi,
+kebahagiaan). Pasangan memberi kebahagiaan dan sedikit EXP tiap `Akhiri Tahun`. Setelah menikah, panel **Lineage**
membuka bagian **Keluarga**: anak bisa lahir dengan **nama pilihanmu** (maks 16 huruf, maksimal 5 anak), masing-masing
membawa **warisan stat** dari pasangan yang bisa diperbesar lewat **latihan** (1 AP, sekali per tahun, maksimal 5 kali).
Pohon keluarga (kamu → pasangan → anak) dan total warisan anak tampil di panel itu, dan pasangan + anak ikut terbawa ke
generasi berikutnya lewat `legacyBonus`. Save v1–v16 dimigrasi otomatis ke **v17**: simpan lama mendapat
`romance` kosong (tanpa pasangan/anak) plus catatan jurnal "Catatan Keluarga Baru" agar pemain tahu fitur ini ada.
Tes naik menjadi **444 tes, 35 berkas**.

**Tahap 17 (Rebirth/prestige ala BitGrimoire — save v18):** setelah epilog, tombol **Mulai Kehidupan Berikutnya (Rebirth)**
membuka layar **Rebirth** (`src/screens/RebirthScreen.tsx`) sebelum pembuatan karakter. Pemain memilih **1 dari 6 klan**
(`src/data/clans.json`), **1 dari 5 ras** (`src/data/races.json`, ada bonus dan penalti), lalu mengundi **1 dari 8 trait
permanen** (`src/data/traits.json`, berbobot kelangkaan tidak-biasa hingga mitos). Bonus klan/ras/trait **menumpuk secara
aditif** di atas warisan lama (bonus per generasi, pangkat tertinggi, warisan anak, Yul) dan **tanpa batas jumlah rebirth**;
trait yang sudah dimiliki tidak terundi lagi sampai semua trait terkumpul. Rebirth bisa dilewati (tetap membawa warisan
lama). Hasilnya tampil di profil (klan, ras keluarga, trait), kartu Warisan dasbor, epilog, dan panel warisan pembuatan
karakter. Logika murni di `src/game/rebirth.ts` (24 tes di `rebirth.test.ts`), aksi reducer `REBIRTH_APPLY`/`REBIRTH_SKIP`/
`REBIRTH_CONFIRM`. Save v1–v17 dimigrasi otomatis ke **v18**: `legacy.rebirths: 0`, `clanId: null`, `raceId: null`,
`traits: []`, plus catatan jurnal "Rebirth Keluarga Tersedia". Tes naik menjadi **469 tes, 36 berkas**.

**Tahap 18 (Upacara Takdir — spin pembuka ala BitGrimoire, save tetap v18):** saat memulai permainan baru (atau
kehidupan penerus) layar penuh **Upacara Takdir** (`src/components/DestinyCeremony.tsx`) langsung terbuka sebelum
formulir pembuatan karakter. Pemain mengundi **Grimoire (Atribut)**, **Sifat**, dan **Asal Keluarga** sekaligus dengan
**5 putaran + 1 per rebirth**: tiap slot bisa **dikunci** agar tidak ikut terundi ulang, ada animasi putar dan reveal
kelangkaan, lalu hasilnya bisa **diterima** atau diubah lewat **Pilih Manual** (formulir tetap bisa disunting bebas, dan
tombol "Buka Upacara Takdir" di panel samping membuka layar itu lagi selama putaran tersisa). Logika murni berbasis
`rngState` ada di `src/game/destiny.ts` (9 tes di `destiny.test.ts`). Tidak mengubah struktur simpan. Tes naik menjadi
**478 tes, 37 berkas**.

**Tahap 19 (Ringkasan "Tahun telah berlalu" + reveal Naik Level, save tetap v18):** setiap kali `Akhiri Tahun` menaikkan
tahun di dashboard, `GameContext` mendeteksi pergantian tahun dan menampilkan modal **Tahun {lama} telah berlalu**
(`src/components/YearRecapModal.tsx`): usia lama → baru, blok **Naik Level!** (`Lv lama → Lv baru`, chip `+N Poin Atribut`
dan `+N Poin Skill`) atau pesan belum naik level, chip promosi pangkat, chip perubahan statistik (hijau naik / merah turun),
daftar catatan jurnal baru (maks 6 + hitungan sisanya), serta tombol **Buka Jurnal** dan **Lanjutkan Perjalanan** (Esc ikut
menutup). Logika murni ada di `src/game/recap.ts` (`buildYearRecap`, `isYearRollover`, `recapChangeLabel`,
`recapChangeTone`; 5 tes di `recap.test.ts`). Tidak mengubah struktur simpan. Tes naik menjadi **483 tes, 38 berkas**.

**Tahap 20 (COMING UP — milestone terdekat, save tetap v18):** panel **Coming Up** di menu samping (dan kartu ringkas di
dasbor) menampilkan milestone terdekat — naik pangkat, level berikutnya, keluarga (menemukan pasangan → menikah → anak →
latihan), karier tahunan, dan warisan di usia 60 — lengkap dengan bilah progres, persen, dan tombol pintasan ke panel
terkait. Logika murni di `src/game/comingUp.ts` (`comingUpList`, `featuredMilestone`, `yearsUntilOldAge`; 6 tes di
`comingUp.test.ts`).

**Tahap 21 (Peluang Takdir — layar daftar peluang, save tetap v18):** layar penuh **Peluang Takdir**
(`src/components/OddsScreen.tsx`) menampilkan tabel peluang undian untuk Grimoire (95 atribut), Sifat (27), dan Asal
Keluarga (4), dengan tab slot, tab kelangkaan berisi total persen (Umum sampai Legendaris/Mitos), bilah peluang per baris,
dan angka desimal koma. Dibuka dari tombol "Lihat Peluang" di Upacara Takdir dan "Peluang Takdir" di layar Buat Karakter.
Logika murni di `src/game/odds.ts` (`oddsTable`, `oddsTables`, `filterOdds`, `formatOddsChance`; 6 tes di `odds.test.ts`).

**Tahap 22 (Tindakan Tahun Ini bertab di dasbor, save tetap v18):** bagian "Tindakan Tahun Ini" di dasbor kini bertab
**Semua / Latihan / Pekerjaan / Istirahat / Belajar** dan kartu aktivitasnya langsung bisa dijalankan dari dasbor (mini-game
Timing seperti di panel Actions, `DO_ACTIVITY`, toast hasil, sisa AP). Tombol "Misi & Aksi Lain" tetap membuka panel Actions.
Komponen `src/components/QuickActions.tsx`. Tes tetap **495 tes, 40 berkas**.

**Tahap 23 (Mode Sandbox — main bebas dari beranda, save tetap v18):** tombol **Sandbox** di beranda membuka dialog
pengaturan karakter (nama, atribut Grimoire, sifat, asal keluarga, pangkat, usia 6–59, level 1–60, Yul 0–999.999) lalu
langsung memulai permainan di dasbor dengan AP penuh. State Sandbox ditandai `flags.sandbox` dan disimpan otomatis di kunci
terpisah **`bcktk:sandbox`**, sehingga simpanan utama (`bcktk:autosave`) dan arsip warisan (`bcktk:legacy`) tidak tersentuh;
beranda menampilkan tombol **Lanjutkan Sandbox** bila ada, dan bilah atas memberi lencana SANDBOX di layar lebar. Logika
murni di `src/game/sandbox.ts` (`createSandboxState`, `sanitizeSandboxConfig`, `defaultSandboxConfig`, `isSandbox`,
`sandboxSummary`; 6 tes di `sandbox.test.ts`). Tes naik menjadi **501 tes, 41 berkas**.

**Tahap 24 (Musik latar sintetis Web Audio, save tetap v18):** musik latar ambient dibuat langsung di browser tanpa berkas
audio (`src/game/bgm.ts`): pola deterministik 16 detik berisi pad akor (Dm–Bb–F–C) dan melodi pentatonik D, volume pelan,
dijadwalkan berulang dan ditutup rapi saat dimatikan. Sakelar baru **"Musik latar (Web Audio)"** di Pengaturan
(`Settings.music`, bawaan aktif) mengikuti sakelar Efek suara; pengaturan lama dimigrasi otomatis dengan `music: true`.
3 tes di `bgm.test.ts` (pola, rentang nada, keamanan tanpa Web Audio). Tes naik menjadi **504 tes, 42 berkas**.

**Tahap 25 (Property — properti & tempat tinggal, save v19):** panel **Property** di menu samping (grup Orang & Tempat)
menampilkan 5 properti Clover Kingdom dari `src/data/properties.json` (Kamar Sewa Hage hingga Vila Bangsawan). Beli dengan
Yul lewat aksi `BUY_PROPERTY`; pembelian memberi reputasi sekali dan mencatat jurnal. Setiap `Akhiri Tahun` semua properti
milikmu membayar **pendapatan sewa** dan **tambahan kebahagiaan** (tercatat di jurnal dan ringkasan tahun). Properti bisa
dijual kembali lewat `SELL_PROPERTY` seharga 70% harga beli (reputasi tidak ditarik). Goals mendapat sasaran "Membeli
properti pertama". Logika murni di `src/game/property.ts` (`ownedProperties`, `propertyLockReason`, `buyProperty`,
`sellProperty`, `propertyYearlyIncome`, `propertyYearlyHappiness`, `propertySellValue`; 8 tes di `property.test.ts`).
Save v1–v18 dimigrasi otomatis ke **v19** (`actions.properties: []` + jurnal "Properti Tersedia"). Tes naik menjadi
**512 tes, 43 berkas**.

**Tahap 26 (Chapter 2 — Misi Pertama, save v20):** setelah bergabung dengan pasukan, kartu **Chapter 2 · Misi Pertama** di
dasbor membuka cerita 5 adegan (`src/data/chapter2.json`): perintah misi, desa perbatasan yang diserang penyihir Diamond
Kingdom, evakuasi warga, pertarungan di bukit kristal, dan fajar di desa. Tiap adegan punya 3 pilihan dengan efek stat,
flag cerita, dan catatan jurnal Keputusan; logika ada di `src/data/chapter2.json` + `src/game/chapter2.ts`. Menyelesaikan
adegan terakhir lewat aksi `STORY_CONTINUE` mengembalikan ke dasbor dengan hadiah sekali saja (Reputasi +6, EXP +60,
Yul +150, 3 Clover, 1 misi pasukan tercatat), flag `chapter2Done`, jurnal Pencapaian "Misi Pertama Selesai", goal Chapter 2
tuntas, dan tidak bisa diulang. `StoryState` mendapat `chapter: 1 | 2`; `START_CHAPTER2` hanya berlaku di dasbor dengan
pasukan dan belum selesai. Save v1–v19 dimigrasi otomatis ke **v20** (`story.chapter: 1` + jurnal "Chapter 2 Tersedia").
Tes naik menjadi **518 tes, 44 berkas**.

**Tahap 27 (Chapter 3 — Dungeon, save v21):** setelah Chapter 2 selesai, kartu **Chapter 3 · Dungeon** di dasbor membuka
cerita 5 adegan (`src/data/chapter3.json`): undangan ke reruntuhan, gerbang jebakan, aula harta, pertarungan melawan
penyihir kristal Diamond Kingdom (Mars), dan harta yang dibawa pulang. Tiap adegan punya 3 pilihan dengan efek stat, flag
cerita (`c3_*`), dan catatan jurnal Keputusan. Menyelesaikan adegan terakhir lewat aksi `STORY_CONTINUE` mengembalikan ke
dasbor dengan hadiah sekali saja (Reputasi +8, EXP +90, Yul +250, 4 Clover, 1 misi pasukan tercatat), flag `chapter3Done`,
jurnal Pencapaian "Eksplorasi Dungeon Selesai", goal dan roadmap Chapter 3 selesai, dan tidak bisa diulang. `StoryState`
mendapat `chapter: 1 | 2 | 3`; `START_CHAPTER3` hanya berlaku di dasbor dengan pasukan, Chapter 2 selesai, dan belum
menyelesaikan Chapter 3. Save v1–v20 dimigrasi otomatis ke **v21** (chapter 2/3 dipertahankan, simpan lama tetap Chapter 1,
plus jurnal "Chapter 3 Tersedia"). Tes naik menjadi **524 tes, 45 berkas**.

**Tahap 28 (Chapter 4 — Serangan Ibu Kota, save v22):** setelah Chapter 3 selesai, kartu **Chapter 4 · Serangan Ibu Kota** di
dasbor membuka cerita 5 adegan (`src/data/chapter4.json`): undangan penghargaan di ibu kota, upacara di aula kristal, ledakan
gerbang oleh Eye of the Midnight Sun, pertarungan melawan penyihir bertopeng, dan fajar setelah serangan. Tiap adegan punya
3 pilihan dengan efek stat, flag cerita (`c4_*`), dan catatan jurnal Keputusan. Menyelesaikan adegan terakhir lewat aksi
`STORY_CONTINUE` mengembalikan ke dasbor dengan hadiah sekali saja (Reputasi +10, EXP +120, Yul +350, 5 Clover, 1 misi
pasukan tercatat), flag `chapter4Done`, jurnal Pencapaian "Serangan Ibu Kota Digagalkan", goal dan roadmap Chapter 4 selesai,
dan tidak bisa diulang. `StoryState` mendapat `chapter: 1 | 2 | 3 | 4`; `START_CHAPTER4` hanya berlaku di dasbor dengan
pasukan, Chapter 3 selesai, dan belum menyelesaikan Chapter 4. Save v1–v21 dimigrasi otomatis ke **v22** (chapter 2–4
dipertahankan, simpan lama tetap Chapter 1, plus jurnal "Chapter 4 Tersedia"). Tes naik menjadi **530 tes, 46 berkas**.

**Tahap 29 (Chapter 5 — Kuil Bawah Laut, save v23):** setelah Chapter 4 selesai, kartu **Chapter 5 · Kuil Bawah Laut** di
dasbor membuka cerita 5 adegan (`src/data/chapter5.json`): kabar kuil di dasar laut, pintu batu sihir, jebakan arus,
pertarungan melawan Vetto, dan batu sihir serta kutukan. Tiap adegan punya 3 pilihan dengan efek stat, flag cerita (`c5_*`),
dan catatan jurnal Keputusan. Menyelesaikan adegan terakhir lewat aksi `STORY_CONTINUE` mengembalikan ke dasbor dengan hadiah
sekali saja (Reputasi +12, EXP +150, Yul +420, 6 Clover, 1 misi pasukan tercatat), flag `chapter5Done`, jurnal Pencapaian
"Kuil Bawah Laut Tersegel", goal dan roadmap Chapter 5 selesai, dan tidak bisa diulang. `StoryState` mendapat
`chapter: 1 | 2 | 3 | 4 | 5`; `START_CHAPTER5` hanya berlaku di dasbor dengan pasukan, Chapter 4 selesai, dan belum
menyelesaikan Chapter 5. Save v1–v22 dimigrasi otomatis ke **v23** (chapter 2–5 dipertahankan, simpan lama tetap Chapter 1,
plus jurnal "Chapter 5 Tersedia"). Tes naik menjadi **536 tes, 47 berkas**.

**Tahap 30 (Chapter 6 — Hutan Penyihir, save v24):** setelah Chapter 5 selesai, kartu **Chapter 6 · Hutan Penyihir** di
dasbor membuka cerita 5 adegan (`src/data/chapter6.json`): jalan menuju hutan, desa para penyihir, invasi Diamond Kingdom,
Fana dan roh Salamander, serta penawar dan kembali ke markas. Tiap adegan punya 3 pilihan dengan efek stat, flag cerita
(`c6_*`), dan catatan jurnal Keputusan. Menyelesaikan adegan terakhir lewat aksi `STORY_CONTINUE` mengembalikan ke dasbor
dengan hadiah sekali saja (Reputasi +14, EXP +170, Yul +480, 7 Clover, 1 misi pasukan tercatat), flag `chapter6Done`,
jurnal Pencapaian "Hutan Penyihir Ditembus", goal dan roadmap Chapter 6 selesai, dan tidak bisa diulang. `StoryState`
mendapat `chapter: 1 | 2 | 3 | 4 | 5 | 6`; `START_CHAPTER6` hanya berlaku di dasbor dengan pasukan, Chapter 5 selesai, dan
belum menyelesaikan Chapter 6. Save v1–v23 dimigrasi otomatis ke **v24** (chapter 2–6 dipertahankan, simpan lama tetap
Chapter 1, plus jurnal "Chapter 6 Tersedia"). Tes naik menjadi **542 tes, 48 berkas**.

**Tahap 31 (Chapter 7 — Royal Knights, save v25):** setelah Chapter 6 selesai, kartu **Chapter 7 · Royal Knights** di
dasbor membuka cerita 5 adegan (`src/data/chapter7.json`): seleksi Royal Knights, turnamen seleksi, pasukan terpilih,
penyerbuan markas Eye of the Midnight Sun, serta rahasia grimoire Patry. Tiap adegan punya 3 pilihan dengan efek stat,
flag cerita (`c7_*`), dan catatan jurnal Keputusan. Menyelesaikan adegan terakhir lewat aksi `STORY_CONTINUE`
mengembalikan ke dasbor dengan hadiah sekali saja (Reputasi +16, EXP +190, Yul +540, 8 Clover, 1 misi pasukan tercatat),
flag `chapter7Done`, jurnal Pencapaian "Royal Knights Terbentuk", goal dan roadmap Chapter 7 selesai, dan tidak bisa
diulang. `StoryState` mendapat `chapter: 1 | 2 | 3 | 4 | 5 | 6 | 7`; `START_CHAPTER7` hanya berlaku di dasbor dengan
pasukan, Chapter 6 selesai, dan belum menyelesaikan Chapter 7. Save v1–v24 dimigrasi otomatis ke **v25** (chapter 2–7
dipertahankan, simpan lama tetap Chapter 1, plus jurnal "Chapter 7 Tersedia"). Tes naik menjadi **548 tes, 49 berkas**.

**Tahap 32 (Chapter 8 — Reinkarnasi Elf, save v26):** setelah Chapter 7 selesai, kartu **Chapter 8 · Reinkarnasi Elf** di
dasbor membuka cerita 5 adegan (`src/data/chapter8.json`): gelombang reinkarnasi Elf yang mengambil alih tubuh penyihir Clover,
penyihir yang dirasuki, hutan terlarang para Elf, iblis Zagred sebagai dalang di balik altar, dan pembebasan para penyihir.
Tiap adegan punya 3 pilihan dengan efek stat, flag cerita (`c8_*`), dan catatan jurnal Keputusan. Menyelesaikan adegan
terakhir lewat aksi `STORY_CONTINUE` mengembalikan ke dasbor dengan hadiah sekali saja (Reputasi +18, EXP +210, Yul +600,
9 Clover, 1 misi pasukan tercatat), flag `chapter8Done`, jurnal Pencapaian "Reinkarnasi Elf Berakhir", goal dan roadmap
Chapter 8 selesai, dan tidak bisa diulang. `StoryState` mendapat `chapter: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8`; `START_CHAPTER8`
hanya berlaku di dasbor dengan pasukan, Chapter 7 selesai, dan belum menyelesaikan Chapter 8. Save v1–v25 dimigrasi otomatis
ke **v26** (chapter 2–8 dipertahankan, simpan lama tetap Chapter 1, plus jurnal "Chapter 8 Tersedia"). Tes naik menjadi
**554 tes, 50 berkas**.

**Tahap 33 (Chapter 9 — Heart Kingdom, save v27):** setelah Chapter 8 selesai, kartu **Chapter 9 · Heart Kingdom** di
dasbor membuka cerita 5 adegan (`src/data/chapter9.json`): pengadilan Magic Parliament, latihan bersama para roh penjaga
Heart Kingdom, serangan Dark Triad dari Spade Kingdom, pertempuran di jembatan perbatasan, dan janji melindungi Heart
Kingdom. Tiap adegan punya 3 pilihan dengan efek stat, flag cerita (`c9_*`), dan catatan jurnal Keputusan. Menyelesaikan
adegan terakhir lewat aksi `STORY_CONTINUE` mengembalikan ke dasbor dengan hadiah sekali saja (Reputasi +20, EXP +230,
Yul +660, 10 Clover, 1 misi pasukan tercatat), flag `chapter9Done`, jurnal Pencapaian "Heart Kingdom Terlindungi", goal
dan roadmap Chapter 9 selesai, dan tidak bisa diulang. `StoryState` mendapat
`chapter: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9`; `START_CHAPTER9` hanya berlaku di dasbor dengan pasukan, Chapter 8 selesai,
dan belum menyelesaikan Chapter 9. Save v1–v26 dimigrasi otomatis ke **v27** (chapter 2–9 dipertahankan, simpan lama tetap
Chapter 1, plus jurnal "Chapter 9 Tersedia"). Tes naik menjadi **560 tes, 51 berkas**.

**Tahap 34 (Chapter 10 — Spade Kingdom, save v28):** setelah Chapter 9 selesai, kartu **Chapter 10 · Spade Kingdom** di
dasbor membuka cerita 5 adegan (`src/data/chapter10.json`): rencana penyelamatan para kapten, penyusupan gerbang Spade
Kingdom, pertemuan dengan tiga iblis Dark Triad (Dante, Vanica, Zenon), pembebasan kapten dari segel kristal, dan
kepulangan ke Kerajaan Clover. Tiap adegan punya 3 pilihan dengan efek stat, flag cerita (`c10_*`), dan catatan jurnal
Keputusan. Menyelesaikan adegan terakhir lewat aksi `STORY_CONTINUE` mengembalikan ke dasbor dengan hadiah sekali saja
(Reputasi +22, EXP +250, Yul +720, 11 Clover, 1 misi pasukan tercatat), flag `chapter10Done`, jurnal Pencapaian "Operasi
Spade Berhasil", goal dan roadmap Chapter 10 selesai, dan tidak bisa diulang. `StoryState` mendapat
`chapter: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10`; `START_CHAPTER10` hanya berlaku di dasbor dengan pasukan, Chapter 9
selesai, dan belum menyelesaikan Chapter 10. Save v1–v27 dimigrasi otomatis ke **v28** (chapter 2–10 dipertahankan, simpan
lama tetap Chapter 1, plus jurnal "Chapter 10 Tersedia"). Tes naik menjadi **566 tes, 52 berkas**.

**Tahap 35 (Chapter 11 — Takdir Terakhir, save v29):** setelah Chapter 10 selesai, kartu **Chapter 11 · Takdir Terakhir** di
dasbor membuka cerita 5 adegan (`src/data/chapter11.json`): bayangan Lucius Zogratis di balik Dark Triad, penyusupan gerbang
istana Kerajaan Clover, konfrontasi dengan Lucius, perang takdir di menara, dan fajar di Kerajaan Clover. Tiap adegan punya 3
pilihan dengan efek stat, flag cerita (`c11_*`), dan catatan jurnal Keputusan. Menyelesaikan adegan terakhir lewat aksi
`STORY_CONTINUE` mengembalikan ke dasbor dengan hadiah sekali saja (Reputasi +24, EXP +270, Yul +780, 12 Clover, 1 misi
pasukan tercatat), flag `chapter11Done`, jurnal Pencapaian "Takdir Terakhir Dituntaskan", goal dan roadmap Chapter 11
selesai, dan tidak bisa diulang. `StoryState` mendapat `chapter: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11`;
`START_CHAPTER11` hanya berlaku di dasbor dengan pasukan, Chapter 10 selesai, dan belum menyelesaikan Chapter 11. Save
v1–v28 dimigrasi otomatis ke **v29** (chapter 2–11 dipertahankan, simpan lama tetap Chapter 1, plus jurnal "Chapter 11
Tersedia"). Tes naik menjadi **572 tes, 53 berkas**. Semua 11 chapter cerita kini dapat dimainkan.

**Tahap 36 (Party & Roh Iblis, save v30):** panel baru **Party & Roh** di sidebar untuk memilih satu rekan
seperjuangan aktif dan mengikat kontrak dengan roh/iblis. `src/data/partyCompanions.json` berisi 14 rekan —
7 karakter kanon (`asta`, `yuno`, `noelle`, `magna`, `sister-lily`, `nash`, `father-orsi`, terbuka lewat pertemuan
dan ambang kepercayaan/kedekatan di Relationships) dan 7 rekan pasukan (`luck`, `vanessa`, `klaus`, `mimosa`,
`leopold`, `sol`, terbuka lewat pasukan yang cocok dan pangkat minimum). `src/data/spirits.json` berisi 6 roh & iblis
(Salamander, Undine, Sylph, Gnome, Zagred, Liebe) yang syaratnya flag chapter (`chapter3Done`–`chapter10Done`).
Rekan aktif + roh aktif memberi bonus stat (Max HP, Max Mana, Magic Power, Defense, Speed, Luck) yang diterapkan di
pertarungan misi mematikan dan duel ujian, serta masing-masing satu bantuan sekali pakai per pertarungan
(`strike` menyerang dengan Magic Power rekan, `heal` memulihkan % Max HP, `buff` memberi Serang Naik + mana,
`guard` memberi Tahan Naik + bertahan + heal). Logika murni ada di `src/game/party.ts`; aksi reducer
`PARTY_SET_COMPANION`, `SPIRIT_CONTRACT`, `SPIRIT_SET_ACTIVE`; bantuan tampil sebagai tombol di dialog aksi
pertarungan. Save v1–v29 dimigrasi otomatis ke **v30** (`party: { companion: null, spirits: [], activeSpirit: null }`
plus jurnal "Rekan & Roh Iblis Tersedia"). Tes naik menjadi **582 tes, 54 berkas**.

**Tahap 37 (Relationships penuh, save v31):** panel **Relationships** kini menampilkan seksi **Chemistry** dan **Squad Members**.
`src/data/chemistry.json` berisi 12 pasangan chemistry (id diselaraskan dengan karakter kanon & anggota pasukan) yang aktif
begitu salah satu karakternya dikenal (ditemui sebagai karakter kanon atau pernah berlatih). Tiap chemistry memberi bonus stat
pasif nyata yang digabung dengan bonus `partyBonus` lewat `totalBattleBonus` dan diterapkan di duel ujian serta misi mematikan.
`src/data/squads.json` tiap anggota kini punya `id`; pemain yang sudah bergabung dengan pasukan bisa mengajak anggotanya
**Latih** berbiaya 1 AP sekali per tahun (maksimal 5 sesi). Ikatan naik bertahap (Rekan Latihan → Kawan Dekat → Satu Jiwa)
dan tiap tingkat memberi bonus Max HP +5, Defense +1, Luck +1. Logika murni ada di `src/game/relationships.ts`; aksi
reducer `TRAIN_SQUAD_MEMBER`; state baru `squadBonds`; save v1–v30 dimigrasi otomatis ke **v31** (plus jurnal
"Chemistry & Squad Members Tersedia"). Tes naik menjadi **589 tes, 55 berkas**.

**Tahap 38 (Kronik alternatif lanjutan, save v32):** peristiwa dunia bercabang kini berantai. Enam peristiwa baru di
`src/data/worldEvents.json` (total 8) membuka babak lanjutan dari pilihan sebelumnya — Hutan Penyihir → Balas Budi Hutan
→ Jalur Latihan Resmi, Reformasi Clover → Sidang Raja Baru, ditambah Mimbar Pemilihan Kepala Kerajaan, Legiun Diamond
Menyerang Perbatasan, dan Bisikan dari Kegelapan. Tiap pilihan disimpan di `world.branchChoices` (id → indeks) sebagai
dasar babak berikutnya dan ringkasan **Jalur Alternatif** di panel Kronik Kerajaan (`takenAlternativePaths`,
`alternativeBranchStats` di `src/game/worldEvents.ts`). Save v1–v31 dimigrasi otomatis ke **v32** (plus jurnal
"Kronik Alternatif Lanjutan"). Tes naik menjadi **594 tes, 56 berkas**.

**Tahap 39 (Grimoire khusus playable, save v33):** 14 grimoire khusus di `SPECIAL_GRIMOIRES` (Anti-Sihir, 5 bentuk iblis, 8 bentuk True Magic) kini dapat diperoleh lewat **Ritual Grimoire Khusus** di panel Grimoire & Skills setelah grimoire terbuka. Ritual tidak diundi: syarat level, pangkat, statistik, biaya Yul, dan AP ditampilkan per syarat dan hasilnya pasti. Jenis grimoire baru `iblis`, `sejati`, dan `anti-sihir` memberi bonus tempur nyata lewat `GRIMOIRE_JENIS_INFO` (Magic Power, Max Mana, Defense, Luck, atau EXP). Atribut `anti-magic` tetap bukan atribut awal. Logika murni ada di `src/game/specialGrimoires.ts`; aksi reducer `SPECIAL_GRIMOIRE_RITUAL`; state baru `grimoire.specialId`; save v1–v32 dimigrasi otomatis ke **v33** (plus jurnal "Grimoire Khusus Tersedia"). Tes naik menjadi **600 tes, 57 berkas**.

**Tahap 40 (Ekonomi lanjutan, save v34):** dua fitur ekonomi baru. **Usaha** (`src/data/businesses.json`, 5 usaha) dibuka dengan Yul dan syarat level + reputasi, memberi pendapatan bersih (pendapatan kotor dikurangi biaya operasional) dan kebahagiaan tiap Akhiri Tahun, serta dapat dijual kembali sebesar 60% harga beli. **Pasar Lanjutan** (`src/data/tradeGoods.json`, 5 komoditas) dibeli di kota sumber dengan kuota tahunan lalu dijual untung di kota tujuan. Panel Property memuat seksi Usaha & Bisnis; panel Market memiliki tab Pasar Lokal / Pasar Lanjutan. Logika murni ada di `src/game/business.ts` dan `src/game/trade.ts`; aksi reducer `BUY_BUSINESS`, `SELL_BUSINESS`, `BUY_TRADE_GOOD`, `SELL_TRADE_GOOD`; state baru `actions.businesses`, `actions.tradeStock`, `actions.tradeBought`; save v1–v33 dimigrasi otomatis ke **v34** (plus jurnal "Usaha & Pasar Lanjutan Tersedia").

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
| `npm test` | Menjalankan seluruh tes Vitest sekali jalan (582 tes, 54 berkas). |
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
7. **Actions (kalender bulanan)**: tiap bulan punya 3 AP untuk 8 aktivitas deterministik di 4 kategori (Latihan, Pekerjaan,
   Istirahat, Belajar); hadiah (Yul, stat, EXP) tampil sebelum memilih. **Akhiri Bulan** mengisi ulang AP; melewati Bulan 12
   menaikkan Tahun dan Usia. Di awal bulan baru muncul **Peristiwa Bulan Ini** (pilihan ganda yang mengubah stat,
   kebahagiaan, Clover, atau Putaran Takdir). Tab **Misi Pasukan** berisi 8 misi bertingkat: selesaikan misi untuk reputasi
   dan naik pangkat (Junior Kelas 5 → Knight Senior → Kandidat Wizard King → **Wizard King**). Kartu ringkas "Aksi Bulan Ini" juga tampil di dasbor.
7b. **Chapter 2 — Misi Pertama**: mulai dari kartu di dasbor setelah punya pasukan; 5 adegan visual novel, tiap adegan
  3 pilihan berefek stat/flag/jurnal, lalu kembali ke dasbor dengan hadiah (sekali saja) dan roadmap Chapter 2 berstatus selesai.
7c. **Chapter 3 — Dungeon**: terbuka setelah Chapter 2 selesai; 5 adegan visual novel di reruntuhan kuno menghadapi Mars,
  tiap adegan 3 pilihan berefek stat/flag/jurnal, lalu kembali ke dasbor dengan hadiah (sekali saja) dan roadmap Chapter 3 selesai.
7d. **Chapter 4 — Serangan Ibu Kota**: terbuka setelah Chapter 3 selesai; 5 adegan visual novel saat upacara penghargaan diserang
  Eye of the Midnight Sun, tiap adegan 3 pilihan berefek stat/flag/jurnal, lalu kembali ke dasbor dengan hadiah (sekali saja) dan roadmap Chapter 4 selesai.
7e. **Chapter 5 — Kuil Bawah Laut**: terbuka setelah Chapter 4 selesai; 5 adegan visual novel di kuil dasar laut merebut batu sihir
  dari Vetto, tiap adegan 3 pilihan berefek stat/flag/jurnal, lalu kembali ke dasbor dengan hadiah (sekali saja) dan roadmap Chapter 5 selesai.
7f. **Chapter 6 — Hutan Penyihir**: terbuka setelah Chapter 5 selesai; 5 adegan visual novel mencari penawar kutukan di desa penyihir,
  menghadapi invasi Diamond Kingdom dan Fana, tiap adegan 3 pilihan berefek stat/flag/jurnal, lalu kembali ke dasbor dengan hadiah (sekali saja) dan roadmap Chapter 6 selesai.
7g. **Chapter 7 — Royal Knights**: terbuka setelah Chapter 6 selesai; 5 adegan visual novel seleksi Royal Knights, penyerbuan markas Eye of the Midnight Sun, dan Patry,
  tiap adegan 3 pilihan berefek stat/flag/jurnal, lalu kembali ke dasbor dengan hadiah (sekali saja) dan roadmap Chapter 7 selesai.
7h. **Chapter 8 — Reinkarnasi Elf**: terbuka setelah Chapter 7 selesai; 5 adegan visual novel reinkarnasi Elf, hutan terlarang, iblis Zagred, dan pembebasan para penyihir,
  tiap adegan 3 pilihan berefek stat/flag/jurnal, lalu kembali ke dasbor dengan hadiah (sekali saja) dan roadmap Chapter 8 selesai.
7i. **Chapter 9 — Heart Kingdom**: terbuka setelah Chapter 8 selesai; 5 adegan visual novel pengadilan Magic Parliament, latihan bersama roh penjaga, serangan Dark Triad, pertempuran di perbatasan, dan janji melindungi Heart Kingdom,
  tiap adegan 3 pilihan berefek stat/flag/jurnal, lalu kembali ke dasbor dengan hadiah (sekali saja) dan roadmap Chapter 9 selesai.
7j. **Chapter 10 — Spade Kingdom**: terbuka setelah Chapter 9 selesai; 5 adegan visual novel operasi penyelamatan kapten, penyusupan benteng Spade Kingdom, Dante/Vanica/Zenon, pembebasan segel kristal, dan kepulangan ke Kerajaan Clover,
  tiap adegan 3 pilihan berefek stat/flag/jurnal, lalu kembali ke dasbor dengan hadiah (sekali saja) dan roadmap Chapter 10 selesai.
7k. **Chapter 11 — Takdir Terakhir**: terbuka setelah Chapter 10 selesai; 5 adegan visual novel bayangan Lucius Zogratis, penyusupan istana Kerajaan Clover, konfrontasi Lucius, perang takdir, dan fajar di Kerajaan Clover,
  tiap adegan 3 pilihan berefek stat/flag/jurnal, lalu kembali ke dasbor dengan hadiah (sekali saja) dan roadmap Chapter 11 selesai.
8. **Dasbor karakter**: alokasi poin atribut, grimoire & jurus, rapor ujian, roadmap Chapter 2–11 (aktif/selesai), Jurnal Takdir,
   simpan/muat 3 slot, ekspor/impor JSON. Rail kanan menampilkan Health, **Kebahagiaan**, EXP, daun grimoire, Clover, dan Yul,
   serta tombol **Kode** untuk menukar kode hadiah (Yul, Clover, Putaran Takdir, Putaran Diberkati).
8b. **Putaran Takdir** di layar pembuatan karakter: mengacak Asal, Sifat, dan Atribut sekaligus (maks. 3 putaran per karakter).
8c. **Party & Roh** (panel sidebar): pilih rekan seperjuangan yang sudah terbuka (rekan kanon lewat kepercayaan/kedekatan di
   Relationships, rekan pasukan lewat pasukan + pangkat) dan ikat kontrak dengan roh/iblis yang syarat chapternya selesai.
   Rekan aktif & roh aktif memberi bonus stat pasif dan satu tombol bantuan sekali pakai di pertarungan.
8d. **Relationships** (panel sidebar): relasi karakter kanon dengan dialog bercabang, **Chemistry** (12 pasangan dengan bonus
   stat pasif setelah salah satu karakternya dikenal), **Squad Members** pasukan pemain dengan tombol **Latih** (1 AP, sekali
   per tahun, maks. 5 sesi) yang mempererat ikatan dan memberi bonus Max HP/Defense/Luck, serta romansa & keluarga.
9. Tutup browser lalu buka lagi → tombol **Lanjutkan** di beranda meneruskan dari titik terakhir (autosave setiap perubahan state
   setelah karakter dibuat).

Petunjuk kontekstual tersedia lewat tombol **“Langkah Berikutnya”** (ikon ⓘ di bilah atas/beranda).

## Penyimpanan

- LocalStorage key: `bcktk:autosave` (otomatis), `bcktk:slot:1`…`bcktk:slot:3` (manual), `bcktk:settings` (pengaturan), `bcktk:legacy` (warisan), `bcktk:sandbox` (simpanan Mode Sandbox terpisah).
- Format simpan ber-versi. Versi saat ini **v30** (`src/game/save.ts`): simpanan **v1–v29 tetap bisa diimpor** dan otomatis dimigrasi
  ke v30; v8 mendapat `world` default (lokasi `hage`, kronik kosong, flags, pengaruh faksi, peristiwa dunia terpicu kosong),
  v9 mendapat `canonRelations` kosong, v10 mendapat `world.visitedLocations`, v11 mendapat `actions.pendingWorldEventId: null`,
  v12 mendapat `epilogue: null` dan field warisan baru (`titles`, `heirlooms`, `inheritedYul`, `causeOfDeath`, `ageAtDeath`,
  `chronicleHighlights`), v13 dinormalkan ke kalender tahunan (`month: 1`, `apMax` 12, sisa AP dijepit), v14 mendapat
  `actions.ownedEquipment: []`, `actions.equipment` (4 slot `null`), dan `grimoire.jenis: 'biasa'`, v15 mendapat
  `actions.careerId: null`, `actions.careerOvertimeYear: null`, dan `actions.marketBought: {}`, v16 mendapat
  `romance` kosong (tanpa pasangan/anak) plus catatan jurnal "Catatan Keluarga Baru", serta v17 mendapat field rebirth
  (`legacy.rebirths: 0`, `clanId: null`, `raceId: null`, `traits: []`) plus catatan jurnal "Rebirth Keluarga Tersedia", serta
  v18 mendapat `actions.properties: []` plus catatan jurnal "Properti Tersedia", v19 mendapat `story.chapter: 1`
  plus catatan jurnal "Chapter 2 Tersedia", v20 mendapat `story.chapter` bernilai 1–3 (chapter 2/3 dipertahankan)
  plus catatan jurnal "Chapter 3 Tersedia", v21 mendapat `story.chapter` bernilai 1–4 (chapter 2–4 dipertahankan)
  plus catatan jurnal "Chapter 4 Tersedia", v22 mendapat `story.chapter` bernilai 1–5 (chapter 2–5 dipertahankan)
  plus catatan jurnal "Chapter 5 Tersedia", v23 mendapat `story.chapter` bernilai 1–6 (chapter 2–6 dipertahankan)
  plus catatan jurnal "Chapter 6 Tersedia", v24 mendapat `story.chapter` bernilai 1–7 (chapter 2–7 dipertahankan)
  plus catatan jurnal "Chapter 7 Tersedia", v25 mendapat `story.chapter` bernilai 1–8 (chapter 2–8 dipertahankan)
  plus catatan jurnal "Chapter 8 Tersedia", v26 mendapat `story.chapter` bernilai 1–9 (chapter 2–9 dipertahankan)
  plus catatan jurnal "Chapter 9 Tersedia", v27 mendapat `story.chapter` bernilai 1–10 (chapter 2–10 dipertahankan)
  plus catatan jurnal "Chapter 10 Tersedia", serta v28 mendapat `story.chapter` bernilai 1–11 (chapter 2–11 dipertahankan)
  plus catatan jurnal "Chapter 11 Tersedia", serta v29 mendapat `party: { companion: null, spirits: [], activeSpirit: null }`
  plus catatan jurnal "Rekan & Roh Iblis Tersedia"; `party.companion` dan `party.spirits`/`activeSpirit` divalidasi terhadap
  `partyCompanions.json` dan `spirits.json`, `battle.assists` boleh tidak ada (opsional) tetapi tervalidasi bila ada, dan
  `story.chapter` divalidasi hanya 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, atau 11.
  Data rusak/versi tak dikenal ditolak dengan pesan, bukan crash (`src/game/save.ts`, diuji di `save.test.ts` dan `world.test.ts`).
- Ekspor/impor JSON tersedia di dialog **Simpan & Muat Game**.
- Pengaturan: efek suara Web Audio (mute), kurangi animasi (`data-reduce` di `<html>`), tampilkan tombol petunjuk,
  risiko kematian (`legacy` = kalah dalam pertarungan mematikan menamatkan kehidupan; `safe` = kalah hanya pingsan).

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
│  ├─ art/   PixelPortrait.tsx, PixelSprite.tsx, assets.ts (manifest pixel-art), FantasyWorld.tsx
│  ├─ public/pixel-assets/  (dipakai lewat /pixel-assets/... — karakter, monster, efek, ikon, grimoire, npc, latar, ui, peta, captains)
│  ├─ game/  (logika murni + tes)
│  ├─ state/GameContext.tsx
│  ├─ components/
│  └─ screens/
├─ docs/   DESAIN-GABUNGAN.md, LAPORAN-FASE-1.md, superpowers/plans/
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

## Tahap 4 — Kronik Kerajaan & timeline paralel

- `src/data/worldTimeline.json` berisi peristiwa dunia berjangkar kalender era Asta/Yuno (kanon `[BC]` dan usulan `[USULAN]`).
- `src/game/world.ts` (murni): `emptyWorldState`, `worldEventEligible`, `advanceWorld`, `chronicleForDisplay`. `advanceWorld`
  dipanggil `endMonth` setelah kalender maju; peristiwa yang sudah terpicu tidak diulang dan syarat yang belum terpenuhi dilewati.
- `GameState.world` (`WorldState`: `locationId`, `chronicle`, `flags`, `factionStandings`, `firedWorldEvents`) disimpan di save v9.
- Panel **Kronik Kerajaan** di sidebar grup "Kisah Anda" dengan filter Semua / Kanon / Terjadi / Alternatif.
- Bilah atas dipadatkan di layar < 640 px (pill Yul dan tombol jurnal disembunyikan; kalender tetap membuka jurnal) agar muat di 360 px.

## Tahap 5 — Relasi karakter kanon

- `src/data/canonCharacters.json`: 7 karakter kanon (`asta`, `yuno`, `noelle-silva`, `magna-swing`, `sister-lily`,
  `father-orsi`, `nash`), semuanya `provisional: true` dengan sumber `[BC]` — profil, sifat, tujuan, jadwal bulan, aturan
  suka/tidak suka, dan pohon dialog bertingkat.
- `src/game/canon.ts` (murni): `canonLockReason`, `canonDialogEntry`/`canonResumeNodeId`, `choiceLockReason`,
  `resolveCanonChoice`, `canonAttitude`/`canonGreeting`, `describeCanonEffects`. Satu kunjungan = 1 AP dan hanya pada
  bulannya; node lanjutan gratis tetapi hanya di bulan yang sama dan tidak bisa diulang.
- Efek pilihan menulis ke `affinity`/`trust` (clamp −100..100), reputasi, `flags`, `akses_<id>`, barang, `world.flags`,
  Kronik (`jenis: 'alternatif'`), dan Jurnal (`yang: 'Relasi'`).
- `GameState.canonRelations` disimpan di save v10. Misi baru `latihan-bersama-asta` memakai `syaratFlag: "akses_latihan-asta"`;
  `missionLockReason` menolak misi yang flag-nya belum dimiliki.
- Panel **Relationships** (`src/components/RelationshipsPanel.tsx`) menampilkan badge sikap, meter affinity/trust, jadwal,
  alasan terkunci, dialog bercabang, ringkasan efek tiap pilihan, serta bagian relasi peristiwa lama.

## Batasan

- Tidak ada lagi fitur besar yang direncanakan tetapi belum tersedia. Career, Market, karier tahunan, pasar lokal & pasar lanjutan, rekan satu pasukan, misi khusus
  pasukan (Tahap 15), romansa/keluarga (Tahap 16), Rebirth (Tahap 17), Mode Sandbox (Tahap 23), musik latar (Tahap 24),
  Property & usaha (Tahap 25 & 40), Chapter 2 — Misi Pertama (Tahap 26), Chapter 3 — Dungeon (Tahap 27), Chapter 4 — Serangan Ibu Kota (Tahap 28), Chapter 5 — Kuil Bawah Laut (Tahap 29), Chapter 6 — Hutan Penyihir (Tahap 30), Chapter 7 — Royal Knights (Tahap 31), Chapter 8 — Reinkarnasi Elf (Tahap 32), Chapter 9 — Heart Kingdom (Tahap 33), Chapter 10 — Spade Kingdom (Tahap 34), Chapter 11 — Takdir Terakhir (Tahap 35), Party &amp; Roh Iblis (Tahap 36), Relationships penuh (Tahap 37), Kronik alternatif lanjutan (Tahap 38), dan Grimoire khusus lewat ritual (Tahap 39) sudah aktif; tidak ada lagi menu sidebar yang terkunci.
- Tidak ada backend, akun, iklan, atau transaksi uang nyata. Semua ekonomi memakai Yul dalam game.
- Font judul Pixelify Sans dan font isi Inter dimuat dari Google Fonts; tanpa internet game tetap berjalan memakai font cadangan.
- Ikon piksel memakai set open-source **Pixelarticons** (MIT, © Gerrit Halfmann) lewat paket npm `pixelarticons`.
