# Laporan Fase 2–3 + Riset BitGrimoire

Tanggal: 25 Desember 2026. Basis: `D:\Black Clover Game` (commit `0953425`).

## Riset BitGrimoire (Roblox, Shazamverse)

Sumber: Twinfinite, BloxArchive, Rotility, CCUCheck (Desember 2026). Inti permainannya:

- Simulasi kehidupan Black Clover berbasis giliran; lahir dengan keluarga, garis keturunan, dan kelas sosial berbeda.
- Dapatkan grimoire → bergabung dengan pasukan Magic Knight → selesaikan misi → naik pangkat → kejar gelar **Wizard King**.
- Ratusan event kehidupan & pertemuan acak; reputasi dan warisan menentukan pencapaian gelar.
- Mata uang & fitur pendukung: **Yul**, **Clover**, **Spins / Giros** (gacha Putaran Takdir), **Blessed Spin** (minimal Epik), **Codes** di menu utama, "Aksi" per tahun, "Kenaikan Usia".
- Tiap kehidupan baru memulai kelahiran baru; warisan turun ke generasi berikutnya.

## Yang diimplementasikan

| Fitur | Letak | Catatan |
|---|---|---|
| Kebahagiaan 0–100 | `ActionState.happiness`, meter di kartu karakter, `HAPPINESS_BY_CATEGORY` | Istirahat +4, pekerjaan −2, latihan −1, belajar 0; event menambah/mengurangi |
| Peristiwa Bulan Ini | `src/data/monthlyEvents.json` (10 event asli), `MonthlyEventCard.tsx`, `RESOLVE_EVENT` | Digulir deterministik dengan `rngState` di `endMonth`; bobot, syarat `minAge`, anti-ulang berurutan; hadiah stat/EXP/Yul/kebahagiaan/Clover/Putaran |
| Misi Pasukan | `src/data/missions.json` (8 misi), tab "Misi Pasukan" di Actions | Biaya AP 1–3, syarat pangkat minimum, hadiah Yul/reputasi/EXP/stat |
| Pangkat Magic Knights | `src/game/ranks.ts` | Junior Kelas 5 → Junior 4–1 → Knight Senior → Knight Elit → Kandidat Wizard King → **Wizard King** (45 misi + reputasi 230); promosi otomatis + catatan jurnal |
| Kode Hadiah | `src/data/codes.json` (5 kode), `CodesPanel.tsx`, tombol "Kode" di rail kanan & sidebar | `KITABDIRI`, `CLOVERKING`, `PUTARAN`, `MAGICKNIGHT`, `WIZARDKING`; sekali per kode, tidak peka huruf besar/kecil |
| Putaran Takdir | `CreateCharacterScreen` | 3 putaran gratis per pembuatan: mengacak Asal, Sifat, dan Atribut sesuai bobot |
| Pencapaian | Panel Goals | 14 sasaran aktif (misi, pangkat, Wizard King, kode, usia 16, kebahagiaan ≥ 80, Clover ≥ 500) + 2 chapter terkunci |
| Save v3 | `src/game/save.ts` | Migrasi v1 & v2 → v3; key localStorage tidak berubah; field baru tervalidasi |
| Tes | `src/game/life.test.ts` (19 tes) | Event, kebahagiaan, misi/pangkat, kode, migrasi v2 → v3 |

## Catatan gabungan `D:\Black Clover River`

- Arena duel 3D (Three.js / React Three Fiber + lanskap low-poly + aktor mesh) sempat di-port dan berjalan, tetapi atas masukan pengguna (3D terlihat aneh) perubahan itu dibatalkan; arena kembali memakai seni pixel/SVG orisinal.
- Elemen River yang sudah dipakai sebelumnya tetap: `PixelPortrait`, `FantasyWorld` (adaptasi), struktur layar Tahap 1.

## Validasi

- `npx tsc -b` exit 0.
- `npm test -- --reporter=dot`: 6 berkas, 114 tes lulus.
- `npm run build` sukses.
- Browser (Chrome DevTools, preview `localhost:4173`): migrasi save v1 Aria → v3 tampil di dasbor (Kebahagiaan 70%, tombol Kode);
  Akhiri Bulan memunculkan "Festival Panahan Panen"; pilih opsi → Clover +15, Kebahagiaan naik, Reputasi +1;
  tab Misi menampilkan 8 misi (yang terkunci bergembok), "Patroli Perbatasan" mengurangi AP 3 → 1 dan reputasi 26 → 30;
  kode `kitabdiri` → "300 Yul, 300 Clover, 5 Putaran Takdir" dan ditandai Ditukar; Putaran Takdir di layar buat karakter mengurangi sisa 3 → 2.
