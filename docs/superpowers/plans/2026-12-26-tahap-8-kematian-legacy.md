# Tahap 8 — Kematian dan Legacy (save v13)

> Hasil kerja setelah Tahap 7. Semua perubahan sudah terverifikasi.

**Tujuan:** memenuhi spec §7.6 — kematian hanya lewat pertarungan berisiko mematikan dengan peringatan jelas
(atau usia tua / pensiun seperti sebelumnya), epilog menampilkan ringkasan hidup, dan penerus mewarisi subset
warisan secara transparan. Aktivitas biasa, misi normal, dan duel ujian tetap hanya cedera/pingsan.

## Yang dibangun

1. **Tipe** (`src/types/game.ts`)
   - `MissionDef.lethal?` + `enemyId?`; `BattleState.context: 'exam-duel' | 'lethal-encounter'` + `missionId?`.
   - `DeathCause = 'usia tua' | 'pensiun' | 'gugur'`; `DeathRisk = 'legacy' | 'safe'`.
   - `EpilogueSummary` (cause, causeLabel, age, name, rank, level, squadName, titles, achievements, relations,
     assets `{ yul, clovers, gear, inheritedYul, heirlooms }`, chronicleHighlights).
   - `GameState.epilogue: EpilogueSummary | null`.
   - `LegacyState` diperluas (opsional): `titles`, `heirlooms`, `inheritedYul`, `causeOfDeath`, `ageAtDeath`,
     `chronicleHighlights`.
   - `Settings.deathRisk: DeathRisk` (default `'legacy'`).
2. **Data**
   - `src/data/enemies.json`: musuh baru `iblis-reruntuhan` ("Iblis Reruntuhan", Penjaga Dungeon; 150 HP,
     28 Magic Power dasar, atribut gelap/bayangan/kutukan/racun/api/darah/tulang/binatang).
   - `src/data/missions.json`: `serangan-iblis` ("Hadapi Sarang Iblis") kini `lethal: true`, `enemyId: "iblis-reruntuhan"`,
     deskripsi memuat peringatan kematian.
3. **Mesin**
   - `src/game/actions.ts`: `isLethalMission(id)`; `doMission` untuk misi mematikan memotong AP lalu memulai
     pertarungan (`startBattle(..., 'lethal-encounter', def.id)`), sementara misi biasa tetap selesai instan;
     hadiah misi dipisah ke `applyMissionCompletion(state, def)` (tanpa potong AP).
   - `src/game/lethal.ts` (baru, murni): `finishLethalEncounter(state, battle, deathRisk)` —
     menang → misi selesai (hadiah, promosi, vitalitas) ke dasbor; mundur → dasbor tanpa hadiah;
     kalah + `legacy` → `dieInBattle` (fase `epilogue`, epilog `gugur`, warisan bertambah);
     kalah + `safe` → pingsan/cedera (HP 0 → pingsan, sisa AP hangus, satu luka). `DEFAULT_DEATH_RISK`, `normalizeDeathRisk`.
   - `src/game/legacy.ts`: `emptyLegacy` memuat field v13; `deriveTitles`, `heirloomNames`, `inheritedYulFrom`
     (10% Yul mendiang, maks. 150), `buildEpilogueSummary`, `dieInBattle`; `legacyFromState` mengisi gelar, pusaka,
     porsi Yul, sebab kematian, usia, catatan sejarah Kronik; `legacyBonus.yul` ikut menjumlahkan `inheritedYul`;
     `retireLife` (usia tua/pensiun) mengisi `epilogue`.
   - `src/game/reducer.ts`: aksi `BATTLE_FINISH` menerima `deathRisk?`; `BATTLE_FINISH` bercabang ke
     `finishLethalEncounter` untuk konteks `lethal-encounter`; `INHERIT_LIFE` mengosongkan `epilogue` dan pindah ke `create`;
     state baru/placeholder memiliki `epilogue: null`.
   - `src/game/combat.ts`: `startBattle` menerima `missionId?`; teks log "pertarungan" vs "duel" mengikuti konteks.
