# Fase 1 — Shell BitGrimoire + Actions Bulanan Implementation Plan

> **For agentic workers:** Implement task-by-task, run the verify command after each task. Steps use checkbox (`- [ ]`).

**Goal:** Ganti kerangka tampilan ke layout teal/emas ala referensi (rail kiri, top bar jam dunia/AP, panel tengah, feed kanan) dan aktifkan menu Actions dengan kalender, 3 AP/bulan, 8 aktivitas deterministik, serta simpan v2 yang memigrasi save v1.

**Architecture:** Basis tetap `D:\Black Clover Game` (React/TS strict/Vite/Tailwind/useReducer). Logika baru murni di `src/game/actions.ts`, data di `src/data/activities.json`, state `actions` di `GameState`. UI: `ActionsPanel` inline di area utama, kartu ringkas di `DashboardScreen`, rail profil + feed di `App`.

**Tech Stack:** React 18, TypeScript strict, Vite, Tailwind 3, Vitest.

**Spec:** `docs/DESAIN-GABUNGAN.md` (Fase 1).

## Global Constraints

- Save v1 (termasuk `kitab-takdirku-Aria (1).json`) wajib bisa diimpor lewat `parseSave` dan menjadi v2 utuh.
- Key localStorage tetap: `bcktk:autosave`, `bcktk:slot:1..3`, `bcktk:settings`.
- Tidak ada tombol mati atau fitur setengah jadi; menu Tahap 2+ tetap terkunci dengan ikon gembok.
- Ekonomi hanya Yul; tidak menambah dependency baru; semua teks berbahasa Indonesia.
- Setiap batch verifikasi: `npx tsc -b`, `npm test -- --reporter=dot`, `npm run build`.

## Review Focus

- Save v1 dengan `phase: 'dashboard'` (Aria) harus lolos validasi setelah migrasi, bukan hanya save fase awal.
- Aktivitas harus ditolak bila AP habis, `phase !== 'dashboard'`, atau id tidak dikenal — tanpa mengubah state.
- "Akhiri Bulan" ke-12 harus menaikkan usia tepat sekali dan me-reset bulan ke 1, tahun +1, AP = 3.
- HP/Mana setelah aktivitas tidak boleh melebihi max (clamp oleh `applyStatEffects`).
- Data `actions` rusak di save v2 harus ditolak `parseSave`, bukan bikin crash.

---

### Task 1: Data aktivitas & tipe

**Files:**
- Create: `src/data/activities.json`
- Modify: `src/data/index.ts`, `src/types/game.ts`

**Interfaces:**
- Produces: `ActivityCategory`, `ActivityDef`, `ActivityLogEntry`, `ActionState`; `ACTIVITIES`, `getActivity(id)`; `GameState.actions`.

- [ ] **Step 1:** Tambah tipe di `src/types/game.ts`:

```ts
export type ActivityCategory = 'latihan' | 'pekerjaan' | 'istirahat' | 'belajar';
export interface ActivityDef {
  id: string;
  category: ActivityCategory;
  name: string;
  description: string;
  icon: string;
  effects: EffectMap;
}
export interface ActivityLogEntry { activityId: string; year: number; month: number; }
export interface ActionState { year: number; month: number; ap: number; apMax: number; recent: ActivityLogEntry[]; }
```
Tambahkan `actions: ActionState;` ke `GameState`.

- [ ] **Step 2:** Tulis 8 aktivitas (2 per kategori) ke `activities.json` dengan nilai persis:

| id | category | name | effects |
|---|---|---|---|
| latihan-fisik | latihan | Latihan Fisik | strength +2, defense +1, exp 8 |
| latihan-sihir | latihan | Latihan Sihir | magicPower +2, maxMana +1, mana +2, exp 10 |
| bantu-warga | pekerjaan | Bantu Warga | yul +5, reputation +2, exp 6 |
| jaga-kedai | pekerjaan | Jaga Kedai | yul +8, luck +1, exp 4 |
| tidur-cukup | istirahat | Tidur Cukup | hp +14, mana +8 |
| refleksi-diri | istirahat | Refleksi Diri | intelligence +1, luck +1, exp 6 |
| baca-buku | belajar | Baca Buku | intelligence +2, exp 9 |
| latih-mantra | belajar | Latih Mantra | magicPower +1, maxMana +1, intelligence +1, exp 8 |

