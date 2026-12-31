import { useState } from 'react';
import { getAttribute, getLineage, getNature, getOrigin, getSquad } from '../data';
import { ALLOCATABLE_STATS, STAT_LABELS, expToNext, formatEffectSummary } from '../game/progression';
import { CHAPTER2_CLOVERS, CHAPTER2_DONE_FLAG, CHAPTER2_REWARD } from '../game/chapter2';
import { CHAPTER3_CLOVERS, CHAPTER3_DONE_FLAG, CHAPTER3_REWARD } from '../game/chapter3';
import { CHAPTER4_CLOVERS, CHAPTER4_DONE_FLAG, CHAPTER4_REWARD } from '../game/chapter4';
import { CHAPTER5_CLOVERS, CHAPTER5_DONE_FLAG, CHAPTER5_REWARD } from '../game/chapter5';
import { CHAPTER6_CLOVERS, CHAPTER6_DONE_FLAG, CHAPTER6_REWARD } from '../game/chapter6';
import { CHAPTER7_CLOVERS, CHAPTER7_DONE_FLAG, CHAPTER7_REWARD } from '../game/chapter7';
import { CHAPTER8_CLOVERS, CHAPTER8_DONE_FLAG, CHAPTER8_REWARD } from '../game/chapter8';
import { CHAPTER9_CLOVERS, CHAPTER9_DONE_FLAG, CHAPTER9_REWARD } from '../game/chapter9';
import { CHAPTER10_CLOVERS, CHAPTER10_DONE_FLAG, CHAPTER10_REWARD } from '../game/chapter10';
import { CHAPTER11_CLOVERS, CHAPTER11_DONE_FLAG, CHAPTER11_REWARD } from '../game/chapter11';
import { toRoman } from '../game/roman';
import { useGame } from '../state/GameContext';
import type { StatKey } from '../types/game';
import { StatBar } from '../components/Bars';
import { CodexModal, type CodexTab } from '../components/CodexModal';
import { Icon, type IconName } from '../components/Icon';
import { AttributeIcon } from '../components/PixelIcon';
import { FantasyWorld } from '../art/FantasyWorld';
import { PixelPortrait } from '../art/PixelPortrait';
import { RarityChip } from '../components/RarityChip';
import { SkillList } from '../components/SkillList';
import { StatsPanel } from '../components/StatsPanel';
import { MonthlyEventCard } from '../components/MonthlyEventCard';
import { WorldEventCard } from '../components/WorldEventCard';
import { LegacyCard } from '../components/LegacyCard';
import { VitalityPanel } from '../components/VitalityPanel';
import { ComingUpCard } from '../components/ComingUpPanel';
import { QuickActions } from '../components/QuickActions';
import { raceName } from '../game/race';

const ALLOC_ICON: Record<string, IconName> = {
  maxHp: 'heart',
  maxMana: 'sparkles',
  magicPower: 'bolt',
  strength: 'swords',
  defense: 'shield',
  speed: 'footprints',
  intelligence: 'bookOpen',
  luck: 'star',
};

const ALLOC_PERKS: Record<string, string> = {
  maxHp: '+8 Max HP',
  maxMana: '+5 Max Mana',
  magicPower: '+1 Magic Power',
  strength: '+1 Strength',
  defense: '+1 Defense',
  speed: '+1 Speed',
  intelligence: '+1 Intelligence',
  luck: '+1 Luck',
};

interface BonusChapterCardProps {
  homeId: string;
  kicker: string;
  idleHeading: string;
  doneHeading: string;
  idleText: string;
  doneText: string;
  rewards: string[];
  clovers: number;
  done: boolean;
  ready: boolean;
  note: string;
  buttonLabel: string;
  onStart: () => void;
}

