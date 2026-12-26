# Tahap 6 — Dunia, Peta Kerajaan & Perjalanan: Implementation Plan

> **For agentic workers:** jalankan task berurutan. Setiap task diakhiri verifikasi.

**Goal:** Membuka tab **Kingdom** (peta 4 kerajaan), memberi `world.locationId` arti nyata lewat perjalanan berbiaya AP + Yul,
gerbang progres per lokasi, dan panel **Local** yang menampilkan isi lokasi sekarang. Save naik ke v11.

**Architecture:** Data lokasi statis di `src/data/worldLocations.json` dibaca modul murni `src/game/travel.ts`
(`travelLockReason`, `travel`, `locationsOfKingdom`, `locationMissions`, `locationActivities`). Satu action reducer
`TRAVEL` memvalidasi gerbang & biaya lalu menulis `world.locationId` + `world.visitedLocations` + Jurnal. UI memakai
`KingdomPanel` (peta) dan `LocalPanel` (isi lokasi) yang ditambahkan ke whitelist `HubKey`.

**Tech Stack:** React 18 + TypeScript + Vite + Tailwind, `useReducer`, JSON typed, Vitest + Testing Library (jsdom).

**Spec:** `docs/superpowers/specs/2026-12-26-revisi-bitgrimoire-overhaul-design.md` §7.4

## Global Constraints

- Stack tetap; tanpa peta pustaka pihak ketiga, tanpa gambar eksternal — peta dibuat dari elemen DOM/SVG sendiri.
- Perjalanan memakai AP bulan berjalan (tidak melompati bulan), biaya AP + Yul; gerbang gagal = tombol nonaktif dengan alasan.
- Lokasi terkunci tetap tampil beserta syaratnya (tidak disembunyikan).
- Save v1..v10 wajib termigrasi ke v11 (`world.visitedLocations` default `['hage']`).
- Mobile 360 px tanpa overflow horizontal; peta bisa dipakai mouse & sentuh.
- Verifikasi: `npx tsc -b` exit 0, `npx vitest run` hijau, `npm run build` exit 0, QA preview.

---

### Task 1: Tipe, data lokasi, dan mesin perjalanan

- Modify `src/types/game.ts`: `WorldGate`, `WorldLocationDef`, `WorldState.visitedLocations`, `MissionDef.lokasi`, `ActivityDef.lokasi`.
- Create `src/data/worldLocations.json` + `WORLD_LOCATIONS`/`getLocation` di `src/data/index.ts`.
- Create `src/game/travel.ts` (murni) + `src/game/travel.test.ts`.

### Task 2: Save v11, action TRAVEL, gerbang misi lokal

- `SAVE_VERSION = 11`, `validateWorld` menerima `visitedLocations`, migrasi v10→v11.
- `reducer.ts`: `{ type: 'TRAVEL'; locationId }` → `travel(state, id)`.
- `missionLockReason`/`activityLockReason` menghormati `lokasi`.

### Task 3: UI peta & lokal

- `KingdomPanel.tsx` (peta 4 kerajaan, kartu lokasi, syarat, tombol Pergi) + tes.
- `LocalPanel.tsx` (lokasi sekarang, aktivitas & misi lokal) + tes.
- `Sidebar` membuka `kingdom`; `HubPanels` meneruskan `kingdom`/`local`; `TopBar` membaca `world.locationId`.

### Task 4: Verifikasi, dokumentasi, push

- tsc/vitest/build, QA preview desktop + 360 px, README + DESAIN-GABUNGAN + status spec, commit & push.
