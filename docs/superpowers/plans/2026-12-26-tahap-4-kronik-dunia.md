# Tahap 4 — Kronik Kerajaan & Timeline Paralel: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Menambahkan timeline dunia paralel (era Asta/Yuno), mesin peristiwa dunia bulanan, dan panel Kronik Kerajaan dengan save v9.

**Architecture:** Data timeline statis di `src/data/worldTimeline.json` dibaca oleh modul murni `src/game/world.ts`. `endMonth` memanggil `advanceWorld` setelah kalender maju; hasilnya disimpan di `GameState.world` (`WorldState`) dan ditampilkan oleh `ChroniclePanel`.

**Tech Stack:** React 18 + TypeScript + Vite + Tailwind, `useReducer`, JSON typed, Vitest + Testing Library (jsdom), localStorage.

**Spec:** `docs/superpowers/specs/2026-12-26-revisi-bitgrimoire-overhaul-design.md` (§7.2, §8, §9)

## Global Constraints

- Stack tetap React 18 + `useReducer` + JSON typed + localStorage + Vitest; tanpa Zustand/Dexie/Zod/Phaser/Playwright.
- Kalender tetap bulanan (3 AP/bulan, 12 bulan/tahun).
- Key localStorage `bcktk:*` tidak berubah; save v1..v8 wajib termigrasi ke v9.
- Logika murni di `src/game/`; data di `src/data/`; semua data kanon berlabel sumber (`[BC]` / `[USULAN]`).
- Tidak ada tombol mati; panel baru memakai komponen panel yang ada; mobile 360 px tanpa overflow horizontal.
- Bahasa Indonesia; visual hijau-emas yang berjalan dipertahankan.
- Verifikasi tiap akhir tahap: `npx tsc -b` exit 0, `npx vitest run` hijau, `npm run build` exit 0.

## Review Focus

- Save v8 lama tanpa `world` harus mendapat `WorldState` default dan tetap lolos validasi.
- `world` yang rusak (bukan objek, chronicle bukan array, jenis asing, flags bukan boolean/number) harus ditolak, bukan auto-diperbaiki diam-diam.
- Event dunia tidak boleh tercatat dua kali bila `advanceWorld` dipanggil ulang pada bulan yang sama atau save dimuat kembali.
- Event bertanggal yang syaratnya belum terpenuhi tidak tercatat dan tidak memicu efek; event hanya berlaku pada tahun/bulan persisnya.
- Filter kronik harus menampilkan urutan terbaru lebih dulu dan hanya jenis yang dipilih.

---

### Task 1: Tipe, data timeline, dan mesin dunia murni

**Files:**
- Modify: `src/types/game.ts`
- Create: `src/data/worldTimeline.json`
- Modify: `src/data/index.ts`
- Create: `src/game/world.ts`
- Test: `src/game/world.test.ts`

**Interfaces:**
- Consumes: `GameState`, `WorldEventDef`, `WorldState`, `ChronicleEntry`, `ChronicleKind`, `ChronicleFilter`, `WORLD_TIMELINE`.
- Produces:
  - `export const INITIAL_LOCATION_ID = 'hage'`
  - `export function emptyWorldState(): WorldState`
  - `export function worldEventEligible(def: WorldEventDef, state: GameState): boolean`
  - `export function advanceWorld(state: GameState): GameState`
  - `export type ChronicleFilter = 'semua' | ChronicleKind`
  - `export function chronicleForDisplay(world: WorldState, filter: ChronicleFilter): ChronicleEntry[]`

- [ ] **Step 1: Tulis tes gagal `src/game/world.test.ts`**

Tes:
1. `WORLD_TIMELINE` punya id unik, `year >= 1`, `month` 1..12; `canon: true` berpasangan dengan `sumber: '[BC]'`, `canon: false` dengan `sumber: '[USULAN]'`; minimal 2 event di Tahun 1 bulan 2..12.
2. `emptyWorldState()` menghasilkan `{ locationId: 'hage', chronicle: [], flags: {}, factionStandings: {}, firedWorldEvents: [] }`.
3. `advanceWorld` pada bulan yang cocok (mis. Tahun 1 Bulan 3 `festival-panen-hage`) menambah entri kronik `jenis: 'terjadi'`, mengisi `flags.festivalPanenHage`, `firedWorldEvents`, tidak mengubah state asal.
4. `advanceWorld` pada bulan tanpa event mengembalikan state yang sama (referensi).
5. Memanggil `advanceWorld` dua kali pada bulan yang sama tidak menggandakan entri/efek.
6. Event kanon (Tahun 1 Bulan 2) tercatat dengan `jenis: 'kanon'` dan judul yang sama dengan data.
7. `worldEventEligible` menolak event dengan `syarat.minAge` lebih tinggi atau `syarat.flags` tidak cocok, dan menerima saat cocok.
8. `chronicleForDisplay` mengembalikan terbaru lebih dulu dan memfilter `kanon` / `terjadi` / `alternatif`.
9. Dashboard `createNewGame` → 12 kali `endMonth` memicu minimal 2 event dunia dan mengisi kronik.

