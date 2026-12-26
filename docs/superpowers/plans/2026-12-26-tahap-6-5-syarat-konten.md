# Tahap 6.5 — Syarat Konten: Keluarga, Lokasi, Pangkat (§8 nomor 3)

> Hasil kerja setelah Tahap 6 (peta dunia). Semua perubahan sudah terverifikasi.

**Tujuan:** memenuhi `PROMPT_Game_Grimoire.md` §8 nomor 3 — syarat event berdasarkan keluarga, lokasi, dan pangkat —
supaya peta 14 lokasi punya arti pada isi permainan, bukan sekadar tampilan.

## Yang dibangun

1. **Tipe** (`src/types/game.ts`)
   - `EventRequirement` + `keluarga[]`, `lokasi[]`, `minPangkat`, `maxPangkat`, `perluPasukan`.
   - `MonthlyEventDef.syarat`; `MissionDef.lokasi`/`.syarat`; `ActivityDef.lokasi`/`.syarat`.
   - Semua opsional: **tidak menaikkan `SAVE_VERSION`** (tetap v11).
2. **Mesin** (`src/game/world.ts`)
   - `contentRequirementMet(req, state)` — satu pengecek untuk keluarga, lokasi, pangkat, pasukan, usia, level, flag, stat.
   - `locationAllowed(lokasi, state)` — lokasi bersifat **eksak** (`world.locationId`), supaya perjalanan terasa.
   - `currentKingdomId(state)` untuk tampilan kerajaan.
3. **Penegakan**
   - `activityLockReason` / `missionLockReason` mengembalikan alasan berbahasa Indonesia sebelum cek AP/pangkat lama.
   - `monthlyEventEligible` + `monthlyEventWeight` — event yang lokasinya persis tempat sekarang berbobot 1,5×;
     pool kosong jatuh ke seluruh katalog agar bulan tidak pernah tanpa peristiwa.
   - `pickMonthlyEvent(rng, age, lastId, state?)` — argumen `state` opsional agar pemanggil lama tetap jalan.
4. **Data**
   - `monthlyEvents.json`: 29/40 event bersyarat (lokasi/keluarga/pangkat), 11 tetap umum.
   - `missions.json`: 9/9 misi bersyarat lokasi (markas, Hage, reruntuhan, perbatasan, ibu kota).
   - `activities.json`: 6/8 aktivitas bersyarat lokasi (latihan fisik, latihan sihir, baca buku, latih mantra, bantu warga, jaga kedai).
5. **Uji**
   - `actions.test.ts`, `life.test.ts`, `canon.test.ts`, `race.test.ts` disesuaikan (pemain dipindah ke markas/akademi).
   - Uji baru: "misi terkunci bila pemain jauh dari markas", dan cek alasan lokasi pada `baca-buku`.

## Verifikasi

- `npx tsc -b` exit 0
- `npx vitest run` → 320/320 hijau (23 berkas)
- `npm run build` exit 0
- QA preview desktop + 360 px: kartu terkunci menampilkan alasan, tidak ada overflow horizontal, konsol bersih.

## Belum

- Tahap 7 (alternate timeline, save v12) dan Tahap 8 (§8 nomor 2: misi berbahaya + kematian/legacy).
- Ekonomi (Equipment/Career/Market) tetap terkunci seperti sebelumnya.
