# Tahap 7 — Alternate Timeline: Peristiwa Dunia Bercabang (save v12)

> Hasil kerja setelah Tahap 6.5. Semua perubahan sudah terverifikasi.

**Tujuan:** pilihan pemain mengubah dunia secara permanen (spec §7.5) — flag dunia, pengaruh faksi,
relasi karakter kanon, akses lokasi, harga Toko Clover — dan tercatat di Kronik `alternatif` dengan sebab
yang terlacak; deterministik tanpa `Math.random()`.

## Yang dibangun

1. **Tipe** (`src/types/game.ts`)
   - `WorldBranchEventCondition` (`flags?`, `factionStandings?`, `canonRelations?` lewat `WorldRelationCondition[]`, `locationId?`).
   - `WorldEventChoiceEffects` (`flags?`, `factionStandings?` delta, `canonRelations?` lewat `WorldRelationEffect[]`,
     `akses?` → flag pemain `akses_<id>`, `harga?` → flag dunia `hargaToko`, `playerFlags?`, `kronik?`).
   - `WorldBranchChoice`, `WorldBranchEventDef` (`syarat`, `pilihan[]`, `hasilPerPilihan?`, `fallback`, `year/month?` atau `pemicuFlag?`, `sumber`, `provisional`).
   - `ActionState.pendingWorldEventId: string | null` → **`SAVE_VERSION = 12`**.
2. **Data** (`src/data/worldEvents.json`, terdaftar di `src/data/index.ts` sebagai `WORLD_BRANCH_EVENTS` + `getWorldBranchEvent`)
   - `festival-panen-hage-pilihan` — pemicu `festivalPanenHage`, syarat di `hage`; pilihan lomba kendali mana
     (flag `festivalJuara`, Clover +5, Asta +6/+4, diskon toko 15%) vs bantu warga (flag `festivalPeduliWarga`,
     Clover +3, Sister Lily +5/+4, flag `kenal_warga_hage`); fallback bila pemain tidak di Hage.
   - `pencarian-hutan-penyihir` — kalender Tahun 1 Bulan 10, syarat pengaruh Clover ≥2 dan kepercayaan Asta ≥4 (hidup);
     pilihan ikut (membuka `akses_latihan-asta` → gerbang Hutan Penyihir) vs jaga perbatasan (Magna Swing +4/+2); fallback bila syarat gagal.
3. **Mesin** (`src/game/worldEvents.ts`, fungsi murni)
   - `worldBranchDue`, `worldBranchEventEligible`, `dueWorldBranchEvent`, `advanceWorldBranches`,
     `applyWorldChoiceEffects`, `resolveWorldBranchEvent`, `applyWorldBranchFallback`, `worldBranchLockReason`, `describeWorldChoice`.
   - Kronik `alternatif` id deterministik `world-branch-${id}-${choiceIndex}` + `sebab: "${id}: ${teks pilihan}"`, anti-duplikat;
     fallback id `world-fallback-${id}` dengan `jenis: 'terjadi'`.
   - `firedWorldEvents` mencegah pengulangan; `pendingWorldEventId` yang sudah terisi tidak ditimpa event lain.
   - Clamp `-100..100` untuk pengaruh faksi dan affinity/trust; harga toko dibatasi `-80..200` persen.
4. **Alur permainan**
   - `endMonth` memanggil `advanceWorldBranches(next)` setelah `advanceWorld(next)`.
   - Aksi reducer baru `{ type: 'RESOLVE_WORLD_EVENT'; choiceIndex }` → `resolveWorldBranchEvent`.
   - `shopItemCost` menerapkan flag `hargaToko`; gerbang `izinFlag` (`akses_latihan-asta`) memakai `state.flags`.
   - `legacy.ts` `retireLife` mereset `pendingWorldEventId: null`.
5. **UI**
   - `src/components/WorldEventCard.tsx` — kartu "Peristiwa Dunia · Takdir Bercabang" dengan chip efek (`describeWorldChoice`),
     dirender di `DashboardScreen.tsx` (setelah `MonthlyEventCard`) dan `ActionsPanel.tsx`.
   - `ChroniclePanel.tsx` sudah mendukung filter `Alternatif` dan baris "Sebab: ..." (tanpa perubahan).
6. **Simpan** (`src/game/save.ts`)
   - `SAVE_VERSION = 12`; `validateActions` memeriksa `pendingWorldEventId` (`null | string`);
     migrasi v1..v11 → v12 mengisi `pendingWorldEventId: null` tanpa menghapus data lama.
7. **Uji**
   - Baru: `src/game/worldEvents.test.ts` (6 tes) — dua pilihan festival menghasilkan state & kronik berbeda dan
     persisten setelah save/load; fallback jalan saat syarat tak terpenuhi dan tidak diulang; syarat faksi/relasi/lokasi
     membuka akses Hutan Penyihir; event tertunda tidak ditimpa; reducer menolak indeks tidak valid; chip efek.
   - `save.test.ts` (+2 tes migrasi v11→v12 & validasi `pendingWorldEventId`), `actions.test.ts` & `save.test.ts` disesuaikan.

## Verifikasi

- `npx tsc -b` exit 0
- `npx vitest run` → 328/328 hijau (24 berkas)
- `npm run build` exit 0
- QA preview `http://127.0.0.1:4188`: save v11 dimigrasi ke v12 (autosave v12), kartu Peristiwa Dunia tampil,
  pilihan tercatat di Kronik (`Alternatif`, `Sebab: festival-panen-hage-pilihan: ...`), state tetap ada setelah reload,
  konsol bersih.

## Belum

- Tahap 8 (spec §7.6): kematian & legacy (v13) — misi berisiko mematikan dengan peringatan jelas, batas usia tua, warisan.
- Ekonomi (Equipment/Career/Market) tetap terkunci seperti sebelumnya.