- [ ] **Step 2: Jalankan tes untuk memastikan gagal**

Run: `npx vitest run src/game/world.test.ts`
Expected: FAIL karena modul/berkas belum ada.

- [ ] **Step 3: Tambah tipe di `src/types/game.ts`**

```ts
export type ChronicleKind = 'kanon' | 'terjadi' | 'alternatif';
export interface ChronicleEntry {
  id: string; tahun: number; bulan: number; judul: string; teks: string;
  jenis: ChronicleKind; sebab?: string;
}
export interface WorldState {
  locationId: string;
  chronicle: ChronicleEntry[];
  flags: Record<string, number | boolean>;
  factionStandings: Record<string, number>;
  firedWorldEvents: string[];
}
export type WorldEventSource = '[BC]' | '[USULAN]' | '[REF]';
export interface WorldEventCondition { minAge?: number; flags?: Record<string, number | boolean>; }
export interface WorldEventEffect { flags?: Record<string, number | boolean>; factionStandings?: Record<string, number>; }
export interface WorldEventDef {
  id: string; year: number; month: number; judul: string; ringkasan: string;
  canon: boolean; sumber: WorldEventSource; syarat?: WorldEventCondition; efek?: WorldEventEffect;
}
```

Tambahkan `world: WorldState;` ke `GameState` (komentar `(v9)`).

- [ ] **Step 4: Buat `src/data/worldTimeline.json` dan ekspor di `src/data/index.ts`**

Event minimal:
- `misi-pertama-asta-yuno` — Y1 M2, kanon, `[BC]`
- `festival-panen-hage` — Y1 M3, non-kanon, `[USULAN]`, efek `flags.festivalPanenHage = true`
- `dungeon-perbatasan` — Y1 M4, kanon, `[BC]`
- `serangan-ibu-kota` — Y1 M6, kanon, `[BC]`
- `kuil-bawah-laut` — Y1 M8, kanon, `[BC]`
- `badai-mana-perbatasan` — Y1 M9, non-kanon, `[USULAN]`, efek `factionStandings.clover = 1`
- `hutan-penyihir` — Y1 M10, kanon, `[BC]`
- `seleksi-royal-knights` — Y1 M12, kanon, `[BC]`
- `kebangkitan-elf` — Y2 M2, kanon, `[BC]`
- `latihan-heart-kingdom` — Y2 M5, kanon, `[BC]`
- `operasi-spade` — Y2 M8, kanon, `[BC]`

Ekspor `WORLD_TIMELINE = worldTimelineJson as unknown as WorldEventDef[]` dan impor tipe `WorldEventDef`.

- [ ] **Step 5: Implementasi `src/game/world.ts`**

- `emptyWorldState()` mengembalikan field default.
- `worldEventEligible` memeriksa `syarat.minAge` terhadap `state.character.age` dan tiap `syarat.flags` dengan `state.world.flags` (nilai harus sama persis).
- `advanceWorld`: ambil `year`/`month` dari `state.actions`; pilih `WORLD_TIMELINE` yang tanggalnya cocok, belum ada di `state.world.firedWorldEvents`, dan eligible; catat `ChronicleEntry` dengan `id: \`world-${def.id}\``, `jenis: def.canon ? 'kanon' : 'terjadi'`; gabungkan `efek.flags`; tambah `efek.factionStandings` dengan clamp -100..100; tambah id ke `firedWorldEvents`. Kembalikan state yang sama persis bila tidak ada kandidat.
- `chronicleForDisplay`: salin array, filter bila bukan `'semua'`, lalu `reverse()`.

- [ ] **Step 6: Jalankan tes Task 1**

Run: `npx vitest run src/game/world.test.ts`
Expected: PASS.

- [ ] **Step 7: Commit**

```powershell
git add src/types/game.ts src/data/worldTimeline.json src/data/index.ts src/game/world.ts src/game/world.test.ts
git commit -m "feat: timeline dunia dan mesin kronik (Tahap 4)"
```