- [ ] **Step 3:** Ekspor `ACTIVITIES`, `getActivity(id)` dari `src/data/index.ts`.

---

### Task 2: Logika murni Actions

**Files:**
- Create: `src/game/actions.ts`, `src/game/actions.test.ts`
- Modify: `src/game/reducer.ts`

**Interfaces:**
- Produces: `AP_MAX = 3`, `MONTHS_PER_YEAR = 12`, `createActionState()`, `activityLockReason(state, id): string | null`, `doActivity(state, id): GameState`, `endMonth(state): GameState`, `calendarLabel(actions): string`.
- Consumes: `applyEffects` (`./events`), `formatEffectSummary` (`./progression`), `getActivity`, `ACTIVITIES`.

- [ ] **Step 1:** Tulis tes gagal di `actions.test.ts`: (a) state baru `{year:1,month:1,ap:3,apMax:3,recent:[]}`; (b) `doActivity` mengurangi AP 1, menambah efek, membuat entri jurnal, mengisi `recent[0]`; (c) AP habis → `doActivity` mengembalikan state identik; (d) `phase !== 'dashboard'` ditolak; (e) id tak dikenal ditolak; (f) hp di-clamp ke maxHp; (g) `endMonth` dari Bulan 12 → `{year:2,month:1,ap:3}`, `character.age + 1`, entri jurnal; (h) `endMonth` dari Bulan 5 → `{month:6}`, usia tetap.
- [ ] **Step 2:** Jalankan `npx vitest run src/game/actions.test.ts` → FAIL (modul belum ada).
- [ ] **Step 3:** Implementasi `src/game/actions.ts`; `doActivity` hanya aktif pada `phase === 'dashboard'`, memakai `applyEffects(character, def.effects)` tanpa pengali, menambah jurnal (gaya `j{journalCounter+1}`) untuk aksi dan tiap level-up; `endMonth` reset `ap: apMax`, majukan bulan, dan saat bulan > 12: `month: 1, year + 1, character.age + 1` + jurnal "Tahun Baru / Usia".
- [ ] **Step 4:** Tambah `GameAction` `{ type: 'DO_ACTIVITY'; activityId: string }` dan `{ type: 'END_MONTH' }` di `reducer.ts`; inisialisasi `actions: createActionState()` di `createPlaceholderState` dan `createNewGame`. Tambah tes reducer.
- [ ] **Step 5:** `npx vitest run src/game/actions.test.ts src/game/reducer.test.ts` → PASS.

---

### Task 3: Save v2 + migrasi v1

**Files:**
- Modify: `src/game/save.ts`, `src/game/save.test.ts`

**Interfaces:**
- Produces: `SAVE_VERSION = 2`; `validateGameState` mewajibkan `actions` valid; `migrateState` v1→v2.

- [ ] **Step 1:** Tes: envelope v1 (dibuat manual dari state dengan `version:1` tanpa `actions`) → `parseSave` ok, `migratedFrom === 1`, `state.version === 2`, `actions` default; save v2 rusak (`actions.month = 13`, `ap = 'x'`, `recent` bukan array) ditolak; state v1 dengan save Aria-shaped phase `dashboard` ok setelah migrasi.
- [ ] **Step 2:** Implementasi: `SAVE_VERSION = 2`; `validateActions`; `migrateState` case 1 menambah `{...state, version: 2, actions: createActionState()}`; `parseSave` tetap migrasi sebelum validasi.
- [ ] **Step 3:** `npx vitest run src/game/save.test.ts` → PASS. Perbaiki tes lama yang membangun state manual bila perlu.

---

### Task 4: Tema teal/emas + shell

