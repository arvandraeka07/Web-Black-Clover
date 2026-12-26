# Tahap 5 — Karakter Kanon & Relasi: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Menambahkan karakter kanon Black Clover dengan dialog bercabang berefek nyata, relasi per karakter (`canonRelations`), perluasan panel Relationships, dan save v10.

**Architecture:** Data statis di `src/data/canonCharacters.json` dibaca modul murni `src/game/canon.ts`. Satu action reducer `CANON_RESPOND` memvalidasi ketersediaan (bulan & lokasi), biaya 1 AP, batas sekali per karakter per bulan, lalu menerapkan efek pilihan (affinity/trust/reputasi/flag/akses/item/world flag + kronik) dan mencatat Jurnal `yang: 'Relasi'`. Relasi bisa membuka misi lewat flag `akses_<id>` yang diperiksa `missionLockReason`.

**Tech Stack:** React 18 + TypeScript + Vite + Tailwind, `useReducer`, JSON typed, Vitest + Testing Library (jsdom), localStorage.

**Spec:** `docs/superpowers/specs/2026-12-26-revisi-bitgrimoire-overhaul-design.md` (§7.3, §8, §9)

## Global Constraints

- Stack tetap React 18 + `useReducer` + JSON typed + localStorage + Vitest; tanpa Zustand/Dexie/Zod/Phaser/Playwright.
- Kalender tetap bulanan (3 AP/bulan, 12 bulan/tahun); interaksi karakter kanon = 1 AP.
- Key localStorage `bcktk:*` tidak berubah; save v1..v9 wajib termigrasi ke v10.
- Logika murni di `src/game/`; data di `src/data/`; semua data kanon berlabel sumber (`[BC]`/`[REF]`/`[USULAN]`) dan `provisional` bila jadwal/angka usulan.
- Tidak menyalin dialog panjang referensi; semua dialog orisinal.
- Tidak ada pilihan dialog tanpa efek eksplisit; tidak ada romance paksa; karakter bisa netral/tidak suka.
- Tidak ada tombol mati; mobile 360 px tanpa overflow horizontal.
- Verifikasi tiap akhir tahap: `npx tsc -b` exit 0, `npx vitest run` hijau, `npm run build` exit 0, QA preview.

## Review Focus

- Save v9 tanpa `canonRelations` harus mendapat `{}` dan lolos validasi; `canonRelations` rusak (bukan objek, affinity/trust di luar -100..100 atau bukan angka, `met`/`alive` bukan boolean, `lastMonth` bukan bilangan bulat >= 1) ditolak.
- `canonLockReason` menolak saat fase bukan dashboard, karakter tidak dikenal/mati, bulan tidak cocok, lokasi tidak cocok, sudah berbicara bulan ini, atau AP habis.
- Pilihan dengan `next` hanya bisa dijawab setelah node-nya dicapai, sekali saja; pilihan bersyarat (`syarat.minTrust` dll.) terkunci tanpa mengubah state.
- Setiap pilihan di data punya minimal satu efek eksplisit dan minimal satu pilihan membuka misi/flag serta mengubah Kronik.
- Interaksi pertama tiap bulan memakai 1 AP; interaksi lanjutan (node `next`) tidak biaya AP lagi.

---

### Task 1: Tipe, data karakter kanon, dan mesin relasi murni

**Files:**
- Modify: `src/types/game.ts`
- Create: `src/data/canonCharacters.json`
- Modify: `src/data/missions.json` (misi `latihan-bersama-asta` bergerbang `syaratFlag: "akses_latihan-asta"`)
- Modify: `src/data/index.ts`
- Create: `src/game/canon.ts`
- Test: `src/game/canon.test.ts`