### Task 2: Sambungkan ke siklus bulan, save v9, dan migrasi

**Files:**
- Modify: `src/game/reducer.ts`
- Modify: `src/game/actions.ts`
- Modify: `src/game/save.ts`
- Test: `src/game/save.test.ts`, `src/game/actions.test.ts`

**Interfaces:**
- Consumes: `emptyWorldState`, `advanceWorld` dari Task 1.
- Produces: `SAVE_VERSION = 9`; `createNewGame` / `createPlaceholderState` menyertakan `world`; `endMonth` memanggil `advanceWorld` setelah kalender maju.

- [ ] **Step 1: Tambah tes gagal**

Di `src/game/save.test.ts`:
- v8 tanpa `world` dimigrasi ke v9: `migratedFrom === 8`, `version === 9`, `world` default, field `actions`/`legacy` lama dipertahankan.
- v9 dengan `world` valid dimuat apa adanya.
- `world` rusak ditolak: bukan objek, `chronicle` bukan array, entri kronik tanpa `judul`/`jenis` asing, `flags` berisi string, `factionStandings` berisi string, `firedWorldEvents` berisi angka.

Di `src/game/actions.test.ts`:
- `endMonth` dari Tahun 1 Bulan 1 ke Bulan 2 mencatat event kanon pertama di `state.world.chronicle`; `actions` tetap maju seperti biasa.
- `endMonth` tidak menggandakan kronik bila dipanggil lagi setelah save dimuat (roundtrip `parseSave(serializeState(next))` lalu `endMonth` tetap di bulan yang sama? gunakan `advanceWorld` pada state termuat).

- [ ] **Step 2: Jalankan tes untuk memastikan gagal**

Run: `npx vitest run src/game/save.test.ts src/game/actions.test.ts`
Expected: FAIL (v9/world belum ada).

- [ ] **Step 3: Implementasi save v9**

- `SAVE_VERSION = 9`.
- `validateWorld(w: unknown): string | null` dan panggil di `validateGameState`.
- `migrateState`: izinkan `fromVersion` 1..`SAVE_VERSION - 1`; untuk `state.world === undefined` isi `emptyWorldState()`; pertahankan `state.world` bila ada (biar validasi menolak yang rusak).
- Perbarui komentar migrasi (`v8 → v9: state dunia`).

- [ ] **Step 4: Implementasi reducer & endMonth**

- `createPlaceholderState` dan `createNewGame` menambahkan `world: emptyWorldState()`.
- `endMonth`: setelah blok maju bulan/tahun (dan jurnal tonggak), panggil `next = advanceWorld(next)` sebelum cek usia tua/pemulihan/event bulanan.

- [ ] **Step 5: Jalankan tes Task 2 + tes terkait**

Run: `npx vitest run src/game/save.test.ts src/game/actions.test.ts src/game/world.test.ts src/game/reducer.test.ts src/game/legacy.test.ts`
Expected: PASS. Perbaiki fixture tes lama yang membangun `GameState` manual bila perlu menambah `world: emptyWorldState()`.

- [ ] **Step 6: Commit**

```powershell
git add src/game/reducer.ts src/game/actions.ts src/game/save.ts src/game/save.test.ts src/game/actions.test.ts
git commit -m "feat: save v9 dan peristiwa dunia di akhir bulan (Tahap 4)"
```

### Task 3: Panel Kronik Kerajaan di navigasi

**Files:**
- Create: `src/components/ChroniclePanel.tsx`
- Modify: `src/components/Sidebar.tsx`
- Modify: `src/components/HubPanels.tsx`
- Modify: `src/App.tsx`
- Test: `src/components/ChroniclePanel.test.tsx`

**Interfaces:**
- Consumes: `state.world`, `chronicleForDisplay` (Task 1), `Modal`, `Icon`, `useGame`.
- Produces: `export function ChroniclePanel({ onClose, inline }: { onClose: () => void; inline?: boolean })`; `PanelKey` mendapat `'chronicle'`; `HubKey`/`HUB_KEYS` di `App.tsx` mendapat `'chronicle'`.

- [ ] **Step 1: Tulis tes gagal `src/components/ChroniclePanel.test.tsx`**