**Files:**
- Modify: `tailwind.config.js`, `src/index.css`, `src/App.tsx`, `src/components/TopBar.tsx`, `src/components/Sidebar.tsx`, `src/components/ProfileCard.tsx`
- Create: `src/components/WorldFeed.tsx`, `src/components/MobileNav.tsx`, `src/components/RailProfile.tsx`

- [ ] **Step 1:** Remap token warna (night `#08131a`, abyss `#0c1b23`, plum `#10252b`, grape `#16343a`, amethyst `#2c5560`, magenta `#74e0c4`, rose `#9ff0da`, silver `#e6efe9`, steel `#9fb4b4`, gold `#e5bd6b`); update `index.css` ambient & glow ke teal.
- [ ] **Step 2:** `TopBar`: jam dunia `Tahun {year} · Bulan {month}`, usia, AP pips `AP {ap}/{apMax}`, Yul, ikon. Sembunyikan jam bila fase belum `dashboard` (tampilkan usia seperti sebelumnya).
- [ ] **Step 3:** `Sidebar`: menu `actions` aktif; grup sesuai desain; `Settings` pindah ke top bar (tetap ada di drawer); label kunci tetap.
- [ ] **Step 4:** `App`: grid 3 kolom (`lg` rail kiri berisi `RailProfile` + `Sidebar`; `xl` feed kanan `WorldFeed`); `ProfileCard` tetap untuk drawer mobile; `MobileNav` bottom nav di `< lg`; hub panel non-Actions dirender inline di `<main>` lewat prop `inline` pada `Modal`.
- [ ] **Step 5:** `npx tsc -b` → exit 0; `npm test -- --reporter=dot` → PASS.

---

### Task 5: Panel Actions + kartu dasbor + art

**Files:**
- Create: `src/components/ActionsPanel.tsx`, `src/components/ActivityCard.tsx`, `src/components/FantasyBackdrop.tsx`
- Modify: `src/screens/DashboardScreen.tsx`, `src/components/HubPanels.tsx`, `src/App.tsx`

- [ ] **Step 1:** `ActionsPanel`: header "Bulan X · Tahun Y" + AP pips; tab kategori `Semua/Latihan/Pekerjaan/Istirahat/Belajar`; grid kartu aktivitas (ikon, nama, deskripsi, chip hadiah dari `formatEffectSummary`, biaya `1 AP`); klik → `dispatch({type:'DO_ACTIVITY'})`, toast ringkas hasil (state lokal, hilang 2,5 dtk); AP 0 → kartu `disabled` dengan alasan; footer tombol "Akhiri Bulan" (konfirmasi inline bila masih ada AP) → `dispatch({type:'END_MONTH'})`.
- [ ] **Step 2:** `DashboardScreen`: tambah kartu `Aksi Bulan Ini` (kalender, AP pips, 3 aktivitas terakhir, tombol "Buka Aksi" → panel actions); ganti hero/background ke `FantasyBackdrop` (SVG low-poly orisinal gaya River) bila `squad` sudah ada.
- [ ] **Step 3:** `HubPanels`: `panel === 'actions'` memakai `ActionsPanel`; `HubKey` di `App` ditambah `'actions'`; `HubPanelModal` memakai `Modal inline` untuk semua panel hub.
- [ ] **Step 4:** `npm test -- --reporter=dot`, `npm run build` → exit 0.

---

### Task 6: Verifikasi browser + dokumen

- [ ] `npm run preview -- --port 4173 --strictPort` lalu uji via Chrome DevTools: impor save Aria (v1) lewat modal Simpan → dashboard memuat; buka Actions → lakukan 1 aktivitas (AP 3→2, Yul/stat berubah), "Akhiri Bulan" ×11 → Bulan 12, 1× lagi → Tahun 2 Bulan 1 Usia 16; reload → state bertahan.
- [ ] Uji lebar mobile 390px: bottom nav, drawer, Actions tetap bisa dipakai.
- [ ] Update `README.md` (bagian fitur Tahap 2 Fase 1 + catatan save v2) dan tambah `docs/LAPORAN-FASE-1.md` (hasil perintah + bukti browser).
- [ ] `git add -A && git commit -m "feat: shell teal/gold + Actions bulanan (Fase 1)"`.
