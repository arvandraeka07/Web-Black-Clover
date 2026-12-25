# Riset BitGrimoire (Roblox) — Des 2026

Catatan riset untuk pengembangan **Black Clover: Kitab Takdirku**. Semua fakta di
bawah diberi label sumber; yang tidak ditemukan di sumber publik ditandai
**belum terverifikasi** dan tidak boleh dianggap sebagai mekanik resmi.

Tanggal akses: 26 Desember 2026.

## 1. Identitas game

| Item | Nilai | Sumber |
| --- | --- | --- |
| Nama saat ini | `[CLOVER OVERHAUL!] BitGrimoire` | Roblox Games API |
| Place ID / Universe ID | `129538777378767` / `10780979231` | Roblox API |
| URL | <https://www.roblox.com/games/129538777378767/BitGrimoire> | Roblox |
| Developer | Grup **Shazamverse** (group id `270223318`) | Roblox API |
| Dibuat | 4 Des 2026 03:51 UTC | Roblox API |
| Update terakhir | 24 Des 2026 19:04 UTC (update "Clover Overhaul") | Roblox API |
| Kunjungan / favorit | 24.734 kunjungan, 498 favorit | Roblox API |
| Pemain aktif saat dicek | 76 pemain (maks. 8 per server) | Roblox API |
| Genre / tag | Simulation → Incremental Simulator; tag: Clover, Grimoire, Incremental Game, Turn-Based RPG, RPG, Life Simulator, Bit, Bit Game, Magic, Spells, Knights, Knight Squad, Growing, Bitclover | Roblox API |
| Status | Open Beta (tertulis di deskripsi) | Deskripsi Roblox |
| Komunitas | Discord resmi <https://discord.com/invite/KVQZ9ranqX> | Destructoid, Pocket-Codes |
| Wiki / Trello resmi | Tidak ditemukan. `bitgrimoire.fandom.com` 404; Destructoid menyatakan tidak dapat memverifikasi wiki/Trello resmi | Cek langsung, Destructoid |

Tidak ditemukan game pass/badge publik yang tercantum lewat API publik saat
pengecekan. Tidak ada sumber resmi lain (wiki/Trello) yang bisa dibaca publik per
26 Des 2026 — Discord adalah kanal utama pengumuman.

## 2. Deskripsi resmi (ringkas, dari halaman Roblox)

BitGrimoire adalah life simulator bertema Black Clover:

- Lahir di keluarga **royal**, **bangsawan**, atau **desa biasa**; beda keluarga,
  bloodline, dan kelas sosial.
- Temukan potensi sihir, dapatkan **grimoire**, buka kemampuan sihir.
- Jelajahi **Clover Kingdom** dan wilayah-wilayahnya.
- Gabung **squad Magic Knight**, selesaikan **misi**, naik **pangkat**.
- Ratusan **life event** dan perjumpaan tak terduga.
- Bangun **reputasi**, tinggalkan **warisan**, kejar gelar **Wizard King**.
- "Every life is different" — tiap kehidupan adalah run baru.

## 3. Cara kerja gameplay (dari sumber publik)

### 3.1 Pembuatan karakter
- Pemain memilih/mengundi **race**, **nature/type**, dan **family background**
  sebelum mulai (Pro Game Guides; Pocket-Codes FAQ).
- Family origin punya tingkat kelangkaan dari **Common sampai Legendary**
  (Pro Game Guides: "Stuck with a Common family origin…"). Nilai/daftar lengkap
  tiap keluarga **belum terverifikasi**.
- Trait juga ber-rarity, termasuk **Legendary** (Pro Game Guides).

### 3.2 Aksi harian terbatas ("moves")
- Tiap hari pemain punya **jumlah moves terbatas**.
- Pemain membagi moves untuk **training**, **studying**, **socializing**, dan
  aktivitas lain; keseimbangan menentukan jadi "hero" yang kuat
  (Pro Game Guides, Pocket-Codes).
- Dunia berbahaya: karakter bisa **mati/perish** bila salah kelola
  (Pocket-Codes). Angka pasti moves per hari, rumus stat, dan kondisi kematian
  **belum terverifikasi**.

### 3.3 Roll / reroll: Spins, Blessed Spins, traits
- **Spins** dipakai untuk reroll **race, family/background, dan traits** (Pocket-Codes;
  Pro Game Guides menyebut "reroll your starting traits").