/** Kartu chapter sampingan (Chapter 2–11): mulai dari dasbor, hadiah sekali saja. */
function BonusChapterCard({
  homeId,
  kicker,
  idleHeading,
  doneHeading,
  idleText,
  doneText,
  rewards,
  clovers,
  done,
  ready,
  note,
  buttonLabel,
  onStart,
}: BonusChapterCardProps) {
  return (
    <section
      className={`relative overflow-hidden rounded-2xl border p-4 sm:p-5 ${done ? 'border-[#7ff0bd]/40 bg-[#7ff0bd]/[0.06]' : 'border-gold/60 bg-gradient-to-br from-[#1b2a1c] to-night'}`}
      aria-labelledby={homeId}
    >
      <div className="flex items-start gap-3">
        <span
          className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl border font-display text-xl ${
            done ? 'border-[#7ff0bd]/50 bg-[#7ff0bd]/10 text-[#7ff0bd]' : 'border-gold/60 bg-gold/15 text-gold'
          }`}
        >
          <Icon name={done ? 'check' : 'clover'} size={20} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="section-label">{kicker}</p>
          <h2 id={homeId} className="font-display text-2xl leading-tight text-gold sm:text-3xl">
            {done ? doneHeading : idleHeading}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-steel">{done ? doneText : idleText}</p>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {rewards.map((line) => (
              <span key={line} className="chip !px-2 !py-0.5 !text-[10px]">
                <Icon name={done ? 'check' : 'star'} size={10} className="text-gold" /> {line}
              </span>
            ))}
            <span className="chip !px-2 !py-0.5 !text-[10px]">
              <Icon name={done ? 'check' : 'sparkles'} size={10} className="text-gold" /> {clovers} Clover
            </span>
            <span className="chip !px-2 !py-0.5 !text-[10px]">
              <Icon name={done ? 'check' : 'flag'} size={10} className="text-gold" /> 1 misi pasukan
            </span>
          </div>
        </div>
      </div>
      {!done && (
        <div className="mt-3.5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[11px] leading-relaxed text-steel">{note}</p>
          {ready && (
            <button type="button" className="btn-gold w-full shrink-0 !px-5 !py-2.5 sm:w-auto" onClick={onStart}>
              {buttonLabel} <Icon name="arrowRight" size={16} />
            </button>
          )}
        </div>
      )}
    </section>
  );
}

/** Dasbor karakter setelah bergabung dengan pasukan: ringkasan Tahap 1, alokasi poin, roadmap chapter. */
export function DashboardScreen({
  onOpenActions,
  onOpenComingUp,
}: { onOpenActions?: () => void; onOpenComingUp?: () => void } = {}) {
  const { state, dispatch, play } = useGame();
  const [codexTab, setCodexTab] = useState<CodexTab | null>(null);
  if (!state) return null;
  const c = state.character;
  const attr = getAttribute(c.attribute);
  const origin = getOrigin(c.origin);
  const nature = getNature(c.nature);
  const squad = c.squad ? getSquad(c.squad) : undefined;
  const lineage = getLineage(c.lineage.id);
  const lineageHidden = c.lineage.hidden && !c.lineage.revealed;
  const nextExp = expToNext(c.level);
  const exam = state.exam;
  const recentJournal = [...state.journal].reverse().slice(0, 4);
  const chapter2Done = Boolean(state.flags[CHAPTER2_DONE_FLAG]);
  const chapter3Done = Boolean(state.flags[CHAPTER3_DONE_FLAG]);
  const chapter4Done = Boolean(state.flags[CHAPTER4_DONE_FLAG]);
  const chapter5Done = Boolean(state.flags[CHAPTER5_DONE_FLAG]);
  const chapter6Done = Boolean(state.flags[CHAPTER6_DONE_FLAG]);
  const chapter7Done = Boolean(state.flags[CHAPTER7_DONE_FLAG]);
  const chapter8Done = Boolean(state.flags[CHAPTER8_DONE_FLAG]);
  const chapter9Done = Boolean(state.flags[CHAPTER9_DONE_FLAG]);
  const chapter10Done = Boolean(state.flags[CHAPTER10_DONE_FLAG]);
  const chapter11Done = Boolean(state.flags[CHAPTER11_DONE_FLAG]);
  const chapter2Rewards = formatEffectSummary(CHAPTER2_REWARD);
  const chapter3Rewards = formatEffectSummary(CHAPTER3_REWARD);
  const chapter4Rewards = formatEffectSummary(CHAPTER4_REWARD);
  const chapter5Rewards = formatEffectSummary(CHAPTER5_REWARD);
  const chapter6Rewards = formatEffectSummary(CHAPTER6_REWARD);
  const chapter7Rewards = formatEffectSummary(CHAPTER7_REWARD);
  const chapter8Rewards = formatEffectSummary(CHAPTER8_REWARD);
  const chapter9Rewards = formatEffectSummary(CHAPTER9_REWARD);
  const chapter10Rewards = formatEffectSummary(CHAPTER10_REWARD);
  const chapter11Rewards = formatEffectSummary(CHAPTER11_REWARD);

  return (
    <div className="space-y-4">
      {/* Banner pahlawan */}
      <section className="relative overflow-hidden rounded-[4px] border-2 border-magenta/60">
        <div className="absolute inset-0 opacity-80" aria-hidden="true">
          <FantasyWorld kind="life" />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-night via-night/80 to-night/45" aria-hidden="true" />
        <div className="relative z-10 flex flex-col gap-4 p-4 sm:flex-row sm:items-end sm:p-5">
          <div className="relative w-[104px] shrink-0 drop-shadow-[0_14px_18px_rgba(0,0,0,0.65)]">
            <PixelPortrait appearance={c.appearance} attribute={c.attribute} gender={c.gender} label={`Potret ${c.name}`} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="section-label">Dasbor Karakter · Kehidupan</p>
            <h1 className="font-display text-4xl leading-none text-gold text-shadow-gold sm:text-5xl">{c.name}</h1>
            <p className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <span className="chip"><AttributeIcon id={c.attribute} size={14} /> {attr.name}</span>
              <RarityChip rarity={attr.rarity} />
              <span className="chip"><Icon name="star" size={12} className="text-gold" /> {c.rank}</span>
              <span className="chip"><Icon name="flag" size={12} className="text-gold" /> {squad?.name ?? 'Tanpa pasukan'}</span>
              <span className="chip"><Icon name="clock" size={12} className="text-gold" /> Usia {toRoman(c.age)}</span>
            </p>
            <div className="mt-3 grid max-w-md gap-1.5">
              <StatBar label={`Level ${c.level} · EXP`} value={c.exp} max={nextExp} tone="exp" icon="star" size="sm" />
              <div className="flex gap-1.5 text-[11px] text-steel">
                <span>HP {Math.round(c.stats.hp)}/{Math.round(c.stats.maxHp)}</span>
                <span>·</span>
                <span>Mana {Math.round(c.stats.mana)}/{Math.round(c.stats.maxMana)}</span>
                <span>·</span>
                <span>Yul {c.stats.yul}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Vitalitas (Tahap 3c): HP, luka, plafon, dan tombol Berobat */}
      <VitalityPanel />

      {/* Peristiwa bulanan (Fase 2): pilihan yang mengubah cerita hidup */}
      <MonthlyEventCard />

      {/* Peristiwa dunia bercabang (Tahap 7): pilihan mengubah dunia & Kronik alternatif */}
      <WorldEventCard />

      {/* Chapter 2 (Tahap 26), Chapter 3 (Tahap 27), Chapter 4 (Tahap 28), Chapter 5 (Tahap 29), Chapter 6 (Tahap 30), Chapter 7 (Tahap 31), Chapter 8 (Tahap 32), Chapter 9 (Tahap 33), Chapter 10 (Tahap 34), Chapter 11 (Tahap 35): mulai dari dasbor, hadiah sekali saja */}
      <BonusChapterCard
        homeId="chapter2-home-title"
        kicker="Chapter 2 · Misi Pertama"
        idleHeading="Desa di Ambang Serangan"
        doneHeading="Misi Pertama Selesai"
        idleText="Tugas pasukan perdana menantimu: desa perbatasan diserang penyihir Diamond Kingdom. Pilihan ceritamu memengaruhi statistik dan catatan takdir."
        doneText="Pasukanmu berhasil melindungi desa perbatasan dari penyihir Diamond Kingdom. Chapter 3 — Dungeon kini terbuka; selesaikan Chapter 3 untuk membuka Chapter 4."
        rewards={chapter2Rewards}
        clovers={CHAPTER2_CLOVERS}
        done={chapter2Done}
        ready={Boolean(squad)}
        note={
          squad
            ? `Hadiah misi diberikan sekali setelah laporan ${squad.name} kembali ke markas.`
            : 'Butuh pasukan Magic Knights untuk memulai Chapter 2.'
        }
        buttonLabel="Mulai Chapter 2"
        onStart={() => {
          play('confirm');
          dispatch({ type: 'START_CHAPTER2' });
        }}
      />

      <BonusChapterCard
        homeId="chapter3-home-title"
        kicker="Chapter 3 · Dungeon"
        idleHeading="Reruntuhan di Perbatasan"
        doneHeading="Eksplorasi Dungeon Selesai"
        idleText="Dungeon kuno terbuka di perbukitan Clover–Diamond. Harta dan persaingan antar-kerajaan menanti, dengan penyihir Diamond Kingdom yang tak mau kalah."
        doneText="Dungeon berhasil dijelajahi dan Mars terpaksa mundur. Chapter 4 — Serangan Ibu Kota kini terbuka; selesaikan Chapter 4 untuk membuka Chapter 5 — Kuil Bawah Laut."
        rewards={chapter3Rewards}
        clovers={CHAPTER3_CLOVERS}
        done={chapter3Done}
        ready={Boolean(squad) && chapter2Done}
        note={
          !squad
            ? 'Butuh pasukan Magic Knights untuk memulai Chapter 3.'
            : chapter2Done
              ? `Hadiah eksplorasi diberikan sekali setelah regu ${squad.name} kembali ke markas.`
              : 'Selesaikan Chapter 2 — Misi Pertama terlebih dahulu untuk membuka Chapter 3.'
        }
        buttonLabel="Mulai Chapter 3"
        onStart={() => {
          play('confirm');
          dispatch({ type: 'START_CHAPTER3' });
        }}
      />

      <BonusChapterCard
        homeId="chapter4-home-title"
        kicker="Chapter 4 · Serangan Ibu Kota"
        idleHeading="Upacara di Bawah Ancaman"
        doneHeading="Serangan Ibu Kota Digagalkan"
        idleText="Ibu kota mengundang pasukanmu ke upacara penghargaan. Namun Eye of the Midnight Sun mengintai, siap menyerang saat para kapten berkumpul."
        doneText="Ibu kota selamat dan penyihir bertopeng mundur. Chapter 5 — Kuil Bawah Laut kini terbuka; selesaikan Chapter 5 untuk membuka Chapter 6 — Hutan Penyihir."
        rewards={chapter4Rewards}
        clovers={CHAPTER4_CLOVERS}
        done={chapter4Done}
        ready={Boolean(squad) && chapter3Done}
        note={
          !squad
            ? 'Butuh pasukan Magic Knights untuk memulai Chapter 4.'
            : chapter3Done
              ? `Hadiah upacara diberikan sekali setelah laporan ${squad.name} kembali ke markas.`
              : 'Selesaikan Chapter 3 — Dungeon terlebih dahulu untuk membuka Chapter 4.'
        }
        buttonLabel="Mulai Chapter 4"
        onStart={() => {
          play('confirm');
          dispatch({ type: 'START_CHAPTER4' });
        }}
      />

      <BonusChapterCard
        homeId="chapter5-home-title"
        kicker="Chapter 5 · Kuil Bawah Laut"
        idleHeading="Batu Sihir di Dasar Laut"
        doneHeading="Kuil Bawah Laut Tersegel"
        idleText="Kuil kuno terbuka di dasar laut dan batu sihirnya memancarkan cahaya hingga ke permukaan. Eye of the Midnight Sun sudah menunggu di dalam, dengan Vetto di depan altar."
        doneText="Batu sihir berhasil diamankan dan Vetto terpaksa mundur, meski kutukan roh iblis masih membayangi rekan pasukan. Chapter 6 — Hutan Penyihir kini terbuka; selesaikan Chapter 6 untuk membuka Chapter 7."
        rewards={chapter5Rewards}
        clovers={CHAPTER5_CLOVERS}
        done={chapter5Done}
        ready={Boolean(squad) && chapter4Done}
        note={
          !squad
            ? 'Butuh pasukan Magic Knights untuk memulai Chapter 5.'
            : chapter4Done
              ? `Hadiah ekspedisi diberikan sekali setelah laporan ${squad.name} kembali ke markas.`
              : 'Selesaikan Chapter 4 — Serangan Ibu Kota terlebih dahulu untuk membuka Chapter 5.'
        }
        buttonLabel="Mulai Chapter 5"
        onStart={() => {
          play('confirm');
          dispatch({ type: 'START_CHAPTER5' });
        }}
      />

      <BonusChapterCard
        homeId="chapter6-home-title"
        kicker="Chapter 6 · Hutan Penyihir"
        idleHeading="Penawar di Balik Kabut"
        doneHeading="Hutan Penyihir Ditembus"
        idleText="Desa para penyihir di balik kabut Hutan Penyihir mungkin menyimpan penawar kutukan Vetto. Namun pasukan Diamond Kingdom sudah bergerak menuju hutan, dan Fana beserta roh api Salamander menunggu di sana."
        doneText="Invasi Diamond Kingdom berhasil ditahan dan Fana mundur dari hutan. Penawar kutukan kini di tanganmu. Chapter 7 — Royal Knights kini terbuka; selesaikan Chapter 7 untuk membuka Chapter 8."
        rewards={chapter6Rewards}
        clovers={CHAPTER6_CLOVERS}
        done={chapter6Done}
        ready={Boolean(squad) && chapter5Done}
        note={
          !squad
            ? 'Butuh pasukan Magic Knights untuk memulai Chapter 6.'
            : chapter5Done
              ? `Hadiah ekspedisi diberikan sekali setelah laporan ${squad.name} kembali ke markas.`
              : 'Selesaikan Chapter 5 — Kuil Bawah Laut terlebih dahulu untuk membuka Chapter 6.'
        }
        buttonLabel="Mulai Chapter 6"
        onStart={() => {
          play('confirm');
          dispatch({ type: 'START_CHAPTER6' });
        }}
      />

      <BonusChapterCard
        homeId="chapter7-home-title"
        kicker="Chapter 7 · Royal Knights"
        idleHeading="Seleksi Pasukan Elit"
        doneHeading="Royal Knights Terbentuk"
        idleText="Ibu kota membuka turnamen seleksi pasukan Royal Knights. Yang lolos akan langsung menyerbu markas Eye of the Midnight Sun — tempat Patry dan rahasia grimoire-nya menunggu."
        doneText="Markas Eye of the Midnight Sun berhasil diserbu dan Patry mundur membawa rahasia grimoire-nya. Chapter 8 — Reinkarnasi Elf kini terbuka; selesaikan Chapter 8 untuk membuka Chapter 9."
        rewards={chapter7Rewards}
        clovers={CHAPTER7_CLOVERS}
        done={chapter7Done}
        ready={Boolean(squad) && chapter6Done}
        note={
          !squad
            ? 'Butuh pasukan Magic Knights untuk memulai Chapter 7.'
            : chapter6Done
              ? `Hadiah seleksi diberikan sekali setelah ${squad.name} kembali dari markas Eye of the Midnight Sun.`
              : 'Selesaikan Chapter 6 — Hutan Penyihir terlebih dahulu untuk membuka Chapter 7.'
        }
        buttonLabel="Mulai Chapter 7"
        onStart={() => {
          play('confirm');
          dispatch({ type: 'START_CHAPTER7' });
        }}
      />

      <BonusChapterCard
        homeId="chapter8-home-title"
        kicker="Chapter 8 · Reinkarnasi Elf"
        idleHeading="Bayangan di Balik Segel"
        doneHeading="Reinkarnasi Elf Berakhir"
        idleText="Gelombang mana gelap membangunkan para Elf yang tertidur di tubuh penyihir Clover. Telusuri jejaknya sampai ke hutan terlarang, bebaskan rekan-rekanmu, dan hadapi dalang di balik altar — iblis Zagred."
        doneText="Para penyihir Clover kembali ke tubuh masing-masing dan grimoire iblis Zagred hancur di altar hutan terlarang. Chapter 9 — Heart Kingdom kini terbuka; selesaikan Chapter 9 untuk membuka Chapter 10."
        rewards={chapter8Rewards}
        clovers={CHAPTER8_CLOVERS}
        done={chapter8Done}
        ready={Boolean(squad) && chapter7Done}
        note={
          !squad
            ? 'Butuh pasukan Magic Knights untuk memulai Chapter 8.'
            : chapter7Done
              ? `Hadiah pembebasan diberikan sekali setelah ${squad.name} kembali dari hutan para Elf.`
              : 'Selesaikan Chapter 7 — Royal Knights terlebih dahulu untuk membuka Chapter 8.'
        }
        buttonLabel="Mulai Chapter 8"
        onStart={() => {
          play('confirm');
          dispatch({ type: 'START_CHAPTER8' });
        }}
      />

      <BonusChapterCard
        homeId="chapter9-home-title"
        kicker="Chapter 9 · Heart Kingdom"
        idleHeading="Pengadilan dan Latihan"
        doneHeading="Heart Kingdom Terlindungi"
        idleText="Magic Parliament mengadili grimoire gelapmu, sementara Heart Kingdom menawarkan perlindungan dan latihan bersama para roh penjaga. Namun Dark Triad dari Spade Kingdom sudah bergerak menuju perbatasan."
        doneText="Serangan Dark Triad berhasil ditahan dan Heart Kingdom tetap berdiri. Chapter 10 — Spade Kingdom kini terbuka; selesaikan Chapter 10 untuk membuka Chapter 11."
        rewards={chapter9Rewards}
        clovers={CHAPTER9_CLOVERS}
        done={chapter9Done}
        ready={Boolean(squad) && chapter8Done}
        note={
          !squad
            ? 'Butuh pasukan Magic Knights untuk memulai Chapter 9.'
            : chapter8Done
              ? `Hadiah perlindungan diberikan sekali setelah ${squad.name} kembali dari Heart Kingdom.`
              : 'Selesaikan Chapter 8 — Reinkarnasi Elf terlebih dahulu untuk membuka Chapter 9.'
        }
        buttonLabel="Mulai Chapter 9"
        onStart={() => {
          play('confirm');
          dispatch({ type: 'START_CHAPTER9' });
        }}
      />

      <BonusChapterCard
        homeId="chapter10-home-title"
        kicker="Chapter 10 · Spade Kingdom"
        idleHeading="Operasi Penyelamatan"
        doneHeading="Operasi Spade Berhasil"
        idleText="Dark Triad menyekap para kapten Magic Knights di benteng Spade Kingdom. Susupi gerbang bersalju, tahan Dante, Vanica, dan Zenon, lalu bebaskan para kapten sebelum segel iblis menutup benteng."
        doneText="Para kapten berhasil dibebaskan dari segel kristal dan Dark Triad mundur dari ruang inti istana. Chapter 11 — Takdir Terakhir kini terbuka."
        rewards={chapter10Rewards}
        clovers={CHAPTER10_CLOVERS}
        done={chapter10Done}
        ready={Boolean(squad) && chapter9Done}
        note={
          !squad
            ? 'Butuh pasukan Magic Knights untuk memulai Chapter 10.'
            : chapter9Done
              ? `Hadiah penyelamatan diberikan sekali setelah ${squad.name} kembali dari Spade Kingdom.`
              : 'Selesaikan Chapter 9 — Heart Kingdom terlebih dahulu untuk membuka Chapter 10.'
        }
        buttonLabel="Mulai Chapter 10"
        onStart={() => {
          play('confirm');
          dispatch({ type: 'START_CHAPTER10' });
        }}
      />

      <BonusChapterCard
        homeId="chapter11-home-title"
        kicker="Chapter 11 · Takdir Terakhir"
        idleHeading="Lucius Zogratis"
        doneHeading="Takdir Terakhir Dituntaskan"
        idleText="Catatan Spade Kingdom menunjuk pada penulis takdir di balik segalanya: Lucius Zogratis. Kumpulkan para kapten, susupi gerbang istana Kerajaan Clover, lalu hentikan rencananya menulis ulang takdir seluruh kerajaan."
        doneText="Lucius Zogratis dikalahkan di menara takdir dan fajar kembali menyingsing di Kerajaan Clover. Semua chapter cerita telah selesai."
        rewards={chapter11Rewards}
        clovers={CHAPTER11_CLOVERS}
        done={chapter11Done}
        ready={Boolean(squad) && chapter10Done}
        note={
          !squad
            ? 'Butuh pasukan Magic Knights untuk memulai Chapter 11.'
            : chapter10Done
              ? `Hadiah terakhir diberikan sekali setelah ${squad.name} menuntaskan Takdir Terakhir.`
              : 'Selesaikan Chapter 10 — Spade Kingdom terlebih dahulu untuk membuka Chapter 11.'
        }
        buttonLabel="Mulai Chapter 11"
        onStart={() => {
          play('confirm');
          dispatch({ type: 'START_CHAPTER11' });
        }}
      />

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px] xl:items-start">
        <div className="min-w-0 space-y-4">
          {/* Tindakan tahun ini (Tahap 22): tab kategori + aktivitas langsung ala BitGrimoire */}
          <QuickActions onOpenActions={onOpenActions} />

          {/* Alokasi poin atribut */}
          <section className="panel p-4" aria-labelledby="alloc-title">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="section-label">Perkembangan</p>
                <h2 id="alloc-title" className="font-display text-2xl leading-tight text-gold">Poin Atribut</h2>
              </div>
              <span className={`chip ${c.attrPoints > 0 ? '!border-gold/70 !bg-gold/15 !text-gold' : ''}`}>
                <Icon name="plus" size={12} /> {c.attrPoints} poin tersedia
              </span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-steel">
              Setiap kenaikan level memberi 3 poin atribut dan 1 poin skill (batas level 60). Alokasikan poin untuk
              memperkuat karakter.
            </p>
            {c.attrPoints > 0 ? (
              <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {ALLOCATABLE_STATS.map((stat: StatKey) => (
                  <button
                    key={stat}
                    type="button"
                    className="choice-card group !p-3 text-center"
                    onClick={() => {
                      play('levelup');
                      dispatch({ type: 'ALLOCATE_STAT', stat });
                    }}
                  >
                    <span className="mx-auto mb-1.5 grid h-9 w-9 place-items-center rounded-lg border border-gold/40 bg-gold/10 text-gold">
                      <Icon name={ALLOC_ICON[stat] ?? 'star'} size={16} />
                    </span>
                    <span className="block text-xs font-bold text-silver">{STAT_LABELS[stat]}</span>
                    <span className="mt-0.5 block text-[11px] tabular-nums text-steel">Sekarang {c.stats[stat]}</span>
                    <span className="mt-1 inline-block rounded-md border border-[#7ff0bd]/30 bg-[#7ff0bd]/10 px-2 py-0.5 text-[10px] font-semibold text-[#c5f0dc]">
                      {ALLOC_PERKS[stat]}
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <p className="mt-3 rounded-xl border border-amethyst/40 bg-night/50 px-3 py-2 text-xs text-steel">
                Tidak ada poin atribut tersisa. Naikkan level lewat latihan atau pertarungan untuk mendapatkan poin baru.
              </p>
            )}
          </section>

          {/* Grimoire & jurus */}
          <section className="panel p-4" aria-labelledby="skills-title">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="section-label">Grimoire &amp; Skills</p>
                <h2 id="skills-title" className="font-display text-2xl leading-tight text-gold">{state.grimoire.name}</h2>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="chip"><Icon name="clover" size={12} className="text-gold" /> {state.grimoire.leafCount} daun</span>
                {state.grimoire.whatIf && <span className="chip !border-magenta/60 !bg-magenta/15 !text-rose">What If 1%</span>}
                <span className="chip"><AttributeIcon id={c.attribute} size={14} /> {attr.name}</span>
                <RarityChip rarity={attr.rarity} />
                <span className="chip">Kekuatan ×{attr.powerMultiplier.toFixed(2)}</span>
                <button type="button" className="btn-soft !px-2.5 !py-1 !text-[11px]" onClick={() => setCodexTab('grimoire')}>
                  <Icon name="bookOpen" size={13} /> Ensiklopedia
                </button>
              </div>
            </div>
            <p className="mb-3 mt-1 text-xs leading-relaxed text-steel">{attr.style} Mastery jurus naik +4 setiap kali jurus dipakai di pertarungan (maks. 100).</p>
            <SkillList attribute={c.attribute} level={c.level} mastery={c.skillMastery} />
            <p className="mt-3 text-[11px] leading-relaxed text-steel">
              Jurus terbuka saat level naik: {attr.skills.map((s) => `${s.name} (Lv ${s.unlockLevel})`).join(', ')}.
            </p>
          </section>

          {/* Rapor ujian */}
          {exam && (
            <section className="panel p-4" aria-labelledby="dash-exam-title">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="section-label">Rapor Ujian Masuk</p>
                  <h2 id="dash-exam-title" className="font-display text-2xl leading-tight text-gold">Nilai Akhir Ujian</h2>
                </div>
                <div className="flex items-baseline gap-1">
                  <span className="font-display text-4xl leading-none text-gold">{exam.total ?? 0}</span>
                  <span className="text-sm text-steel">/ 100</span>
                </div>
              </div>
              <dl className="mt-3 grid gap-1.5 sm:grid-cols-2">
                {exam.results.map((r) => (
                  <div key={r.testId} className="stat-tile flex items-center justify-between gap-2">
                    <dt className="min-w-0 truncate text-xs text-steel">{r.name}</dt>
                    <dd className="shrink-0 text-sm font-semibold tabular-nums text-silver">{r.score}/{r.maxScore}</dd>
                  </div>
                ))}
                {exam.duel && (
                  <div className="stat-tile flex items-center justify-between gap-2 !border-gold/40 sm:col-span-2">
                    <dt className="text-xs text-steel">
                      Duel melawan Kael — {exam.duel.won ? 'menang' : exam.duel.fled ? 'mundur' : 'kalah'} dalam {exam.duel.rounds} ronde
                    </dt>
                    <dd className="shrink-0 text-sm font-semibold tabular-nums text-gold">{exam.duel.score}/{exam.duel.maxScore}</dd>
                  </div>
                )}
              </dl>
            </section>
          )}

          {/* Roadmap chapter */}
          <section className="panel p-4" aria-labelledby="roadmap-title">
            <p className="section-label">Peta Cerita</p>
            <h2 id="roadmap-title" className="font-display text-2xl leading-tight text-gold">Peta Cerita</h2>
            <p className="mt-1 text-xs leading-relaxed text-steel">
              Chapter 1–11 sudah dapat dimainkan. Semua arc utama cerita telah tersedia.
            </p>
            <ol className="mt-3 sm:grid sm:grid-cols-2 sm:gap-2">
              <li className="rounded-xl border border-gold/50 bg-gold/10 px-3 py-2.5 sm:col-span-2">
                <div className="flex items-start gap-2.5">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-gold/50 bg-gold/15 font-display text-base text-gold">1</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sm font-bold text-gold">Awal Takdir</span>
                      <span className="chip !border-[#7ff0bd]/50 !bg-[#7ff0bd]/10 !px-2 !py-0 !text-[10px] !text-[#c5f0dc]"><Icon name="check" size={10} /> Selesai</span>
                    </div>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-steel">Upacara grimoire dan ujian masuk Magic Knights — selesai.</p>
                  </div>
                </div>
              </li>
              <li
                className={`mt-2 rounded-xl border px-3 py-2.5 sm:mt-0 sm:col-span-2 ${
                  chapter2Done ? 'border-gold/50 bg-gold/10' : 'border-gold/40 bg-night/50'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-gold/50 bg-gold/15 font-display text-base text-gold">2</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sm font-bold text-gold">Misi Pertama</span>
                      {chapter2Done ? (
                        <span className="chip !border-[#7ff0bd]/50 !bg-[#7ff0bd]/10 !px-2 !py-0 !text-[10px] !text-[#c5f0dc]"><Icon name="check" size={10} /> Selesai</span>
                      ) : (
                        <span className="chip !border-gold/50 !bg-gold/10 !px-2 !py-0 !text-[10px] !text-gold"><Icon name="clover" size={10} /> Tersedia</span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-steel">
                      Tugas pasukan perdana; desa diserang penyihir Diamond Kingdom — {chapter2Done ? 'selesai.' : 'mulai lewat kartu Misi Pertama di atas.'}
                    </p>
                  </div>
                </div>
              </li>
              <li
                className={`mt-2 rounded-xl border px-3 py-2.5 sm:mt-0 sm:col-span-2 ${
                  chapter3Done ? 'border-gold/50 bg-gold/10' : 'border-gold/40 bg-night/50'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-gold/50 bg-gold/15 font-display text-base text-gold">3</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sm font-bold text-gold">Dungeon</span>
                      {chapter3Done ? (
                        <span className="chip !border-[#7ff0bd]/50 !bg-[#7ff0bd]/10 !px-2 !py-0 !text-[10px] !text-[#c5f0dc]"><Icon name="check" size={10} /> Selesai</span>
                      ) : chapter2Done ? (
                        <span className="chip !border-gold/50 !bg-gold/10 !px-2 !py-0 !text-[10px] !text-gold"><Icon name="clover" size={10} /> Tersedia</span>
                      ) : (
                        <span className="chip !px-2 !py-0 !text-[10px]"><Icon name="lock" size={10} /> Terkunci</span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-steel">
                      Eksplorasi harta dan persaingan antar-kerajaan; Mars —{' '}
                      {chapter3Done ? 'selesai.' : chapter2Done ? 'mulai lewat kartu Dungeon di atas.' : 'selesaikan Chapter 2 dulu.'}
                    </p>
                  </div>
                </div>
              </li>
              <li
                className={`mt-2 rounded-xl border px-3 py-2.5 sm:mt-0 sm:col-span-2 ${
                  chapter4Done ? 'border-gold/50 bg-gold/10' : 'border-gold/40 bg-night/50'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-gold/50 bg-gold/15 font-display text-base text-gold">4</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sm font-bold text-gold">Serangan Ibu Kota</span>
                      {chapter4Done ? (
                        <span className="chip !border-[#7ff0bd]/50 !bg-[#7ff0bd]/10 !px-2 !py-0 !text-[10px] !text-[#c5f0dc]"><Icon name="check" size={10} /> Selesai</span>
                      ) : chapter3Done ? (
                        <span className="chip !border-gold/50 !bg-gold/10 !px-2 !py-0 !text-[10px] !text-gold"><Icon name="clover" size={10} /> Tersedia</span>
                      ) : (
                        <span className="chip !px-2 !py-0 !text-[10px]"><Icon name="lock" size={10} /> Terkunci</span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-steel">
                      Upacara penghargaan diserang Eye of the Midnight Sun —{' '}
                      {chapter4Done ? 'selesai.' : chapter3Done ? 'mulai lewat kartu Serangan Ibu Kota di atas.' : 'selesaikan Chapter 3 dulu.'}
                    </p>
                  </div>
                </div>
              </li>
              <li
                className={`mt-2 rounded-xl border px-3 py-2.5 sm:mt-0 sm:col-span-2 ${
                  chapter5Done ? 'border-gold/50 bg-gold/10' : 'border-gold/40 bg-night/50'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-gold/50 bg-gold/15 font-display text-base text-gold">5</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sm font-bold text-gold">Kuil Bawah Laut</span>
                      {chapter5Done ? (
                        <span className="chip !border-[#7ff0bd]/50 !bg-[#7ff0bd]/10 !px-2 !py-0 !text-[10px] !text-[#c5f0dc]"><Icon name="check" size={10} /> Selesai</span>
                      ) : chapter4Done ? (
                        <span className="chip !border-gold/50 !bg-gold/10 !px-2 !py-0 !text-[10px] !text-gold"><Icon name="clover" size={10} /> Tersedia</span>
                      ) : (
                        <span className="chip !px-2 !py-0 !text-[10px]"><Icon name="lock" size={10} /> Terkunci</span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-steel">
                      Perebutan batu sihir di dasar laut; kutukan roh iblis dan Vetto —{' '}
                      {chapter5Done ? 'selesai.' : chapter4Done ? 'mulai lewat kartu Kuil Bawah Laut di atas.' : 'selesaikan Chapter 4 dulu.'}
                    </p>
                  </div>
                </div>
              </li>
              <li
                className={`mt-2 rounded-xl border px-3 py-2.5 sm:mt-0 sm:col-span-2 ${
                  chapter6Done ? 'border-gold/50 bg-gold/10' : 'border-gold/40 bg-night/50'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-gold/50 bg-gold/15 font-display text-base text-gold">6</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sm font-bold text-gold">Hutan Penyihir</span>
                      {chapter6Done ? (
                        <span className="chip !border-[#7ff0bd]/50 !bg-[#7ff0bd]/10 !px-2 !py-0 !text-[10px] !text-[#c5f0dc]"><Icon name="check" size={10} /> Selesai</span>
                      ) : chapter5Done ? (
                        <span className="chip !border-gold/50 !bg-gold/10 !px-2 !py-0 !text-[10px] !text-gold"><Icon name="clover" size={10} /> Tersedia</span>
                      ) : (
                        <span className="chip !px-2 !py-0 !text-[10px]"><Icon name="lock" size={10} /> Terkunci</span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-steel">
                      Mencari penawar kutukan di desa penyihir; invasi Diamond Kingdom dan Fana —{' '}
                      {chapter6Done ? 'selesai.' : chapter5Done ? 'mulai lewat kartu Hutan Penyihir di atas.' : 'selesaikan Chapter 5 dulu.'}
                    </p>
                  </div>
                </div>
              </li>
              <li
                className={`mt-2 rounded-xl border px-3 py-2.5 sm:mt-0 sm:col-span-2 ${
                  chapter7Done ? 'border-gold/50 bg-gold/10' : 'border-gold/40 bg-night/50'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-gold/50 bg-gold/15 font-display text-base text-gold">7</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sm font-bold text-gold">Royal Knights</span>
                      {chapter7Done ? (
                        <span className="chip !border-[#7ff0bd]/50 !bg-[#7ff0bd]/10 !px-2 !py-0 !text-[10px] !text-[#c5f0dc]"><Icon name="check" size={10} /> Selesai</span>
                      ) : chapter6Done ? (
                        <span className="chip !border-gold/50 !bg-gold/10 !px-2 !py-0 !text-[10px] !text-gold"><Icon name="clover" size={10} /> Tersedia</span>
                      ) : (
                        <span className="chip !px-2 !py-0 !text-[10px]"><Icon name="lock" size={10} /> Terkunci</span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-steel">
                      Turnamen seleksi dan penyerbuan markas Eye of the Midnight Sun; Patry —{' '}
                      {chapter7Done ? 'selesai.' : chapter6Done ? 'mulai lewat kartu Royal Knights di atas.' : 'selesaikan Chapter 6 dulu.'}
                    </p>
                  </div>
                </div>
              </li>
              <li
                className={`mt-2 rounded-xl border px-3 py-2.5 sm:mt-0 sm:col-span-2 ${
                  chapter8Done ? 'border-gold/50 bg-gold/10' : 'border-gold/40 bg-night/50'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-gold/50 bg-gold/15 font-display text-base text-gold">8</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sm font-bold text-gold">Reinkarnasi Elf</span>
                      {chapter8Done ? (
                        <span className="chip !border-[#7ff0bd]/50 !bg-[#7ff0bd]/10 !px-2 !py-0 !text-[10px] !text-[#c5f0dc]"><Icon name="check" size={10} /> Selesai</span>
                      ) : chapter7Done ? (
                        <span className="chip !border-gold/50 !bg-gold/10 !px-2 !py-0 !text-[10px] !text-gold"><Icon name="clover" size={10} /> Tersedia</span>
                      ) : (
                        <span className="chip !px-2 !py-0 !text-[10px]"><Icon name="lock" size={10} /> Terkunci</span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-steel">
                      Para Elf mengambil alih tubuh penyihir; dalang iblis Zagred —{' '}
                      {chapter8Done ? 'selesai.' : chapter7Done ? 'mulai lewat kartu Reinkarnasi Elf di atas.' : 'selesaikan Chapter 7 dulu.'}
                    </p>
                  </div>
                </div>
              </li>
              <li
                className={`mt-2 rounded-xl border px-3 py-2.5 sm:mt-0 sm:col-span-2 ${
                  chapter9Done ? 'border-gold/50 bg-gold/10' : 'border-gold/40 bg-night/50'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-gold/50 bg-gold/15 font-display text-base text-gold">9</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sm font-bold text-gold">Heart Kingdom</span>
                      {chapter9Done ? (
                        <span className="chip !border-[#7ff0bd]/50 !bg-[#7ff0bd]/10 !px-2 !py-0 !text-[10px] !text-[#c5f0dc]"><Icon name="check" size={10} /> Selesai</span>
                      ) : chapter8Done ? (
                        <span className="chip !border-gold/50 !bg-gold/10 !px-2 !py-0 !text-[10px] !text-gold"><Icon name="clover" size={10} /> Tersedia</span>
                      ) : (
                        <span className="chip !px-2 !py-0 !text-[10px]"><Icon name="lock" size={10} /> Terkunci</span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-steel">
                      Pengadilan, latihan bersama roh penjaga, dan serangan Dark Triad —{' '}
                      {chapter9Done ? 'selesai.' : chapter8Done ? 'mulai lewat kartu Heart Kingdom di atas.' : 'selesaikan Chapter 8 dulu.'}
                    </p>
                  </div>
                </div>
              </li>
              <li
                className={`mt-2 rounded-xl border px-3 py-2.5 sm:mt-0 sm:col-span-2 ${
                  chapter10Done ? 'border-gold/50 bg-gold/10' : 'border-gold/40 bg-night/50'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-gold/50 bg-gold/15 font-display text-base text-gold">10</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sm font-bold text-gold">Spade Kingdom</span>
                      {chapter10Done ? (
                        <span className="chip !border-[#7ff0bd]/50 !bg-[#7ff0bd]/10 !px-2 !py-0 !text-[10px] !text-[#c5f0dc]"><Icon name="check" size={10} /> Selesai</span>
                      ) : chapter9Done ? (
                        <span className="chip !border-gold/50 !bg-gold/10 !px-2 !py-0 !text-[10px] !text-gold"><Icon name="clover" size={10} /> Tersedia</span>
                      ) : (
                        <span className="chip !px-2 !py-0 !text-[10px]"><Icon name="lock" size={10} /> Terkunci</span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-steel">
                      Operasi penyelamatan kapten di benteng Spade; Dante, Vanica, Zenon —{' '}
                      {chapter10Done ? 'selesai.' : chapter9Done ? 'mulai lewat kartu Spade Kingdom di atas.' : 'selesaikan Chapter 9 dulu.'}
                    </p>
                  </div>
                </div>
              </li>
              <li
                className={`mt-2 rounded-xl border px-3 py-2.5 sm:mt-0 sm:col-span-2 ${
                  chapter11Done ? 'border-gold/50 bg-gold/10' : 'border-gold/40 bg-night/50'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-gold/50 bg-gold/15 font-display text-base text-gold">11</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sm font-bold text-gold">Takdir Terakhir</span>
                      {chapter11Done ? (
                        <span className="chip !border-[#7ff0bd]/50 !bg-[#7ff0bd]/10 !px-2 !py-0 !text-[10px] !text-[#c5f0dc]"><Icon name="check" size={10} /> Selesai</span>
                      ) : chapter10Done ? (
                        <span className="chip !border-gold/50 !bg-gold/10 !px-2 !py-0 !text-[10px] !text-gold"><Icon name="clover" size={10} /> Tersedia</span>
                      ) : (
                        <span className="chip !px-2 !py-0 !text-[10px]"><Icon name="lock" size={10} /> Terkunci</span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-steel">
                      Ancaman terakhir; Lucius Zogratis —{' '}
                      {chapter11Done ? 'selesai.' : chapter10Done ? 'mulai lewat kartu Takdir Terakhir di atas.' : 'selesaikan Chapter 10 dulu.'}
                    </p>
                  </div>
                </div>
              </li>
            </ol>
          </section>
        </div>

        {/* Kolom samping dasbor */}
        <aside className="space-y-4">
          <ComingUpCard onOpen={onOpenComingUp} />
          <section className="panel p-4">
            <p className="section-label mb-2">Statistik Lengkap</p>
            <StatsPanel stats={c.stats} compact />
          </section>
          <section className="panel p-4 text-sm">
            <p className="section-label mb-2">Identitas</p>
            <dl className="space-y-1.5">
              {[
                ['Asal keluarga', origin?.name ?? c.origin],
                ['Sifat', nature?.name ?? c.nature],
                ['Atribut sihir', attr.name],
                ['Grimoire', `${state.grimoire.name} (${state.grimoire.leafCount} daun)`],
                ['Ras', raceName(state) ?? 'Belum diundi'],
                ['Garis keturunan', lineageHidden ? '???' : (lineage?.name ?? 'Tidak diketahui')],
                ['Pasukan', squad?.name ?? 'Belum ada'],
                ['Pangkat', c.rank],
              ].map(([k, v]) => (
                <div key={k} className="flex items-start justify-between gap-3 border-b border-amethyst/25 pb-1.5 last:border-0 last:pb-0">
                  <dt className="shrink-0 text-xs text-steel">{k}</dt>
                  <dd className="flex flex-wrap items-center justify-end gap-1 text-right text-xs font-semibold text-silver">
                    <span>{v}</span>
                    {k === 'Garis keturunan' && lineage && !lineageHidden && (
                      <RarityChip rarity={lineage.rarity} />
                    )}
                  </dd>
                </div>
              ))}
            </dl>
            {lineageHidden && (
              <p className="mt-2 text-[11px] leading-relaxed text-steel">
                Garis keturunanmu tersembunyi dan akan terungkap pada arc cerita lanjut.
              </p>
            )}
          </section>
          <section className="panel p-4">
            <p className="section-label mb-2">Jurnal Terbaru</p>
            <ul className="space-y-2">
              {recentJournal.map((entry) => (
                <li key={entry.id} className="panel-soft px-3 py-2">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-gold">{entry.yang} · Usia {toRoman(entry.usia)}</p>
                  <p className="mt-0.5 text-xs font-semibold text-silver">{entry.judul}</p>
                  <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-steel">{entry.teks}</p>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-[11px] text-steel">Buka seluruh catatan lewat tombol Jurnal di bilah atas atau panel kanan.</p>
          </section>
          <LegacyCard />
          <p className="rounded-xl border border-amethyst/40 bg-night/50 px-3 py-2 text-[11px] leading-relaxed text-steel">
            <Icon name="info" size={12} className="me-1 inline text-gold" />
            Semua fitur yang direncanakan sudah aktif.
            Chapter 2 — Misi Pertama, Chapter 3 — Dungeon, Chapter 4 — Serangan Ibu Kota, Chapter 5 — Kuil Bawah Laut, Chapter 6 — Hutan Penyihir, Chapter 7 — Royal Knights, Chapter 8 — Reinkarnasi Elf, Chapter 9 — Heart Kingdom, Chapter 10 — Spade Kingdom, Chapter 11 — Takdir Terakhir, romansa, pernikahan, anak &amp; pohon keluarga, karier, pasar lokal &amp; pasar lanjutan (dagang komoditas), properti, usaha, grimoire khusus lewat ritual, party &amp; roh iblis, Relationships (chemistry &amp; squad members), Kronik alternatif lanjutan, misi khusus
            pasukan, dan Mode Sandbox (dari beranda) sudah aktif.
          </p>
        </aside>
      </div>

      {codexTab && <CodexModal initialTab={codexTab} onClose={() => setCodexTab(null)} />}
    </div>
  );
}