4. **Simpan & pengaturan** (`src/game/save.ts`, `src/game/storage.ts`)
   - `SAVE_VERSION = 13`; validasi `epilogue` dan field warisan baru; migrasi v1..v12 → v13 mengisi default
     (`epilogue: null`; simpan lama di fase epilog disusun ringkasannya lewat `buildEpilogueSummary`).
   - `DEFAULT_SETTINGS.deathRisk = 'legacy'`; `loadSettings` menormalkan nilai asing ke `'legacy'`;
     `loadLegacy` membaca field warisan baru.
5. **UI**
   - `src/components/SettingsModal.tsx`: saklar "Risiko kematian di misi mematikan (matikan untuk Mode Aman)".
   - `src/components/ActionsPanel.tsx` & `src/components/LocalPanel.tsx`: kartu misi mematikan menampilkan chip
     **Mematikan**, kotak peringatan (berbeda saat Mode Aman aktif), tombol "Masuk Pertarungan", dan toast saat masuk.
   - `src/screens/BattleScreen.tsx`: chip **Misi Mematikan** + **Risiko Kematian / Mode Aman**, teks banner hasil
     (Gugur / Pingsan / Kemenangan / Mundur), tombol "Lanjutkan" mengirim `deathRisk` dari pengaturan.
   - `src/screens/EpilogueScreen.tsx`: ringkasan hidup (sebab, usia, pangkat, gelar, pencapaian, relasi penting, aset,
     catatan sejarah) + bagian warisan yang transparan (yang diwariskan vs tidak) + tombol
     "Mulai Kehidupan Berikutnya (dengan warisan)" dan "Kembali ke Menu Simpan".
   - `src/App.tsx`: fase `battle` dan `epilogue` selalu menutupi panel hub yang sedang terbuka (mis. panel Actions
     tidak lagi menutupi pertarungan yang baru dimulai dari kartu misi).
   - `src/components/LegacyCard.tsx`: menampilkan gelar & pusaka keluarga bila ada.
6. **Uji**
   - Baru: `src/game/lethal.test.ts` (8 tes) — misi mematikan memulai pertarungan & memotong AP; menang menyelesaikan
     misi; kalah legacy → epilog `gugur` + warisan + save tetap lolos roundtrip; kalah Mode Aman → pingsan; mundur;
     reducer & `INHERIT_LIFE` + bonus Yul warisan; usia tua/pensiun; `normalizeDeathRisk`/`applyMissionCompletion`.
   - `legacy.test.ts` (+2 tes gelar/pusaka/porsi Yul/catatan sejarah & ringkasan epilog), `save.test.ts` (+3 tes
     migrasi v12→v13, epilog lama disusun ulang, validasi epilog; jumlah tes & `SAVE_VERSION` 13; pengaturan `deathRisk`).

## Verifikasi

- `npx tsc -b` exit 0
- `npx vitest run` → 341/341 hijau (25 berkas)
- `npm run build` exit 0
- QA preview `http://127.0.0.1:4188`: save v12 dimigrasi ke v13 (`epilogue: null`, warisan berisi field baru);
  kartu **Hadapi Sarang Iblis** menampilkan chip & peringatan **Mematikan**; mulai misi → layar **Misi Mematikan**
  + chip **Risiko Kematian** (Iblis Reruntuhan, 388 HP); kalah → banner **Gugur** → Lanjutkan → epilog "Mengenang Arka"
  dengan `epilogue.cause: 'gugur'`, warisan `lives: 1`, `inheritedYul: 50`, gelar & catatan sejarah; konsol bersih.

## Belum

- Perubahan kalender (time skip per tahun, mulai usia 0/bayi) diminta pengguna setelah tahap ini → dikerjakan sebagai
  tahap berikutnya (save v14).
- Ekonomi (Equipment/Career/Market) tetap terkunci seperti sebelumnya.