- **Blessed Spins** adalah spin kualitas lebih baik; didapat dari kode
  (`OVERHAUL1` memberi 1 Blessed Spin) dan kemungkinan Clover Shop. Detail
  guarantee/odds-nya **belum terverifikasi** dari sumber publik.
- Saat ini tidak ada publikasi resmi tabel drop rate race/family/trait
  BitGrimoire — jangan menyamakannya dengan drop rate game lain.

### 3.4 Ekonomi: Clover, Yul, Clover Shop
- **Clovers**: mata uang khusus **Clover Shop**. Isi toko menurut Pro Game Guides
  dan Pocket-Codes: senjata langka, armor/defence, combat tools, boosts, spins,
  **additional actions**, dan utilitas tempur lain.
- **Yul**: mata uang kedua; diberikan oleh kode (`THANKYYOU` 7 Yul,
  `400MEMBERS` 400 Yul) dan kegiatan in-game. Fungsi rinci Yul (harga item,
  apakah untuk kebutuhan hidup harian) **belum terverifikasi**.

### 3.5 Grimoire, misi, squad, pangkat
- Grimoire didapat setelah potensi sihir ditemukan; membuka kemampuan sihir
  (deskripsi Roblox).
- Magic Knight squad + misi + naik pangkat + gelar Wizard King (deskripsi Roblox;
  Twinfinite). Daftar squad, syarat pangkat, jenis misi, dan reward-nya
  **belum terverifikasi** dari sumber publik.

### 3.6 Life event, reputasi, warisan
- Ratusan life event dan encounter acak; reputasi dan warisan lintas kehidupan;
  setiap kehidupan berbeda (deskripsi Roblox). Detail kapan warisan turun dan
  apa yang diwariskan **belum terverifikasi**.

## 4. Kode (aktif per 25–26 Des 2026)

| Kode | Hadiah | Sumber |
| --- | --- | --- |
| `BITGRIMOIRE` | 100 Clover + 10 Spins | Pocket-Codes, Pro Game Guides |
| `OVERHAUL1` | 1 Blessed Spin + 2.000 Clover + 30 Spins | Pocket-Codes, Destructoid, Pro Game Guides, Twinfinite |
| `THANKYYOU` | 25 Spins + 1.000 Clover + 7 Yul | Pocket-Codes, Pro Game Guides |
| `400MEMBERS` | 20 Spins + 400 Clover + 400 Yul | Pocket-Codes, Pro Game Guides, Twinfinite |
| `100Likes` (kedaluwarsa) | — | Twinfinite |

Catatan:
- Twinfinite menulis kode `THANKYOU` (satu Y), sedangkan Pocket-Codes dan Pro
  Game Guides menulis `THANKYYOU`. Bila satu gagal, coba ejaan lainnya.
- Kode bisa kedaluwarsa tanpa pengumuman (Destructoid).
- **Cara redeem**: wajib menjadi anggota grup Roblox **Shazamverse**
  (`roblox.com/communities/270223318/Shazamverse`) → buka game → tombol
  **CODES** di menu → ketik di kotak **"type a magic code"** → **Redeem**
  (Pocket-Codes).

## 5. Pemetaan ke proyek kita (Kitab Takdirku)

| Mekanik BitGrimoire | Status di Kitab Takdirku | Berkas terkait |
| --- | --- | --- |
| Race / nature / family background | `nature` (27 sifat), `origin` (asal keluarga), `attribute`, `lineage` (darah keturunan) — belum ada kategori "race" terpisah | `src/data/natures.json`, `origins.json`, `attributes.json`, `lineages.json` |
| Moves harian terbatas, bagi training/study/social | Aksi bulanan dengan AP; `AP Ekstra` ada di toko | `src/game/actions.ts`, `src/data/shop.json` |
| Reroll Spins + Blessed Spins + rarity | `fateSpin`, `fateBlessedSpin` (min. rank 4 = Legendaris/Mitos, `BLESSED_MIN_RANK`), `PITY_LIMIT = 10`, kunci kartu, 10 tiket awal | `src/game/fate.ts`, `src/data/fateCards.json` |
| Clover Shop (weapons, armour, boosts, spins, additional actions) | Toko Clover 5 item: AP Ekstra, 10 Tiket Takdir, Putaran Berkah, Pedang Latihan, Zirah Kulit | `src/data/shop.json`, `src/game/shop.ts` |
| Kode + syarat join grup | Kode lokal tanpa syarat grup; 5 kode aktif (`KITABDIRI`, `CLOVERKING`, `PUTARAN`, `MAGICKNIGHT`, `WIZARDKING`) | `src/data/codes.json` |
| Grimoire | Roll grimoire 3 daun (~99%) / 4 daun (~1%) | `src/game/character.ts` |
| Misi, squad, pangkat, Wizard King | Misi + pangkat + squad Magic Knight sudah ada | `src/data/missions.json`, `squads.json`, `src/game/ranks.ts` |
| Ratusan life event | Event masa kecil + event bulanan | `src/data/childhoodEvents.json`, `monthlyEvents.json` |
| Reputasi & warisan | Stat `reputation` ada; warisan lintas kehidupan belum ada | `src/types/game.ts`, `src/game/save.ts` |
| Risiko mati / "perish" | Belum ada mekanik kematian/restart paksa | `src/game/reducer.ts` |

