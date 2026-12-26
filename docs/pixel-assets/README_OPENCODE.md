# Aset pixel art (desain original)

## Instruksi untuk OpenCode
1. Salin folder ini ke `public/pixel-assets/`.
2. Buat `src/art/assets.ts` yang membaca `manifest.json` (path, ukuran, frames, fps).
3. Semua gambar memakai `image-rendering: pixelated`, diperbesar dengan skala bulat (2x, 3x, 4x).
4. Sprite sheet: frame berderet horizontal. Animasikan dengan `steps(frames)` CSS atau drawImage.
5. Nama file atribut dan item sama dengan `id` di `src/data/attributes.json` dan `shop.json`.
6. BattleField: idle (diam), attack (serangan fisik), cast (skill), hurt, ko. Balik horizontal (`scaleX(-1)`) untuk musuh.
7. Efek: projectile (ke kanan), slash, impact, shield, heal. Atribut tanpa efek sendiri memakai warna unsur terdekat.
8. Rival `kael` ada di characters/. Monster di monsters/{nama}/ (idle, attack, hurt).
9. Kalau gambar gagal dimuat, pertahankan tampilan lama. Jangan ubah logika game. Jalankan test dan build.

## Grimoire kerajaan dan lainnya
- `grimoires/kingdoms/{clover|heart|spade|diamond}/{kelangkaan}.png` dan `terbuka.png`; ID sama dengan `worldLocations.json`.
- `*-buka.png` (animasi membuka) dan `*-melayang.png`: sprite sheet 4 frame.
- `grimoires/lainnya/`: jenis tambahan. Hanya dipakai kalau game sudah punya datanya.
- Pilih sampul berdasarkan kerajaan dan kelangkaan grimoire pemain.

Ukuran frame karakter, monster, dan efek 64x64. Selalu ambil ukuran dan jumlah frame dari manifest.json.

## Latar dan UI
- `backgrounds/` 320x180: dipakai di layar pertarungan sesuai lokasi; object-fit cover.
- `ui/`: panel dan tombol 9-slice (`border-image`, nilai `slice` ada di manifest). Status tombol: normal, hover, tekan, mati.
- `ui/bar/`: bingkai dan isi bar; lebar isi mengikuti persentase.
- Teks tetap ditulis oleh HTML, bukan bagian gambar. Jaga kontras tetap terbaca.

## NPC, peta, status
- `npc/`: potret warga untuk layar cerita dan hubungan. `maps/dunia.png`: peta empat kerajaan.
- `icons/status/`: hanya dipakai untuk status yang sudah ada di kode game.

## Kapten
- `captains/kapten-01` sampai `kapten-09`: kapten original. Pasang satu per pasukan lewat tabel pemetaan di kode.
- `captains/{asta,yuno,yami,nozel,charlotte,fuegoleon,william,dorothy,jack,rill,kaiser}.png`: 11 potret kapten kanon (ikut manifest → Galeri Aset).

## Bos, bangunan, benda
- `bos/` 128x128, `bangunan/`, `benda/`. Pakai hanya di tempat yang sudah ada di game.

## Senjata dan cuaca
- `senjata/{jenis}/{kelangkaan}.png` 48x48. `cuaca/` sprite sheet 160x96, 8 frame, diulang di atas latar. Hormati prefers-reduced-motion.

## Latar lokasi, judul, perlengkapan
- `backgrounds/lokasi/{id}.png`: id sama dengan `worldLocations.json`.
- `ui/judul.png`: judul untuk beranda. `perlengkapan/{zirah|sepatu|jimat}/{kelangkaan}.png`.
