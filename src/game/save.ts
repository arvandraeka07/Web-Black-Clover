import { ATTRIBUTES, BUSINESSES, FATE_CARDS, NATURES, ORIGINS, PARTY_COMPANIONS, PROPERTIES, SPECIAL_GRIMOIRES, SPIRITS, TRADE_GOODS } from '../data';
import type { GameState, PartyState, Phase, SaveEnvelope, SquadBond } from '../types/game';
import { AP_MAX, createActionState } from './actions';
import { CANON_AFFINITY_MAX, CANON_AFFINITY_MIN, emptyCanonRelations } from './canon';
import { buildEpilogueSummary, emptyLegacy } from './legacy';
import { emptyParty } from './party';
import { emptySquadBonds } from './relationships';
import { emptyRomance } from './romance';
import { STAT_KEYS } from './progression';
import { emptyWorldState } from './world';

/** Versi format simpan saat ini. Naikkan bila struktur GameState berubah. */
export const SAVE_VERSION = 34;

const VALID_GRIMOIRE_JENIS = ['biasa', 'kegelapan', 'kosong', 'kuno', 'roh', 'suci', 'iblis', 'sejati', 'anti-sihir'];
const VALID_SPECIAL_GRIMOIRE_IDS = SPECIAL_GRIMOIRES.map((g) => g.id);
const EQUIPMENT_SLOTS = ['weapon', 'zirah', 'sepatu', 'jimat'] as const;

const VALID_PHASES: Phase[] = [
  'create',
  'childhood',
  'grimoire',
  'story',
  'exam',
  'battle',
  'squad',
  'dashboard',
  'epilogue',
  'rebirth',
];
const VALID_ATTRIBUTES: string[] = ATTRIBUTES.map((a) => a.id);
const VALID_ORIGINS: string[] = ORIGINS.map((o) => o.id);
const VALID_NATURES: string[] = NATURES.map((n) => n.id);
const VALID_BATTLE_STATUS = ['ongoing', 'won', 'lost', 'fled'];
const VALID_COMBAT_STATUS_IDS = [
  'beku', 'lumpuh', 'racun', 'terbakar', 'terikat', 'pendarahan', 'serang-naik', 'tahan-naik',
];

export interface ParseSuccess {
  ok: true;
  state: GameState;
  savedAt?: string;
  migratedFrom?: number;
}

export interface ParseFailure {
  ok: false;
  error: string;
}