Mock `../state/GameContext` seperti `ShopPanel.test.tsx`. Tes:
1. Menampilkan judul "Kronik Kerajaan", 3 entri contoh (kanon/terjadi/alternatif) dengan judul, teks, tanggal `Tahun X · Bulan Y`, dan label jenis.
2. Default filter "Semua" menampilkan ketiganya; klik filter "Kanon" hanya menampilkan entri kanon; klik "Terjadi" hanya terjadi; klik "Alternatif" hanya alternatif (`aria-pressed` ikut berubah).
3. Kronik kosong menampilkan pesan kosong, bukan daftar kosong tanpa keterangan.
4. Tombol tutup memanggil `onClose`.
5. Entri dengan `sebab` menampilkan sebabnya.

- [ ] **Step 2: Jalankan tes untuk memastikan gagal**

Run: `npx vitest run src/components/ChroniclePanel.test.tsx`
Expected: FAIL karena komponen belum ada.

- [ ] **Step 3: Implementasi `ChroniclePanel.tsx`**

- Bungkus dengan `<Modal inline={inline} title="Kronik Kerajaan" subtitle="Peristiwa dunia yang berjalan paralel dengan perjalananmu" icon="crown" onClose={onClose} size="md">`.
- Filter tombol `Semua`, `Kanon`, `Terjadi`, `Alternatif` dalam `role="group" aria-label="Filter kronik"`, `aria-pressed`; kelas aktif `pixel-pill border-magenta bg-magenta/15 text-rose`, nonaktif `pixel-pill border-amethyst bg-night/60 text-steel`.
- Daftar `<ol>` entri dari `chronicleForDisplay(state.world, filter)`: badge jenis, tanggal `Tahun {tahun} · Bulan {bulan}`, judul, teks, dan `Sebab: {sebab}` bila ada.
- Catatan kaki menjelaskan arti Kanon / Terjadi / Alternatif.

- [ ] **Step 4: Sambungkan navigasi**

- `Sidebar.tsx`: `PanelKey` tambah `'chronicle'`; di section "Kisah Anda" tambah `{ key: 'chronicle', label: 'Kronik Kerajaan', icon: 'crown', stage: 1 }` sebelum Journal.
- `App.tsx`: `HubKey` dan `HUB_KEYS` tambah `'chronicle'`.
- `HubPanels.tsx`: impor `ChroniclePanel`; tambah cabang `if (panel === 'chronicle') return <ChroniclePanel inline={inline} onClose={onClose} />;` sebelum `fate`.

- [ ] **Step 5: Jalankan tes Task 3**

Run: `npx vitest run src/components/ChroniclePanel.test.tsx`
Expected: PASS.

- [ ] **Step 6: Commit**

```powershell
git add src/components/ChroniclePanel.tsx src/components/ChroniclePanel.test.tsx src/components/Sidebar.tsx src/components/HubPanels.tsx src/App.tsx
git commit -m "feat: panel Kronik Kerajaan di sidebar (Tahap 4)"
```

### Task 4: Verifikasi penuh, QA browser, dokumentasi, dan push

**Files:**
- Modify: `README.md`, `docs/DESAIN-GABUNGAN.md` (ringkas: Tahap 4 + save v9)
- Modify: `docs/superpowers/specs/2026-12-26-revisi-bitgrimoire-overhaul-design.md` (status disetujui, bila perlu)

- [ ] **Step 1: Verifikasi otomatis**

Run: `npx tsc -b` → exit 0.
Run: `npx vitest run` → semua tes lulus.
Run: `npm run build` → exit 0.

- [ ] **Step 2: QA browser preview 4173**

Jalankan `npx vite preview --host 127.0.0.1 --port 4173 --strictPort`; buka `http://localhost:4173/`, muat save/klik Lanjutkan, buka panel **Kronik Kerajaan** lewat sidebar, cek filter dan tampilan; uji lebar 360 px tanpa overflow horizontal; cek 0 error/warn konsol. Bila memungkinkan, majukan bulan untuk melihat event tercatat.
Expected: panel tampil, filter bekerja, tidak ada error konsol.

- [ ] **Step 3: Perbarui dokumentasi**

README dan `docs/DESAIN-GABUNGAN.md`: catat Kronik Kerajaan, `worldTimeline.json`, save v9, migrasi v8→v9. Jangan menulis klaim yang belum diverifikasi.

- [ ] **Step 4: Commit & push**

```powershell
git add README.md docs/DESAIN-GABUNGAN.md docs/superpowers/
git commit -m "docs: catat Tahap 4 Kronik Kerajaan dan save v9"
git push origin main
```

- [ ] **Step 5: Laporan singkat**

Laporkan hasil verifikasi (angka tes, exit code, QA), berkas utama, versi save, dan commit.