**Interfaces:**
- Consumes: `GameState`, `CanonCharacterDef`, `CanonRelation`, `applyEffects`, `getShopItem`, `shopItemEffectLabel`.
- Produces:
  - `export const CANON_AFFINITY_MIN = -100`, `CANON_AFFINITY_MAX = 100`, `CANON_AP_COST = 1`
  - `export function emptyCanonRelations(): Record<string, CanonRelation>`
  - `export function canonMonthIndex(actions: { year: number; month: number }): number`
  - `export function canonRelationOf(state: GameState, characterId: string): CanonRelation`
  - `export function canonLocationName(id: string): string`
  - `export function canonScheduleLabel(def: CanonCharacterDef): string`
  - `export function canonAksesLabel(id: string): string`
  - `export function playerTraitTags(state: GameState): string[]`
  - `export function canonAttitude(state: GameState, def: CanonCharacterDef): CanonAttitudeInfo`
  - `export function canonLockReason(state: GameState, characterId: string): string | null`
  - `export function choiceLockReason(state: GameState, rel: CanonRelation, choice: CanonDialogChoice): string | null`
  - `export function describeCanonEffects(effects: CanonChoiceEffects): string[]`
  - `export function resolveCanonChoice(state: GameState, characterId: string, nodeId: string, choiceIndex: number): GameState`

- [ ] **Step 1: Tambah tipe di `src/types/game.ts`**
  - `CanonCharacterSource`, `CanonAvailability`, `CanonRelationshipRules`, `CanonDialogRequirement`, `CanonChoiceEffects`, `CanonDialogChoice`, `CanonDialogNode`, `CanonAttitudeLines`, `CanonEventTrigger`, `CanonCharacterDef`, `CanonRelation`, `CanonAttitude`.
  - `GameState.canonRelations: Record<string, CanonRelation>` (v10).
  - `MissionDef.syaratFlag?: string; syaratPesan?: string`.
- [ ] **Step 2: Buat `src/data/canonCharacters.json`** — 7 karakter: Asta, Yuno, Sister Lily, Father Orsi, Nash, Noelle Silva, Magna Swing; tersedia di `hage`; Asta/Yuno/Sister Lily/Father Orsi/Nash tersedia Bulan 1; Noelle Bulan 4/8/12; Magna Bulan 2/6/10. Tiap karakter 2 node dialog (node awal + satu lanjutan), ≥ 2 pilihan per node, tiap pilihan berefek eksplisit; minimal satu pilihan membuka akses/misi (`latihan-asta`) dan satu mengubah kronik (`worldFlags` + `kronik`).
- [ ] **Step 3: Ekspor di `src/data/index.ts`** — `CANON_CHARACTERS` dan `getCanonCharacter(id)`.
- [ ] **Step 4: Implementasi `src/game/canon.ts`** (lihat Interfaces di atas).
- [ ] **Step 5: Tulis `src/game/canon.test.ts`** — validasi data (≥6 karakter, id unik, sumber valid, tiap pilihan berefek, tersedia di Bulan 1 & Hage), ketersediaan bulan/lokasi, biaya 1 AP + sekali per bulan, efek pilihan (affinity/trust/reputation/flag/akses/item), attitude & delta aturan, pilihan bersyarat terkunci, node lanjutan tanpa AP & sekali pakai, jurnal `Relasi`, kronik `alternatif` saat `worldFlags`, misi terbuka lewat akses, state asal tidak berubah.
- [ ] **Step 6: Jalankan `npx vitest run src/game/canon.test.ts`** → hijau.
- [ ] **Step 7: Commit** `feat: data karakter kanon dan mesin relasi (Tahap 5)`

### Task 2: Save v10, migrasi, reducer, dan gerbang misi

**Files:**
- Modify: `src/game/save.ts` (`SAVE_VERSION = 10`, `validateCanonRelations`, migrasi v1..v9 → v10)
- Modify: `src/game/reducer.ts` (`GameAction` + `CANON_RESPOND`, `canonRelations` di `createPlaceholderState`/`createNewGame`)
- Modify: `src/game/actions.ts` (`missionLockReason` cek `syaratFlag`)
- Test: `src/game/save.test.ts`, `src/game/actions.test.ts`, `src/game/canon.test.ts`