export type ParseResult = ParseSuccess | ParseFailure;

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function isNum(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

export function isPhase(v: unknown): v is Phase {
  return typeof v === 'string' && (VALID_PHASES as string[]).includes(v);
}

function validateCharacter(c: unknown): string | null {
  if (!isRecord(c)) return 'Data karakter tidak valid.';
  if (typeof c.name !== 'string' || c.name.trim().length === 0) return 'Nama karakter tidak valid.';
  for (const key of ['age', 'level', 'exp', 'attrPoints', 'skillPoints']) {
    if (!isNum(c[key])) return `Data karakter (${key}) tidak valid.`;
  }
  if ((c.level as number) < 1 || (c.level as number) > 60) return 'Level karakter di luar batas.';
  if (!isRecord(c.stats)) return 'Statistik karakter tidak valid.';
  const stats = c.stats as Record<string, unknown>;
  for (const key of STAT_KEYS) {
    if (!isNum(stats[key])) return `Statistik karakter (${key}) tidak valid.`;
  }
  if (!VALID_ATTRIBUTES.includes(c.attribute as string)) return 'Atribut karakter tidak valid.';
  if (!VALID_ORIGINS.includes(c.origin as string)) return 'Asal karakter tidak valid.';
  if (!VALID_NATURES.includes(c.nature as string)) return 'Sifat karakter tidak valid.';
  if (!isRecord(c.appearance)) return 'Penampilan karakter tidak valid.';
  if (!isRecord(c.lineage)) return 'Data garis keturunan tidak valid.';
  if (!isRecord(c.skillMastery)) return 'Data mastery jurus tidak valid.';
  return null;
}

function validateActions(a: unknown): string | null {
  if (!isRecord(a)) return 'Data kalender aksi tidak valid.';
  const { year, month, ap, apMax, recent } = a;
  if (!isNum(year) || !Number.isInteger(year) || year < 1) return 'Tahun aksi tidak valid.';
  if (!isNum(month) || !Number.isInteger(month) || month < 1 || month > 12) return 'Bulan aksi tidak valid.';
  if (!isNum(apMax) || !Number.isInteger(apMax) || apMax < 1) return 'Batas AP tidak valid.';
  if (!isNum(ap) || !Number.isInteger(ap) || ap < 0 || ap > apMax) return 'AP tidak valid.';
  if (!Array.isArray(recent) || recent.length > 6) return 'Riwayat aktivitas tidak valid.';
  for (const entry of recent) {
    if (!isRecord(entry) || typeof entry.activityId !== 'string' || !isNum(entry.year) || !isNum(entry.month)) {
      return 'Riwayat aktivitas rusak.';
    }
  }
  // Fase 2/3: denyut kehidupan, misi, dan kode.
  if (!isNum(a.happiness) || a.happiness < 0 || a.happiness > 100) return 'Kebahagiaan tidak valid.';
  if (a.pendingEventId !== null && typeof a.pendingEventId !== 'string') return 'Peristiwa bulanan tidak valid.';
  // v12: peristiwa dunia bercabang yang menunggu pilihan.
  if (a.pendingWorldEventId !== null && typeof a.pendingWorldEventId !== 'string') {
    return 'Peristiwa dunia tidak valid.';
  }
  for (const key of ['clovers', 'spins', 'blessedSpins', 'missionsDone'] as const) {
    if (!isNum(a[key]) || !Number.isInteger(a[key]) || (a[key] as number) < 0) return `Data aksi (${key}) tidak valid.`;
  }
  if (!Array.isArray(a.codesRedeemed) || a.codesRedeemed.some((c) => typeof c !== 'string')) return 'Daftar kode tidak valid.';
  // Fase 4: Takdir (tiket, pity, kartu, kunci) dan Toko Clover (gear).
  if (!isNum(a.tickets) || !Number.isInteger(a.tickets) || a.tickets < 0) return 'Data aksi (tickets) tidak valid.';
  if (!isNum(a.pity) || !Number.isInteger(a.pity) || a.pity < 0 || a.pity > 10) return 'Data aksi (pity) tidak valid.';
  const fateCards = a.fateCards;
  if (!Array.isArray(fateCards) || (fateCards.length !== 0 && fateCards.length !== FATE_CARDS.length)) {
    return 'Kartu takdir tidak valid.';
  }
  for (let i = 0; i < fateCards.length; i++) {
    const idx = fateCards[i];
    if (!isNum(idx) || !Number.isInteger(idx) || idx < 0 || idx >= (FATE_CARDS[i]?.cards.length ?? 0)) {
      return 'Kartu takdir tidak valid.';
    }
  }
  if (
    !Array.isArray(a.fateLocks) ||
    a.fateLocks.length !== FATE_CARDS.length ||
    a.fateLocks.some((v) => typeof v !== 'boolean')
  ) {
    return 'Kunci takdir tidak valid.';
  }
  if (!Array.isArray(a.gear) || a.gear.some((g) => typeof g !== 'string')) return 'Daftar perlengkapan tidak valid.';
  // Fase 5 (v6): misi yang sudah diselesaikan pada kehidupan ini (bonus pertama).
  if (!Array.isArray(a.clearedMissions) || a.clearedMissions.some((m) => typeof m !== 'string')) {
    return 'Daftar misi yang diselesaikan tidak valid.';
  }
  // v7: jumlah pembelian AP Ekstra bulan ini (harga bertingkat).
  if (!isNum(a.apPurchases) || !Number.isInteger(a.apPurchases) || a.apPurchases < 0) {
    return 'Data aksi (apPurchases) tidak valid.';
  }
  // v8: luka yang ditanggung (0..3).
  if (!isNum(a.wounds) || !Number.isInteger(a.wounds) || a.wounds < 0 || a.wounds > 3) {
    return 'Data aksi (wounds) tidak valid.';
  }
  // v15: perlengkapan yang dimiliki & yang sedang dipakai per slot.
  if (!Array.isArray(a.ownedEquipment) || a.ownedEquipment.some((e) => typeof e !== 'string')) {
    return 'Daftar perlengkapan dimiliki tidak valid.';
  }
  if (!isRecord(a.equipment)) return 'Data perlengkapan terpakai tidak valid.';
  for (const slot of EQUIPMENT_SLOTS) {
    const v = (a.equipment as Record<string, unknown>)[slot];
    if (v !== null && typeof v !== 'string') return `Slot perlengkapan (${slot}) tidak valid.`;
  }
  // v16: karier, lembur tahunan, dan pembelian pasar tahun berjalan.
  if (a.careerId !== null && typeof a.careerId !== 'string') return 'Data karier tidak valid.';
  if (
    a.careerOvertimeYear !== null &&
    (!isNum(a.careerOvertimeYear) || !Number.isInteger(a.careerOvertimeYear) || a.careerOvertimeYear < 1)
  ) {
    return 'Data lembur karier tidak valid.';
  }
  if (!isRecord(a.marketBought)) return 'Data pembelian pasar tidak valid.';
  for (const v of Object.values(a.marketBought)) {
    if (!isNum(v) || !Number.isInteger(v) || v < 0) return 'Data pembelian pasar tidak valid.';
  }
  // v19: properti yang dimiliki (Tahap 25).
  if (
    !Array.isArray(a.properties) ||
    a.properties.some((id) => typeof id !== 'string' || !PROPERTIES.some((p) => p.id === id))
  ) {
    return 'Daftar properti tidak valid.';
  }
  // v34: usaha & dagang komoditas (Tahap 40).
  if (
    !Array.isArray(a.businesses) ||
    a.businesses.some((id) => typeof id !== 'string' || !BUSINESSES.some((b) => b.id === id))
  ) {
    return 'Daftar usaha tidak valid.';
  }
  if (!isRecord(a.tradeStock)) return 'Data stok dagang tidak valid.';
  for (const [key, value] of Object.entries(a.tradeStock)) {
    if (!TRADE_GOODS.some((g) => g.id === key)) return 'Komoditas dagang tidak dikenal.';
    if (!isNum(value) || !Number.isInteger(value) || value < 0) return 'Data stok dagang tidak valid.';
  }
  if (!isRecord(a.tradeBought)) return 'Data pembelian dagang tidak valid.';
  for (const [key, value] of Object.entries(a.tradeBought)) {
    if (!TRADE_GOODS.some((g) => g.id === key)) return 'Komoditas dagang tidak dikenal.';
    if (!isNum(value) || !Number.isInteger(value) || value < 0) return 'Data pembelian dagang tidak valid.';
  }
  return null;
}

function validateLegacy(l: unknown): string | null {
  if (!isRecord(l)) return 'Data warisan tidak valid.';
  if (!isNum(l.lives) || !Number.isInteger(l.lives) || l.lives < 0) return 'Data warisan (lives) tidak valid.';
  if (typeof l.bestRank !== 'string') return 'Data warisan (bestRank) tidak valid.';
  if (!isNum(l.totalReputation) || l.totalReputation < 0) return 'Data warisan (totalReputation) tidak valid.';
  if (!Array.isArray(l.names) || l.names.some((n) => typeof n !== 'string')) return 'Data warisan (names) tidak valid.';
  // v13: gelar, pusaka, porsi Yul, sebab kematian, usia, catatan sejarah (opsional untuk simpan lama).
  if (l.titles !== undefined && !isValidStringList(l.titles)) return 'Data warisan (titles) tidak valid.';
  if (l.heirlooms !== undefined && !isValidStringList(l.heirlooms)) return 'Data warisan (heirlooms) tidak valid.';
  if (l.inheritedYul !== undefined && (!isNum(l.inheritedYul) || l.inheritedYul < 0)) {
    return 'Data warisan (inheritedYul) tidak valid.';
  }
  if (l.causeOfDeath !== undefined && typeof l.causeOfDeath !== 'string') return 'Data warisan (causeOfDeath) tidak valid.';
  if (l.ageAtDeath !== undefined && (!isNum(l.ageAtDeath) || l.ageAtDeath < 0)) {
    return 'Data warisan (ageAtDeath) tidak valid.';
  }
  if (l.chronicleHighlights !== undefined && !isValidStringList(l.chronicleHighlights)) {
    return 'Data warisan (chronicleHighlights) tidak valid.';
  }
  // v17: pasangan & anak mendiang (opsional untuk simpan lama).
  if (l.partnerName !== undefined && typeof l.partnerName !== 'string') {
    return 'Data warisan (partnerName) tidak valid.';
  }
  if (l.children !== undefined) {
    if (!Array.isArray(l.children)) return 'Data warisan (children) tidak valid.';
    for (const child of l.children) {
      if (!isRecord(child)) return 'Data warisan anak rusak.';
      if (typeof child.id !== 'string' || typeof child.name !== 'string') return 'Identitas warisan anak tidak valid.';
      if (!isNum(child.bornYear) || child.bornYear < 1) return 'Tahun lahir warisan anak tidak valid.';
      if (typeof child.warisan !== 'string') return 'Warisan anak (warisan) tidak valid.';
      if (!isRecord(child.bonus)) return 'Warisan statistik anak tidak valid.';
      for (const key of ['maxHp', 'maxMana', 'magicPower', 'luck'] as const) {
        const n = (child.bonus as Record<string, unknown>)[key];
        if (!isNum(n) || n < 0) return `Warisan statistik anak (${key}) tidak valid.`;
      }
    }
  }
  // v18: rebirth — jumlah rebirth, klan, ras, dan daftar trait permanen (opsional untuk simpan lama).
  if (l.rebirths !== undefined && (!isNum(l.rebirths) || !Number.isInteger(l.rebirths) || l.rebirths < 0)) {
    return 'Data warisan (rebirths) tidak valid.';
  }
  if (l.clanId !== undefined && l.clanId !== null && typeof l.clanId !== 'string') {
    return 'Data warisan (clanId) tidak valid.';
  }
  if (l.raceId !== undefined && l.raceId !== null && typeof l.raceId !== 'string') {
    return 'Data warisan (raceId) tidak valid.';
  }
  if (l.traits !== undefined && !isValidStringList(l.traits)) {
    return 'Data warisan (traits) tidak valid.';
  }
  return null;
}

const VALID_DEATH_CAUSES = ['usia tua', 'pensiun', 'gugur'];

// v13: ringkasan hidup mendiang untuk layar epilog.
function validateEpilogue(e: unknown): string | null {
  if (e === null) return null;
  if (!isRecord(e)) return 'Data epilog tidak valid.';
  if (typeof e.cause !== 'string' || !VALID_DEATH_CAUSES.includes(e.cause)) return 'Sebab kematian epilog tidak dikenal.';
  if (typeof e.causeLabel !== 'string' || typeof e.name !== 'string' || typeof e.rank !== 'string') {
    return 'Data epilog tidak valid.';
  }
  if (!isNum(e.age) || e.age < 0 || !isNum(e.level) || e.level < 1) return 'Usia/level epilog tidak valid.';
  if (e.squadName !== null && typeof e.squadName !== 'string') return 'Nama pasukan epilog tidak valid.';
  for (const key of ['titles', 'achievements', 'chronicleHighlights'] as const) {
    if (!isValidStringList(e[key])) return `Data epilog (${key}) tidak valid.`;
  }
  if (!Array.isArray(e.relations)) return 'Relasi epilog tidak valid.';
  for (const rel of e.relations) {
    if (!isRecord(rel) || typeof rel.id !== 'string' || typeof rel.name !== 'string' || !isNum(rel.affinity) || !isNum(rel.trust)) {
      return 'Relasi epilog rusak.';
    }
  }
  if (!isRecord(e.assets)) return 'Aset epilog tidak valid.';
  const assets = e.assets as Record<string, unknown>;
  for (const key of ['yul', 'clovers', 'gear', 'inheritedYul'] as const) {
    if (!isNum(assets[key]) || (assets[key] as number) < 0) return `Aset epilog (${key}) tidak valid.`;
  }
  if (!isValidStringList(assets.heirlooms)) return 'Pusaka epilog tidak valid.';
  return null;
}

const VALID_CHRONICLE_KINDS = ['kanon', 'terjadi', 'alternatif'];

function validateWorld(w: unknown): string | null {
  if (!isRecord(w)) return 'Data dunia tidak valid.';
  if (typeof w.locationId !== 'string' || w.locationId.trim().length === 0) return 'Lokasi dunia tidak valid.';
  // v11: riwayat lokasi yang pernah dikunjungi.
  if (!isValidStringList(w.visitedLocations)) return 'Riwayat lokasi dunia tidak valid.';
  if (!Array.isArray(w.chronicle)) return 'Kronik dunia tidak valid.';
  for (const entry of w.chronicle) {
    if (!isRecord(entry) || typeof entry.id !== 'string' || typeof entry.judul !== 'string' || typeof entry.teks !== 'string') {
      return 'Isi kronik dunia rusak.';
    }
    if (!isNum(entry.tahun) || !Number.isInteger(entry.tahun) || entry.tahun < 1) return 'Tahun kronik dunia tidak valid.';
    if (!isNum(entry.bulan) || !Number.isInteger(entry.bulan) || entry.bulan < 1 || entry.bulan > 12) {
      return 'Bulan kronik dunia tidak valid.';
    }
    if (typeof entry.jenis !== 'string' || !VALID_CHRONICLE_KINDS.includes(entry.jenis)) {
      return 'Jenis kronik dunia tidak dikenal.';
    }
    if (entry.sebab !== undefined && typeof entry.sebab !== 'string') return 'Sebab kronik dunia tidak valid.';
  }
  if (!isRecord(w.flags)) return 'Flag dunia tidak valid.';
  for (const value of Object.values(w.flags)) {
    if (typeof value !== 'boolean' && !isNum(value)) return 'Nilai flag dunia tidak valid.';
  }
  if (!isRecord(w.factionStandings)) return 'Pengaruh faksi tidak valid.';
  for (const value of Object.values(w.factionStandings)) {
    if (!isNum(value)) return 'Nilai pengaruh faksi tidak valid.';
  }
  if (!Array.isArray(w.firedWorldEvents) || w.firedWorldEvents.some((id) => typeof id !== 'string')) {
    return 'Daftar peristiwa dunia tidak valid.';
  }
  // v32: pilihan peristiwa bercabang yang tersimpan.
  if (!isRecord(w.branchChoices)) return 'Pilihan kronik alternatif tidak valid.';
  for (const value of Object.values(w.branchChoices)) {
    if (!isNum(value) || !Number.isInteger(value) || value < 0) return 'Indeks pilihan kronik alternatif tidak valid.';
  }
  return null;
}

function isValidStringList(v: unknown): v is string[] {
  return Array.isArray(v) && v.every((item) => typeof item === 'string');
}

// v10: relasi pemain dengan karakter kanon Black Clover.
function validateCanonRelations(c: unknown): string | null {
  if (!isRecord(c)) return 'Data relasi karakter kanon tidak valid.';
  for (const value of Object.values(c)) {
    if (!isRecord(value)) return 'Relasi karakter kanon rusak.';
    for (const key of ['affinity', 'trust'] as const) {
      const n = value[key];
      if (!isNum(n) || n < CANON_AFFINITY_MIN || n > CANON_AFFINITY_MAX) {
        return `Nilai ${key} relasi kanon tidak valid.`;
      }
    }
    if (typeof value.met !== 'boolean' || typeof value.alive !== 'boolean') {
      return 'Status relasi karakter kanon tidak valid.';
    }
    if (value.lastMonth !== undefined && (!isNum(value.lastMonth) || !Number.isInteger(value.lastMonth) || value.lastMonth < 1)) {
      return 'Bulan terakhir relasi kanon tidak valid.';
    }
    if (value.answered !== undefined && !isValidStringList(value.answered)) {
      return 'Riwayat pilihan relasi kanon tidak valid.';
    }
    if (value.reached !== undefined && !isValidStringList(value.reached)) {
      return 'Node dialog relasi kanon tidak valid.';
    }
  }
  return null;
}

const ROMANCE_MAX_VALUE = 100;
const MAX_CHILDREN_SAVE = 5;
const MAX_CHILD_TRAINING_SAVE = 5;

// v17: romansa, pernikahan, dan anak (Tahap 16).
function validateRomance(r: unknown): string | null {
  if (!isRecord(r)) return 'Data keluarga tidak valid.';
  if (r.partnerId !== null && typeof r.partnerId !== 'string') return 'Data pasangan tidak valid.';
  for (const key of ['partnerSince', 'marriedYear'] as const) {
    const v = r[key];
    if (v !== null && (!isNum(v) || !Number.isInteger(v) || v < 1)) return `Data keluarga (${key}) tidak valid.`;
  }
  if (!isRecord(r.courtship)) return 'Data pendekatan tidak valid.';
  for (const value of Object.values(r.courtship)) {
    if (!isRecord(value)) return 'Data pendekatan rusak.';
    for (const key of ['affinity', 'trust'] as const) {
      const n = value[key];
      if (!isNum(n) || n < 0 || n > ROMANCE_MAX_VALUE) return `Nilai ${key} pendekatan tidak valid.`;
    }
    if (typeof value.met !== 'boolean') return 'Status pendekatan tidak valid.';
    if (value.lastYear !== null && (!isNum(value.lastYear) || !Number.isInteger(value.lastYear) || value.lastYear < 1)) {
      return 'Tahun pendekatan terakhir tidak valid.';
    }
  }
  if (!Array.isArray(r.children) || r.children.length > MAX_CHILDREN_SAVE) return 'Daftar anak tidak valid.';
  for (const child of r.children) {
    if (!isRecord(child)) return 'Data anak rusak.';
    if (typeof child.id !== 'string' || typeof child.name !== 'string' || child.name.trim().length === 0) {
      return 'Identitas anak tidak valid.';
    }
    if (typeof child.warisan !== 'string' || typeof child.sifat !== 'string') return 'Warisan anak tidak valid.';
    for (const key of ['bornYear'] as const) {
      if (!isNum(child[key]) || !Number.isInteger(child[key]) || child[key] < 1) return 'Tahun lahir anak tidak valid.';
    }
    if (!isNum(child.latihan) || !Number.isInteger(child.latihan) || child.latihan < 0 || child.latihan > MAX_CHILD_TRAINING_SAVE) {
      return 'Jumlah latihan anak tidak valid.';
    }
    if (child.latihanTahun !== null && (!isNum(child.latihanTahun) || !Number.isInteger(child.latihanTahun))) {
      return 'Tahun latihan anak tidak valid.';
    }
    if (!isRecord(child.bonus)) return `Warisan statistik anak tidak valid.`;
    for (const key of ['maxHp', 'maxMana', 'magicPower', 'luck'] as const) {
      const n = (child.bonus as Record<string, unknown>)[key];
      if (!isNum(n) || n < 0) return `Warisan statistik anak (${key}) tidak valid.`;
    }
  }
  return null;
}

const VALID_ASSIST_KINDS = ['strike', 'heal', 'buff', 'guard'];

/** v30: bersihkan data party lama/rusak menjadi bentuk PartyState yang aman. */
function sanitizeParty(raw: unknown): PartyState {
  if (!isRecord(raw)) return emptyParty();
  const companion =
    typeof raw.companion === 'string' && PARTY_COMPANIONS.some((c) => c.id === raw.companion) ? raw.companion : null;
  const spirits = Array.isArray(raw.spirits)
    ? Array.from(
        new Set(
          raw.spirits.filter(
            (id): id is string => typeof id === 'string' && SPIRITS.some((s) => s.id === id),
          ),
        ),
      )
    : [];
  const activeSpirit =
    typeof raw.activeSpirit === 'string' && spirits.includes(raw.activeSpirit) ? raw.activeSpirit : null;
  return { companion, spirits, activeSpirit };
}

function validateParty(p: unknown): string | null {
  if (!isRecord(p)) return 'Data party tidak valid.';
  if (p.companion !== null && (typeof p.companion !== 'string' || !PARTY_COMPANIONS.some((c) => c.id === p.companion))) {
    return 'Rekan party tidak dikenal.';
  }
  if (!Array.isArray(p.spirits)) return 'Daftar roh tidak valid.';
  for (const id of p.spirits) {
    if (typeof id !== 'string' || !SPIRITS.some((s) => s.id === id)) return 'Roh/iblis terkontrak tidak dikenal.';
  }
  if (p.activeSpirit !== null && (typeof p.activeSpirit !== 'string' || !(p.spirits as string[]).includes(p.activeSpirit))) {
    return 'Roh aktif tidak valid.';
  }
  return null;
}

/** v31: bersihkan ikatan anggota pasukan dari data lama/rusak. */
function sanitizeSquadBonds(raw: unknown): Record<string, SquadBond> {
  if (!isRecord(raw)) return emptySquadBonds();
  const out: Record<string, SquadBond> = {};
  for (const [id, value] of Object.entries(raw)) {
    if (!isRecord(value)) continue;
    const sesi = value.sesi;
    if (!isNum(sesi) || sesi < 0) continue;
    const lastYear = value.lastYear;
    out[id] = {
      sesi: Math.floor(sesi),
      ...(isNum(lastYear) ? { lastYear } : {}),
    };
  }
  return out;
}

function validateSquadBonds(b: unknown): string | null {
  if (!isRecord(b)) return 'Data ikatan pasukan tidak valid.';
  for (const value of Object.values(b)) {
    if (!isRecord(value)) return 'Ikatan pasukan rusak.';
    if (!isNum(value.sesi) || !Number.isInteger(value.sesi) || value.sesi < 0) return 'Sesi ikatan tidak valid.';
    if (value.lastYear !== undefined && !isNum(value.lastYear)) return 'Tahun ikatan tidak valid.';
  }
  return null;
}

/** Validasi bentuk GameState. Mengembalikan pesan error atau null bila valid. */
export function validateGameState(input: unknown): string | null {
  if (!isRecord(input)) return 'State game tidak valid.';
  const s = input;
  if (s.version !== SAVE_VERSION) return 'Versi state game tidak cocok.';
  if (!isPhase(s.phase)) return 'Fase permainan tidak dikenal.';
  if (!isNum(s.seed) || !isNum(s.rngState) || !isNum(s.turn)) return 'Data acak/giliran tidak valid.';
  if (typeof s.createdAt !== 'string') return 'Waktu pembuatan game tidak valid.';

  const charErr = validateCharacter(s.character);
  if (charErr) return charErr;

  if (!isRecord(s.childhood)) return 'Data masa kecil tidak valid.';
  if (typeof (s.childhood as Record<string, unknown>).age !== 'number') return 'Data usia masa kecil tidak valid.';
  if (typeof (s.childhood as Record<string, unknown>).step !== 'string') return 'Data tahap masa kecil tidak valid.';

  if (!isRecord(s.story)) return 'Data cerita tidak valid.';
  const story = s.story as Record<string, unknown>;
  if (
    story.chapter !== 1 &&
    story.chapter !== 2 &&
    story.chapter !== 3 &&
    story.chapter !== 4 &&
    story.chapter !== 5 &&
    story.chapter !== 6 &&
    story.chapter !== 7 &&
    story.chapter !== 8 &&
    story.chapter !== 9 &&
    story.chapter !== 10 &&
    story.chapter !== 11
  ) {
    return 'Chapter cerita tidak dikenal.';
  }
  if (!isNum(story.sceneIndex)) return 'Data adegan cerita tidak valid.';

  if (!isRecord(s.grimoire)) return 'Data grimoire tidak valid.';
  const grimoireJenis = (s.grimoire as Record<string, unknown>).jenis;
  if (grimoireJenis !== undefined && (typeof grimoireJenis !== 'string' || !VALID_GRIMOIRE_JENIS.includes(grimoireJenis))) {
    return 'Jenis grimoire tidak dikenal.';
  }
  const grimoireSpecialId = (s.grimoire as Record<string, unknown>).specialId;
  if (grimoireSpecialId !== undefined && (typeof grimoireSpecialId !== 'string' || !VALID_SPECIAL_GRIMOIRE_IDS.includes(grimoireSpecialId))) {
    return 'Grimoire khusus tidak dikenal.';
  }
  if (grimoireSpecialId !== undefined) {
    const def = SPECIAL_GRIMOIRES.find((g) => g.id === grimoireSpecialId);
    if (!def || def.jenis !== grimoireJenis) return 'Jenis grimoire khusus tidak cocok.';
  }
  if (!isRecord(s.flags)) return 'Data flag tidak valid.';
  if (!isRecord(s.relationships)) return 'Data hubungan tidak valid.';
  if (!isRecord(s.eventHistory)) return 'Riwayat event tidak valid.';
  if (!Array.isArray(s.journal)) return 'Jurnal tidak valid.';
  for (const entry of s.journal) {
    if (!isRecord(entry) || typeof entry.teks !== 'string' || typeof entry.judul !== 'string') return 'Isi jurnal rusak.';
  }
  if (!isNum(s.journalCounter)) return 'Penghitung jurnal tidak valid.';
  const actionsErr = validateActions(s.actions);
  if (actionsErr) return actionsErr;
  if (!Array.isArray(s.offers)) return 'Data tawaran pasukan tidak valid.';

  // v5: warisan lintas kehidupan.
  const legacyErr = validateLegacy(s.legacy);
  if (legacyErr) return legacyErr;

  // v9: dunia & Kronik Kerajaan.
  const worldErr = validateWorld(s.world);
  if (worldErr) return worldErr;

  // v10: relasi karakter kanon.
  const canonErr = validateCanonRelations(s.canonRelations);
  if (canonErr) return canonErr;

  // v17: romansa, pernikahan, dan anak (Tahap 16).
  const romanceErr = validateRomance(s.romance);
  if (romanceErr) return romanceErr;

  // v30: party & roh iblis (Tahap 36).
  const partyErr = validateParty(s.party);
  if (partyErr) return partyErr;

  // v31: ikatan anggota pasukan (Tahap 37).
  const bondsErr = validateSquadBonds(s.squadBonds);
  if (bondsErr) return bondsErr;

  // v13: ringkasan hidup mendiang (null selama masih hidup).
  if (s.epilogue === undefined) return 'Data epilog tidak ditemukan.';
  const epilogueErr = validateEpilogue(s.epilogue);
  if (epilogueErr) return epilogueErr;

  const phase = s.phase;
  if (phase === 'exam') {
    if (!isRecord(s.exam)) return 'Data ujian tidak ditemukan.';
  }
  if (phase === 'battle') {
    if (!isRecord(s.battle)) return 'Data pertarungan tidak ditemukan.';
    const b = s.battle as Record<string, unknown>;
    if (!isRecord(b.player) || !isRecord(b.enemy) || !Array.isArray(b.queue) || !isNum(b.round)) {
      return 'Data pertarungan rusak.';
    }
    if (typeof b.status !== 'string' || !VALID_BATTLE_STATUS.includes(b.status)) return 'Status pertarungan tidak dikenal.';
    // v30: bantuan rekan/roh dalam pertarungan (opsional untuk simpan lama).
    if (b.assists !== undefined) {
      if (!Array.isArray(b.assists)) return 'Bantuan pertarungan tidak valid.';
      for (const a of b.assists) {
        if (
          !isRecord(a) ||
          typeof a.id !== 'string' ||
          (a.source !== 'companion' && a.source !== 'spirit') ||
          typeof a.name !== 'string' ||
          typeof a.kind !== 'string' ||
          !VALID_ASSIST_KINDS.includes(a.kind) ||
          !isNum(a.power) ||
          typeof a.used !== 'boolean'
        ) {
          return 'Bantuan pertarungan tidak valid.';
        }
      }
    }
    // v15: status tempur aktif (beku/lumpuh/racun/...) tiap combatant — opsional untuk simpan lama.
    for (const unit of [b.player, b.enemy] as Record<string, unknown>[]) {
      if (unit.statuses === undefined) continue;
      if (!Array.isArray(unit.statuses)) return 'Status tempur tidak valid.';
      for (const st of unit.statuses) {
        if (
          !isRecord(st) ||
          typeof st.id !== 'string' ||
          !VALID_COMBAT_STATUS_IDS.includes(st.id) ||
          !isNum(st.turns) ||
          !Number.isInteger(st.turns) ||
          st.turns < 1
        ) {
          return 'Status tempur tidak valid.';
        }
      }
    }
  }
  if (phase === 'squad' && (s.offers as unknown[]).length === 0) return 'Tawaran pasukan kosong.';

  return null;
}

type MigrateResult = { ok: true; state: unknown } | { ok: false; error: string };

/**
 * Migrasi struktur simpan lama ke versi terbaru.
 * - v1 → v4: tambah kalender aksi bulanan default (Tahun 1 Bulan 1, AP penuh) + field denyut kehidupan + Takdir/Toko.
 * - v2/v3 → v4: pertahankan kalender/riwayat lama, lengkapi field baru (Takdir, Toko, dan field yang belum ada).
 * - v5 → v6: daftar misi yang sudah diselesaikan (bonus pertama Clover).
 * - v6 → v7: penghitung pembelian AP Ekstra per bulan (harga bertingkat).
 * - v7 → v8: jumlah luka (vitalitas); simpan lama dianggap tanpa luka.
 * - v8 → v9: state dunia (lokasi awal, kronik kosong, flags, pengaruh faksi, peristiwa yang sudah terjadi).
 * - v9 → v10: relasi karakter kanon (kosong untuk simpan lama).
 * - v10 → v11: riwayat lokasi yang dikunjungi (`world.visitedLocations`).
 * - v11 → v12: peristiwa dunia bercabang yang tertunda (`actions.pendingWorldEventId`, default null).
 * - v12 → v13: warisan diperluas (gelar, pusaka, porsi Yul, sebab kematian, usia, catatan sejarah) dan
 *   ringkasan epilog (`epilogue`, default null; simpan lama yang sudah di fase epilog disusun ulang).
 * - v13 → v14: kalender tahunan (Tahap 9) — bulan selalu 1, AP tahunan (`apMax` = 12, sisa AP lama dijepit),
 *   dan state masa bayi mulai usia 0 untuk permainan baru.
 * - v14 → v15: sistem perlengkapan (Tahap 13) — `actions.ownedEquipment` (default kosong),
 *   `actions.equipment` (semua slot null), dan `grimoire.jenis` (default 'biasa').
 * - v15 → v16: karier & pasar (Tahap 15) — `actions.careerId` (default null),
 *   `actions.careerOvertimeYear` (default null), dan `actions.marketBought` (default kosong).
 * - v16 → v17: keluarga (Tahap 16) — `romance` kosong dan catatan jurnal.
 * - v17 → v18: rebirth (Tahap 17) — `legacy.rebirths` (0), `clanId`/`raceId` (null), `traits` (kosong),
 *   dan catatan jurnal pemberitahuan.
 * - v18 → v19: properti (Tahap 25) — `actions.properties` (default kosong) dan catatan jurnal pemberitahuan.
 * - v19 → v20: Chapter 2 (Tahap 26) — `story.chapter` (default 1 untuk simpan lama) dan catatan jurnal pemberitahuan.
 * - v20 → v21: Chapter 3 (Tahap 27) — `story.chapter` menerima nilai 3 dan catatan jurnal pemberitahuan.
 * - v21 → v22: Chapter 4 (Tahap 28) — `story.chapter` menerima nilai 4 dan catatan jurnal pemberitahuan.
 * - v22 → v23: Chapter 5 (Tahap 29) — `story.chapter` menerima nilai 5 dan catatan jurnal pemberitahuan.
 * - v23 → v24: Chapter 6 (Tahap 30) — `story.chapter` menerima nilai 6 dan catatan jurnal pemberitahuan.
 * - v24 → v25: Chapter 7 (Tahap 31) — `story.chapter` menerima nilai 7 dan catatan jurnal pemberitahuan.
 * - v25 → v26: Chapter 8 (Tahap 32) — `story.chapter` menerima nilai 8 dan catatan jurnal pemberitahuan.
 * - v26 → v27: Chapter 9 (Tahap 33) — `story.chapter` menerima nilai 9 dan catatan jurnal pemberitahuan.
 * - v27 → v28: Chapter 10 (Tahap 34) — `story.chapter` menerima nilai 10 dan catatan jurnal pemberitahuan.
 * - v28 → v29: Chapter 11 (Tahap 35) — `story.chapter` menerima nilai 11 dan catatan jurnal pemberitahuan.
 * - v29 → v30: party & roh iblis (Tahap 36) — `party` kosong (rekan & roh aktif null) dan catatan jurnal.
 * - v30 → v31: relationships penuh (Tahap 37) — `squadBonds` kosong dan catatan jurnal.
 * - v31 → v32: kronik alternatif lanjutan (Tahap 38) — `world.branchChoices` kosong dan catatan jurnal.
 * - v32 → v33: grimoire khusus (Tahap 39) — `grimoire.specialId` opsional dan catatan jurnal.
 * - v33 → v34: ekonomi lanjutan (Tahap 40) — `actions.businesses` (default kosong), `actions.tradeStock` &
 *   `actions.tradeBought` (default kosong) dan catatan jurnal.
 */
function migrateState(state: unknown, fromVersion: number): MigrateResult {
  if (fromVersion === SAVE_VERSION) return { ok: true, state };
  if (fromVersion < 1 || fromVersion >= SAVE_VERSION) {
    return { ok: false, error: `Versi simpan v${fromVersion} tidak didukung.` };
  }
  if (!isRecord(state)) return { ok: false, error: `State simpan v${fromVersion} tidak valid.` };
  const defaults = createActionState();
  const existing = state.actions;
  const actions = fromVersion === 1 || !isRecord(existing) ? defaults : { ...defaults, ...existing };
  // v5: warisan lintas kehidupan (default kosong untuk simpan lama).
  const legacyRaw = isRecord(state.legacy) ? state.legacy : emptyLegacy();
  // v13: warisan diperluas — isi nilai default untuk field yang belum ada tanpa menimpa yang valid.
  const legacy = {
    ...legacyRaw,
    titles: isValidStringList(legacyRaw.titles) ? legacyRaw.titles : [],
    heirlooms: isValidStringList(legacyRaw.heirlooms) ? legacyRaw.heirlooms : [],
    inheritedYul: isNum(legacyRaw.inheritedYul) && legacyRaw.inheritedYul >= 0 ? legacyRaw.inheritedYul : 0,
    causeOfDeath: typeof legacyRaw.causeOfDeath === 'string' ? legacyRaw.causeOfDeath : '',
    ageAtDeath: isNum(legacyRaw.ageAtDeath) && legacyRaw.ageAtDeath >= 0 ? legacyRaw.ageAtDeath : 0,
    chronicleHighlights: isValidStringList(legacyRaw.chronicleHighlights) ? legacyRaw.chronicleHighlights : [],
    // v18: rebirth (default kosong untuk simpan lama).
    rebirths: isNum(legacyRaw.rebirths) && Number.isInteger(legacyRaw.rebirths) && legacyRaw.rebirths >= 0 ? legacyRaw.rebirths : 0,
    clanId: typeof legacyRaw.clanId === 'string' && legacyRaw.clanId ? legacyRaw.clanId : null,
    raceId: typeof legacyRaw.raceId === 'string' && legacyRaw.raceId ? legacyRaw.raceId : null,
    traits: isValidStringList(legacyRaw.traits) ? legacyRaw.traits : [],
  };
  // v6: daftar misi yang sudah diselesaikan pada kehidupan ini (bonus pertama Clover).
  const clearedMissions = Array.isArray(actions.clearedMissions) ? actions.clearedMissions : [];
  // v7: penghitung pembelian AP Ekstra pada bulan berjalan.
  const apPurchases = isNum(actions.apPurchases) && actions.apPurchases >= 0 ? actions.apPurchases : 0;
  // v8: luka vitalitas (simpan lama dianggap tanpa luka).
  const wounds = isNum(actions.wounds) ? Math.max(0, Math.min(3, Math.round(actions.wounds))) : 0;
  // v9: dunia & kronik (simpan lama mendapat dunia default; dunia yang ada dibiarkan untuk divalidasi).
  // v11: riwayat lokasi kunjungan — simpan v9/v10 mendapat lokasi sekarang saja.
  const rawWorld = state.world === undefined ? emptyWorldState() : (state.world as Record<string, unknown>);
  const visitedRaw = (rawWorld as { visitedLocations?: unknown }).visitedLocations;
  const visitedLocations = Array.isArray(visitedRaw)
    ? visitedRaw.filter((id): id is string => typeof id === 'string')
    : [typeof rawWorld.locationId === 'string' && rawWorld.locationId ? rawWorld.locationId : 'hage'];
  const rawBranchChoices = rawWorld.branchChoices;
  const branchChoices: Record<string, number> = {};
  if (isRecord(rawBranchChoices)) {
    for (const [key, value] of Object.entries(rawBranchChoices)) {
      if (isNum(value) && Number.isInteger(value) && value >= 0) branchChoices[key] = value;
    }
  }
  const world = { ...rawWorld, visitedLocations, branchChoices };
  // v10: relasi karakter kanon (simpan lama mendapat relasi kosong).
  const canonRelations = state.canonRelations === undefined ? emptyCanonRelations() : state.canonRelations;
  // v12: peristiwa dunia bercabang yang tertunda (simpan lama tidak punya).
  const pendingWorldEventId =
    typeof actions.pendingWorldEventId === 'string' && actions.pendingWorldEventId
      ? actions.pendingWorldEventId
      : null;
  // v14: kalender tahunan — bulan dinormalkan ke 1, AP tahunan dipastikan minimal AP_MAX, sisa AP dijepit.
  const legacyApMax = isNum(actions.apMax) && actions.apMax >= 1 ? actions.apMax : AP_MAX;
  const legacyAp = isNum(actions.ap) && actions.ap >= 0 ? actions.ap : legacyApMax;
  const apMax = Math.max(AP_MAX, Math.round(legacyApMax));
  const ap = Math.max(0, Math.min(apMax, Math.round(legacyAp)));
  // v15: perlengkapan (default dari createActionState) + jenis grimoire yang belum ada/invalid → 'biasa'.
  const ownedEquipment = isValidStringList(actions.ownedEquipment) ? actions.ownedEquipment : [];
  const equipmentRaw: Record<string, unknown> = isRecord(actions.equipment) ? actions.equipment : {};
  const equipment = {
    weapon: typeof equipmentRaw.weapon === 'string' ? equipmentRaw.weapon : null,
    zirah: typeof equipmentRaw.zirah === 'string' ? equipmentRaw.zirah : null,
    sepatu: typeof equipmentRaw.sepatu === 'string' ? equipmentRaw.sepatu : null,
    jimat: typeof equipmentRaw.jimat === 'string' ? equipmentRaw.jimat : null,
  };
  // v16: karier & pasar (default dari createActionState; nilai valid dipertahankan).
  const careerId = typeof actions.careerId === 'string' && actions.careerId ? actions.careerId : null;
  const careerOvertimeYear =
    isNum(actions.careerOvertimeYear) && Number.isInteger(actions.careerOvertimeYear) && actions.careerOvertimeYear >= 1
      ? actions.careerOvertimeYear
      : null;
  const marketBoughtRaw = isRecord(actions.marketBought) ? actions.marketBought : {};
  const marketBought: Record<string, number> = {};
  for (const [key, value] of Object.entries(marketBoughtRaw)) {
    if (isNum(value) && Number.isInteger(value) && value >= 0) marketBought[key] = value;
  }
  // v19: properti (default kosong untuk simpan lama; id asing dibuang).
  const properties = isValidStringList(actions.properties)
    ? actions.properties.filter((id) => PROPERTIES.some((p) => p.id === id))
    : [];
  // v34: usaha & dagang komoditas (default kosong untuk simpan lama; id asing dibuang).
  const businesses = isValidStringList(actions.businesses)
    ? actions.businesses.filter((id) => BUSINESSES.some((b) => b.id === id))
    : [];
  const tradeStockRaw = isRecord(actions.tradeStock) ? actions.tradeStock : {};
  const tradeStock: Record<string, number> = {};
  for (const [key, value] of Object.entries(tradeStockRaw)) {
    if (TRADE_GOODS.some((g) => g.id === key) && isNum(value) && Number.isInteger(value) && value >= 0) {
      tradeStock[key] = value;
    }
  }
  const tradeBoughtRaw = isRecord(actions.tradeBought) ? actions.tradeBought : {};
  const tradeBought: Record<string, number> = {};
  for (const [key, value] of Object.entries(tradeBoughtRaw)) {
    if (TRADE_GOODS.some((g) => g.id === key) && isNum(value) && Number.isInteger(value) && value >= 0) {
      tradeBought[key] = value;
    }
  }
  // v20–v29: chapter cerita (simpan lama selalu berada di Chapter 1; chapter 2–11 dipertahankan).
  const rawStory = state.story;
  const story =
    rawStory === undefined
      ? rawStory
      : isRecord(rawStory)
        ? {
            ...rawStory,
            chapter:
              rawStory.chapter === 2 ||
              rawStory.chapter === 3 ||
              rawStory.chapter === 4 ||
              rawStory.chapter === 5 ||
              rawStory.chapter === 6 ||
              rawStory.chapter === 7 ||
              rawStory.chapter === 8 ||
              rawStory.chapter === 9 ||
              rawStory.chapter === 10 ||
              rawStory.chapter === 11
                ? rawStory.chapter
                : 1,
          }
        : rawStory;
  const rawGrimoire = isRecord(state.grimoire) ? state.grimoire : {};
  const rawJenis = rawGrimoire.jenis;
  const rawSpecialId = rawGrimoire.specialId;
  const specialId =
    typeof rawSpecialId === 'string' && VALID_SPECIAL_GRIMOIRE_IDS.includes(rawSpecialId) ? rawSpecialId : undefined;
  const grimoire =
    state.grimoire === undefined
      ? state.grimoire
      : {
          ...rawGrimoire,
          jenis: typeof rawJenis === 'string' && VALID_GRIMOIRE_JENIS.includes(rawJenis) ? rawJenis : 'biasa',
          ...(specialId ? { specialId } : {}),
        };
  // v17/v18: catat di jurnal fitur baru yang mulai dari nol pada simpan lama.
  const migratedJournal = Array.isArray(state.journal) ? state.journal : [];
  let journalCounter = isNum(state.journalCounter) ? state.journalCounter : migratedJournal.length;
  const rawCharacter = isRecord(state.character) ? state.character : {};
  const journalAge = isNum(rawCharacter.age) ? rawCharacter.age : 0;
  const journal = [...migratedJournal];
  if (fromVersion < 17) {
    journal.push({
      id: `j${journalCounter + 1}`,
      yang: 'Keluarga',
      judul: 'Catatan Keluarga Baru',
      teks: 'Sistem keluarga (pasangan, pernikahan, anak) kini tersedia. Kehidupan ini dimulai tanpa pasangan; dekatilah seseorang di lokasi yang sama untuk membangun keluarga.',
      usia: journalAge,
    });
    journalCounter += 1;
  }
  if (fromVersion < 18) {
    journal.push({
      id: `j${journalCounter + 1}`,
      yang: 'Rebirth',
      judul: 'Rebirth Keluarga Tersedia',
      teks: 'Setelah kehidupan ini berakhir, pilih klan, ras, dan undi satu trait permanen untuk generasi berikutnya. Bonusnya menumpuk di atas warisan yang sudah ada, tanpa batas jumlah rebirth.',
      usia: journalAge,
    });
    journalCounter += 1;
  }
  if (fromVersion < 19) {
    journal.push({
      id: `j${journalCounter + 1}`,
      yang: 'Properti',
      judul: 'Properti Tersedia',
      teks: 'Sistem properti kini tersedia: beli rumah dengan Yul di panel Property dan terima pendapatan sewa serta kebahagiaan setiap Akhiri Tahun.',
      usia: journalAge,
    });
    journalCounter += 1;
  }
  if (fromVersion < 20) {
    journal.push({
      id: `j${journalCounter + 1}`,
      yang: 'Cerita',
      judul: 'Chapter 2 Tersedia',
      teks: 'Chapter 2 — Misi Pertama kini tersedia. Setelah bergabung dengan pasukan, mulai misi perdana dari kartu Chapter 2 di dasbor.',
      usia: journalAge,
    });
    journalCounter += 1;
  }
  if (fromVersion < 21) {
    journal.push({
      id: `j${journalCounter + 1}`,
      yang: 'Cerita',
      judul: 'Chapter 3 Tersedia',
      teks: 'Chapter 3 — Dungeon kini tersedia. Setelah menuntaskan Misi Pertama, jelajahi dungeon kuno di kartu Chapter 3 pada dasbor.',
      usia: journalAge,
    });
    journalCounter += 1;
  }
  if (fromVersion < 22) {
    journal.push({
      id: `j${journalCounter + 1}`,
      yang: 'Cerita',
      judul: 'Chapter 4 Tersedia',
      teks: 'Chapter 4 — Serangan Ibu Kota kini tersedia. Setelah menuntaskan Dungeon, hadiri upacara penghargaan di kartu Chapter 4 pada dasbor.',
      usia: journalAge,
    });
    journalCounter += 1;
  }
  if (fromVersion < 23) {
    journal.push({
      id: `j${journalCounter + 1}`,
      yang: 'Cerita',
      judul: 'Chapter 5 Tersedia',
      teks: 'Chapter 5 — Kuil Bawah Laut kini tersedia. Setelah menggagalkan serangan ibu kota, jelajahi kuil di dasar laut dan hadapi Vetto di kartu Chapter 5 pada dasbor.',
      usia: journalAge,
    });
    journalCounter += 1;
  }
  if (fromVersion < 24) {
    journal.push({
      id: `j${journalCounter + 1}`,
      yang: 'Cerita',
      judul: 'Chapter 6 Tersedia',
      teks: 'Chapter 6 — Hutan Penyihir kini tersedia. Setelah menyegel kuil bawah laut, cari penawar kutukan di Hutan Penyihir dan hadapi invasi Diamond Kingdom bersama Fana di kartu Chapter 6 pada dasbor.',
      usia: journalAge,
    });
    journalCounter += 1;
  }
  if (fromVersion < 25) {
    journal.push({
      id: `j${journalCounter + 1}`,
      yang: 'Cerita',
      judul: 'Chapter 7 Tersedia',
      teks: 'Chapter 7 — Royal Knights kini tersedia. Setelah ekspedisi Hutan Penyihir, ikuti turnamen seleksi Royal Knights dan serbu markas Eye of the Midnight Sun di kartu Chapter 7 pada dasbor.',
      usia: journalAge,
    });
    journalCounter += 1;
  }
  if (fromVersion < 26) {
    journal.push({
      id: `j${journalCounter + 1}`,
      yang: 'Cerita',
      judul: 'Chapter 8 Tersedia',
      teks: 'Chapter 8 — Reinkarnasi Elf kini tersedia. Setelah menuntaskan seleksi Royal Knights, hadapi gelombang reinkarnasi Elf dan iblis Zagred di kartu Chapter 8 pada dasbor.',
      usia: journalAge,
    });
    journalCounter += 1;
  }
  if (fromVersion < 27) {
    journal.push({
      id: `j${journalCounter + 1}`,
      yang: 'Cerita',
      judul: 'Chapter 9 Tersedia',
      teks: 'Chapter 9 — Heart Kingdom kini tersedia. Setelah menaklukkan iblis Zagred, hadapi pengadilan, latihan di Heart Kingdom, dan serangan Dark Triad di kartu Chapter 9 pada dasbor.',
      usia: journalAge,
    });
    journalCounter += 1;
  }
  if (fromVersion < 28) {
    journal.push({
      id: `j${journalCounter + 1}`,
      yang: 'Cerita',
      judul: 'Chapter 10 Tersedia',
      teks: 'Chapter 10 — Spade Kingdom kini tersedia. Setelah menahan Dark Triad di Heart Kingdom, susupi benteng Spade Kingdom, bebaskan para kapten, dan hadapi Dante, Vanica, serta Zenon di kartu Chapter 10 pada dasbor.',
      usia: journalAge,
    });
    journalCounter += 1;
  }
  if (fromVersion < 29) {
    journal.push({
      id: `j${journalCounter + 1}`,
      yang: 'Cerita',
      judul: 'Chapter 11 Tersedia',
      teks: 'Chapter 11 — Takdir Terakhir kini tersedia. Setelah operasi Spade Kingdom, kumpulkan para kapten, susupi istana Kerajaan Clover, dan hadapi Lucius Zogratis di kartu Chapter 11 pada dasbor.',
      usia: journalAge,
    });
    journalCounter += 1;
  }
  if (fromVersion < 30) {
    journal.push({
      id: `j${journalCounter + 1}`,
      yang: 'Party',
      judul: 'Rekan & Roh Iblis Tersedia',
      teks: 'Panel Party kini tersedia: pilih rekan seperjuangan yang sudah dekat denganmu dan ikat kontrak dengan roh atau iblis. Rekan & roh aktif memberi bonus stat serta satu bantuan per pertarungan.',
      usia: journalAge,
    });
    journalCounter += 1;
  }
  if (fromVersion < 31) {
    journal.push({
      id: `j${journalCounter + 1}`,
      yang: 'Relasi',
      judul: 'Chemistry & Squad Members Tersedia',
      teks: 'Panel Relationships kini menampilkan Chemistry antar karakter yang sudah dikenal beserta bonus statnya, dan Squad Members pasukanmu bisa diajak latihan bersama (1 AP per tahun) untuk mempererat ikatan.',
      usia: journalAge,
    });
    journalCounter += 1;
  }
  if (fromVersion < 32) {
    journal.push({
      id: `j${journalCounter + 1}`,
      yang: 'Dunia',
      judul: 'Kronik Alternatif Lanjutan',
      teks: 'Peristiwa dunia bercabang kini berlanjut: pilihanmu membuka babak lanjutan dan tercatat sebagai Jalur Alternatif di panel Kronik Kerajaan.',
      usia: journalAge,
    });
    journalCounter += 1;
  }
  if (fromVersion < 33) {
    journal.push({
      id: `j${journalCounter + 1}`,
      yang: 'Pencapaian',
      judul: 'Grimoire Khusus Tersedia',
      teks: 'Grimoire bentuk iblis, True Magic, dan Anti-Sihir kini dapat diperoleh lewat Ritual Grimoire Khusus di panel Grimoire & Skills setelah syarat level, pangkat, statistik, Yul, dan AP terpenuhi.',
      usia: journalAge,
    });
    journalCounter += 1;
  }
  if (fromVersion < 34) {
    journal.push({
      id: `j${journalCounter + 1}`,
      yang: 'Ekonomi',
      judul: 'Usaha & Pasar Lanjutan Tersedia',
      teks: 'Panel Property kini memuat usaha yang memberi pendapatan bersih tiap tahun, dan panel Market memuat Pasar Lanjutan untuk membeli komoditas di kota sumber lalu menjualnya untung di kota tujuan.',
      usia: journalAge,
    });
    journalCounter += 1;
  }
  const base = {
    ...state,
    version: SAVE_VERSION,
    actions: {
      ...actions,
      month: 1,
      ap,
      apMax,
      clearedMissions,
      apPurchases,
      wounds,
      pendingWorldEventId,
      ownedEquipment,
      equipment,
      careerId,
      careerOvertimeYear,
      marketBought,
      properties,
      businesses,
      tradeStock,
      tradeBought,
    },
    ...(grimoire === undefined ? {} : { grimoire }),
    ...(story === undefined ? {} : { story }),
    legacy,
    world,
    canonRelations,
    // v17: keluarga (pasangan & anak) mulai bersih untuk simpan lama; pemain diberi tahu lewat jurnal.
    romance: emptyRomance(),
    // v30: party & roh iblis (default kosong untuk simpan lama).
    party: sanitizeParty(state.party),
    // v31: ikatan anggota pasukan (default kosong untuk simpan lama).
    squadBonds: sanitizeSquadBonds(state.squadBonds),
    journal,
    journalCounter,
  };
  // v13: ringkasan epilog (simpan lama yang sudah di fase epilog disusun dari datanya sendiri).
  let epilogue: unknown = state.epilogue === undefined ? null : state.epilogue;
  if (epilogue === null && state.phase === 'epilogue') {
    epilogue = buildEpilogueSummary({ ...base, epilogue: null } as unknown as GameState, 'usia tua');
  }
  return { ok: true, state: { ...base, epilogue } };
}

export function createEnvelope(state: GameState, savedAt: string = new Date().toISOString()): SaveEnvelope {
  return { version: SAVE_VERSION, savedAt, state };
}

/** Ubah state menjadi teks JSON amplop simpan. */
export function serializeState(state: GameState, savedAt: string = new Date().toISOString()): string {
  return JSON.stringify(createEnvelope(state, savedAt));
}

/**
 * Baca dan validasi data simpan (string JSON atau objek). Tidak pernah melempar error:
 * data rusak, kosong, atau versi tidak dikenal dikembalikan sebagai { ok: false, error }.
 */
export function parseSave(raw: unknown): ParseResult {
  try {
    let data: unknown = raw;
    if (typeof raw === 'string') {
      if (raw.trim().length === 0) return { ok: false, error: 'Data simpan kosong.' };
      data = JSON.parse(raw);
    }
    if (!isRecord(data)) return { ok: false, error: 'Format simpan tidak dikenali.' };
    const version = data.version;
    if (!isNum(version)) return { ok: false, error: 'Versi simpan tidak ditemukan.' };
    if (version > SAVE_VERSION) return { ok: false, error: `Simpan dibuat oleh versi lebih baru (v${version}).` };
    if (version < 1) return { ok: false, error: `Versi simpan v${version} tidak didukung.` };

    let state: unknown = data.state;
    let migratedFrom: number | undefined;
    if (version !== SAVE_VERSION) {
      const migrated = migrateState(state, version);
      if (!migrated.ok) return { ok: false, error: migrated.error };
      state = migrated.state;
      migratedFrom = version;
    }
    const error = validateGameState(state);
    if (error) return { ok: false, error };
    return {
      ok: true,
      state: state as GameState,
      savedAt: typeof data.savedAt === 'string' ? data.savedAt : undefined,
      migratedFrom,
    };
  } catch {
    return { ok: false, error: 'Data simpan rusak atau bukan JSON yang valid.' };
  }
}