## 6. Peluang pengembangan berikutnya (dari celah di atas)

1. **Race roll** terpisah dari garis keturunan (ras non-manusia ala Black Clover)
   dengan rarity sendiri — perlu slot save baru (naikkan `SAVE_VERSION` + migrasi)
   dan rujukan kanon Black Clover, bukan copy drop rate game lain.
2. **Warisan / legacy**: bonus kecil yang dibawa ke lives berikutnya saat mulai
   ulang, memakai `reputation` yang sudah ada.
3. **Misi memberi Clover** sebagai sumber ekonomi selain kode; saat ini Clover
   sebagian besar dari kode/toko.
4. **Risiko kehidupan**: kondisi gagal di misi/ujian dengan konsekuensi ringan
   (bukan hardcore permadeath, karena game web ini mobile-first).
5. **Lebih banyak life event** acak untuk variasi antar-run.
6. **Kode**: jangan meniru kode BitGrimoire apa adanya (dan jangan tiru
   keharusan join grup Roblox); cukup tambah kode musiman lokal di
   `codes.json`.

## 7. Hal yang belum terverifikasi / catatan kehati-hatian

- Angka pasti per hari untuk moves, rumus stat, drop rate race/family/trait,
  rincian isi Clover Shop beserta harganya, daftar squad, syarat pangkat, dan
  mekanik warisan **tidak dipublikasikan** di sumber yang bisa dibaca publik.
  Jangan mengarang angka lalu mengklaimnya sebagai "BitGrimoire resmi".
- Banyak hasil pencarian mengarah ke game lain yang mirip: **Black Grimoire**
  (NikkiDZN), **Grimoires Era**, **Clover Retribution**, **Clover Origins**,
  **Clover Legends**, **Clover RPG**, **BitClover** (Yin), **BitHero**,
  **BitTensei**. Jangan mencampur data mereka dengan BitGrimoire.
- Game ini fan-made non-komersial; hak cipta Black Clover/bit-style tetap milik
  pemiliknya. Riset ini hanya untuk memahami alur gameplay.

## 8. Sumber

- Roblox Games API — `https://games.roblox.com/v1/games?universeIds=10780979231`
  (diakses 26 Des 2026: nama, deskripsi, kreator, kunjungan, favorit, pemain, tanggal).
- Halaman Roblox — `https://www.roblox.com/games/129538777378767/BitGrimoire`.
- Pocket-Codes — `https://pocket-codes.com/bitgrimoire-codes.html`
  (diperbarui 25 Des 2026: daftar kode aktif, cara redeem, FAQ Clover Shop).
- Pro Game Guides — `https://progameguides.com/roblox/bitgrimoire-codes`
  (diperbarui 24 Des 2026: kode aktif, moves harian terbatas, Clover Shop).
- Twinfinite — `https://twinfinite.net/codes/bitgrimoire-codes`
  (diperbarui 24 Des 2026: ringkasan gameplay, kode `THANKYOU`, `100Likes` kedaluwarsa).
- Destructoid — `https://www.destructoid.com/bitgrimoire-codes`
  (diperbarui 25 Des 2026: konfirmasi kode OVERHAUL1, Discord, tidak ada wiki/Trello resmi).
- Discord BitGrimoire — `https://discord.com/invite/KVQZ9ranqX`.
- Grup Shazamverse — `https://www.roblox.com/communities/270223318/Shazamverse`.