- [ ] **Step 1: Save v10** — naikkan `SAVE_VERSION`, validasi `canonRelations`, migrasi `state.canonRelations === undefined ? {} : state.canonRelations`.
- [ ] **Step 2: Reducer** — `CANON_RESPOND { characterId, nodeId, choiceIndex }` memanggil `resolveCanonChoice`; inisialisasi `canonRelations: emptyCanonRelations()`.
- [ ] **Step 3: Gerbang misi** — `missionLockReason` mengembalikan `def.syaratPesan ?? 'Syarat khusus misi belum terpenuhi.'` bila `def.syaratFlag` belum aktif di `state.flags`; `doMission` ikut tunduk.
- [ ] **Step 4: Tes** — v9 tanpa `canonRelations` → v10 `{}`; v9 dengan relasi valid dimuat; relasi rusak ditolak; `CANON_RESPOND` lewat reducer; misi `latihan-bersama-asta` terkunci sebelum akses, terbuka sesudah memilih pilihan Asta; roundtrip save dengan relasi.
- [ ] **Step 5: Jalankan `npx tsc -b` dan `npx vitest run src/game`** → hijau.
- [ ] **Step 6: Commit** `feat: save v10, migrasi canonRelations, dan gerbang misi relasi (Tahap 5)`

### Task 3: Panel Relationships diperluas + dialog bercabang

**Files:**
- Create: `src/components/RelationshipsPanel.tsx`
- Modify: `src/components/HubPanels.tsx` (panel `relationships` memakai `RelationshipsPanel`)
- Test: `src/components/RelationshipsPanel.test.tsx`

- [ ] **Step 1: `RelationshipsPanel`** — Modal `Relationships` berisi: daftar legasi lama (tetap) + bagian "Karakter Kanon" (semua karakter dari `CANON_CHARACTERS`, urut tersedia-dulu): nama, pasukan, status ditemui/belum, badge sikap (Suka/Netral/Tidak suka), bar Affinity & Trust (bila sudah ditemui), status hidup, jadwal/lokasi, tombol "Temui" (disabled + alasan via `canonLockReason`).
- [ ] **Step 2: Tampilan dialog** — saat "Temui" diklik, modal berganti ke dialog karakter: sambutan sesuai sikap, teks node, pilihan respons dengan ringkasan efek (`describeCanonEffects`) dan alasan terkunci (`choiceLockReason`); setelah memilih, tampilkan balasan, ringkasan efek (termasuk total affinity/trust baru), tombol "Lanjut" bila `choice.next` ada, atau "Selesai" kembali ke daftar. Dispatch `CANON_RESPOND`.
- [ ] **Step 3: Tes komponen** — render daftar, tombol `Temui` aktif untuk karakter tersedia & nonaktif dengan alasan untuk yang tidak tersedia; klik `Temui` menampilkan dialog + ringkasan efek; klik pilihan mengirim `CANON_RESPOND` dan menampilkan balasan + perubahan affinity/trust; pilihan terkunci nonaktif; node lanjutan tampil setelah "Lanjut".
- [ ] **Step 4: `npx vitest run src/components/RelationshipsPanel.test.tsx`** → hijau.
- [ ] **Step 5: Commit** `feat: panel Relationships dengan relasi karakter kanon dan dialog bercabang (Tahap 5)`

### Task 4: Verifikasi penuh, dokumentasi, commit & push

- [ ] `npx tsc -b` exit 0
- [ ] `npx vitest run` hijau
- [ ] `npm run build` exit 0
- [ ] QA preview (desktop + 360 px): buka Relationships, temui Asta, pilih respons, cek perubahan affinity/trust, jurnal `Relasi`, misi `Latihan Bersama Asta` terbuka, konsol 0 error, tanpa overflow horizontal.
- [ ] Perbarui `README.md`, `docs/DESAIN-GABUNGAN.md`, status spec (Tahap 5 selesai).
- [ ] Commit `feat: Tahap 5 - karakter kanon, relasi, dan save v10` + `docs: catat Tahap 5 karakter kanon, save v10`, push `origin main`.
