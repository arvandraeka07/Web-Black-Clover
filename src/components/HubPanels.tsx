import { useState } from 'react';
import { ATTRIBUTES, ATTRIBUTE_WEIGHT_TOTAL, getAttribute, getLineage, getNature, getOrigin, getSquad } from '../data';
import { expToNext } from '../game/progression';
import { toRoman } from '../game/roman';
import { useGame } from '../state/GameContext';
import type { GameState } from '../types/game';
import { ActionsPanel } from './ActionsPanel';
import { StatBar } from './Bars';
import { CodexModal, type CodexTab } from './CodexModal';
import { Icon } from './Icon';
import { AttributeIcon, CaptainPortrait, PixelImage } from './PixelIcon';
import { PixelSprite } from '../art/PixelSprite';
import { captainPotretKey, captainSlugFor, captainSprite, grimoireJenisKey } from '../art/assets';
import { grimoireJenisInfo } from '../game/grimoire';
import { specialGrimoireOf, specialGrimoiresFor, specialRitualChecks, specialRitualLockReason } from '../game/specialGrimoires';
import { Modal } from './Modal';
import { PixelAvatar } from './PixelAvatar';
import { RarityChip } from './RarityChip';
import { SkillList } from './SkillList';
import { StatsPanel } from './StatsPanel';
import { CodesPanel } from './CodesPanel';
import { FatePanel } from './FatePanel';
import { ChroniclePanel } from './ChroniclePanel';
import { RelationshipsPanel } from './RelationshipsPanel';
import { KingdomPanel } from './KingdomPanel';
import { LocalPanel } from './LocalPanel';
import { ShopPanel } from './ShopPanel';
import { EquipmentPanel } from './EquipmentPanel';
import { CareerPanel } from './CareerPanel';
import { MarketPanel } from './MarketPanel';
import { PropertyPanel } from './PropertyPanel';
import { PartyPanel } from './PartyPanel';
import { ComingUpPanel } from './ComingUpPanel';
import { FamilySection } from './RomanceSection';
import { RadarStats } from './RadarStats';
import type { PanelKey } from './Sidebar';
import { rankIndex } from '../game/ranks';
import { CHAPTER2_DONE_FLAG } from '../game/chapter2';
import { CHAPTER3_DONE_FLAG } from '../game/chapter3';
import { CHAPTER4_DONE_FLAG } from '../game/chapter4';
import { CHAPTER5_DONE_FLAG } from '../game/chapter5';
import { CHAPTER6_DONE_FLAG } from '../game/chapter6';
import { CHAPTER7_DONE_FLAG } from '../game/chapter7';
import { CHAPTER8_DONE_FLAG } from '../game/chapter8';
import { CHAPTER9_DONE_FLAG } from '../game/chapter9';
import { CHAPTER10_DONE_FLAG } from '../game/chapter10';
import { CHAPTER11_DONE_FLAG } from '../game/chapter11';

function goalList(state: GameState): { label: string; done: boolean; locked?: boolean }[] {
  const c = state.character;
  const a = state.actions;
  const rank = rankIndex(c.rank);
  return [
    { label: 'Membuat karakter dan memulai takdir', done: true },
    { label: 'Melewati masa kecil hingga usia 15', done: c.age >= 15 },
    { label: 'Menerima grimoire di Menara Grimoire', done: Boolean(state.flags.grimoireOpened) },
    { label: 'Menyelesaikan 4 ujian praktik', done: (state.exam?.results.length ?? 0) >= 4 },
    { label: 'Menyelesaikan duel melawan Kael', done: Boolean(state.exam?.duel) },
    { label: 'Bergabung dengan pasukan Magic Knights', done: Boolean(c.squad) },
    { label: 'Menyelesaikan misi pasukan pertama', done: a.missionsDone >= 1 },
    { label: 'Naik pangkat dari Junior Kelas 5', done: rank >= 1 },
    { label: 'Mencapai pangkat Knight Senior', done: rank >= 5 },
    { label: 'Meraih gelar Wizard King', done: rank >= 8 },
    { label: 'Menukar kode hadiah pertama', done: a.codesRedeemed.length >= 1 },
    { label: 'Menginjak usia 16 tahun', done: c.age >= 16 },
    { label: 'Menjaga kebahagiaan di atas 80', done: a.happiness >= 80 },
    { label: 'Mengumpulkan 500 Clover', done: a.clovers >= 500 },
    { label: 'Membeli properti pertama', done: a.properties.length >= 1 },
    { label: 'Chapter 2 — Misi Pertama', done: Boolean(state.flags[CHAPTER2_DONE_FLAG]) },
    { label: 'Chapter 3 — Dungeon', done: Boolean(state.flags[CHAPTER3_DONE_FLAG]) },
    { label: 'Chapter 4 — Serangan Ibu Kota', done: Boolean(state.flags[CHAPTER4_DONE_FLAG]) },
    { label: 'Chapter 5 — Kuil Bawah Laut', done: Boolean(state.flags[CHAPTER5_DONE_FLAG]) },
    { label: 'Chapter 6 — Hutan Penyihir', done: Boolean(state.flags[CHAPTER6_DONE_FLAG]) },
    { label: 'Chapter 7 — Royal Knights', done: Boolean(state.flags[CHAPTER7_DONE_FLAG]) },
    { label: 'Chapter 8 — Reinkarnasi Elf', done: Boolean(state.flags[CHAPTER8_DONE_FLAG]) },
    { label: 'Chapter 9 — Heart Kingdom', done: Boolean(state.flags[CHAPTER9_DONE_FLAG]) },
    { label: 'Chapter 10 — Spade Kingdom', done: Boolean(state.flags[CHAPTER10_DONE_FLAG]) },
    { label: 'Chapter 11 — Takdir Terakhir', done: Boolean(state.flags[CHAPTER11_DONE_FLAG]) },
  ];
}

export interface HubPanelModalProps {
  panel: Exclude<PanelKey, 'journal' | 'settings'>;
  onClose: () => void;
  /** Render sebagai panel di dalam halaman, bukan dialog mengambang. */
  inline?: boolean;
  /** Buka panel lain dari dalam panel ini (mis. Local → Peta Dunia). */
  onNavigate?: (panel: PanelKey) => void;
}

/** Panel informasi dari navigasi samping: Character, Status, Grimoire, Squad, Relationships, Lineage, Local, Goals, Actions. */
export function HubPanelModal({ panel, onClose, inline = false, onNavigate }: HubPanelModalProps) {
  const { state, dispatch } = useGame();
  const [codexTab, setCodexTab] = useState<CodexTab | null>(null);
  if (!state) return null;
  const c = state.character;
  const attr = getAttribute(c.attribute);
  const origin = getOrigin(c.origin);
  const nature = getNature(c.nature);
  const squad = c.squad ? getSquad(c.squad) : undefined;
  const lineage = getLineage(c.lineage.id);
  const lineageHidden = c.lineage.hidden && !c.lineage.revealed;

  if (panel === 'actions') {
    return (
      <Modal
        inline={inline}
        title="Actions"
        subtitle="Rencanakan tindakanmu, lalu maju saat kamu mau"
        icon="bolt"
        onClose={onClose}
        size="xl"
      >
        <ActionsPanel />
      </Modal>
    );
  }

  if (panel === 'character') {
    return (
      <Modal inline={inline} title="Character" subtitle="Identitas dan statistik karakter" icon="user" onClose={onClose} size="lg">
        <div className="flex flex-col gap-4 sm:flex-row">
          <div className="flex shrink-0 flex-col items-center gap-2">
            <PixelAvatar appearance={c.appearance} gender={c.gender} size={128} accent={attr.color} attribute={c.attribute} />
            <span className="chip"><Icon name="star" size={12} className="text-gold" /> Lv {c.level}</span>
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="font-display text-3xl leading-none text-gold">{c.name}</h3>
            <p className="mt-1 text-sm text-steel">Usia {toRoman(c.age)} · {c.rank}</p>
            <dl className="mt-3 grid gap-1.5 sm:grid-cols-2">
              {[
                ['Atribut', attr.name],
                ['Asal', origin?.name ?? c.origin],
                ['Sifat', nature?.name ?? c.nature],
                ['Grimoire', state.grimoire.name],
                ['Pasukan', squad?.name ?? 'Belum ada'],
                ['Garis keturunan', lineageHidden ? '???' : (lineage?.name ?? 'Tidak diketahui')],
              ].map(([k, v]) => (
                <div key={k} className="stat-tile !py-1.5">
                  <dt className="text-[10px] uppercase tracking-wider text-steel">{k}</dt>
                  <dd className="text-sm font-semibold text-silver">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-3 grid gap-1.5">
              <StatBar label="HP" value={c.stats.hp} max={c.stats.maxHp} tone="hp" icon="heart" size="sm" />
              <StatBar label="Mana" value={c.stats.mana} max={c.stats.maxMana} tone="mana" icon="sparkles" size="sm" />
              <StatBar label={`EXP menuju Level ${c.level + 1}`} value={c.exp} max={expToNext(c.level)} tone="exp" icon="star" size="sm" />
            </div>
          </div>
        </div>
        <div className="mt-4">
          <p className="section-label mb-2">Statistik</p>
          <StatsPanel stats={c.stats} />
        </div>
        <div className="mt-4">
          <p className="section-label mb-2">Radar Statistik</p>
          <RadarStats stats={c.stats} happiness={state.actions.happiness} />
        </div>
      </Modal>
    );
  }

  if (panel === 'status') {
    return (
      <Modal inline={inline} title="Status" subtitle="Kondisi, pangkat, dan reputasi" icon="star" onClose={onClose} size="md">
        <div className="grid gap-2 sm:grid-cols-2">
          {[
            ['Kondisi', c.stats.hp >= c.stats.maxHp ? 'Sehat bugar' : c.stats.hp > c.stats.maxHp * 0.4 ? 'Lelah ringan' : 'Butuh istirahat', 'heart'],
            ['Pangkat', c.rank, 'star'],
            ['Reputasi', String(c.stats.reputation), 'flag'],
            ['Yul', String(c.stats.yul), 'coin'],
            ['Pasukan', squad?.name ?? 'Belum ada', 'flag'],
            ['Usia', `${c.age} (${toRoman(c.age)})`, 'clock'],
            ['Level', `${c.level} · EXP ${c.exp}/${expToNext(c.level)}`, 'sparkles'],
            ['Poin atribut', `${c.attrPoints} · Poin skill ${c.skillPoints}`, 'plus'],
          ].map(([k, v, icon]) => (
            <div key={k} className="panel-soft flex items-center gap-2.5 px-3 py-2.5">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-gold/30 bg-gold/10 text-gold">
                <Icon name={icon as 'heart'} size={15} />
              </span>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-steel">{k}</p>
                <p className="truncate text-sm font-semibold text-silver">{v}</p>
              </div>
            </div>
          ))}
        </div>
        <p className="mt-3 text-[11px] leading-relaxed text-steel">
          Kondisi kesehatan, status efek, dan penyakit akan menjadi sistem penuh pada tahap kehidupan berikutnya.
        </p>
      </Modal>
    );
  }

  if (panel === 'grimoire') {
    const pct = ((attr.weight / ATTRIBUTE_WEIGHT_TOTAL) * 100).toLocaleString('id-ID', { maximumFractionDigits: 1 });
    return (
      <>
        <Modal inline={inline} title="Grimoire & Skills" subtitle={`${state.grimoire.name} · ${state.grimoire.leafCount} daun`} icon="bookOpen" onClose={onClose} size="lg">
          <div className="mb-3 flex flex-wrap items-center gap-1.5">
            <span className="chip !border-gold/60 !bg-gold/10 !text-gold"><AttributeIcon id={c.attribute} size={14} /> {attr.name}</span>
            <RarityChip rarity={attr.rarity} />
            {attr.canon && <span className="rounded-full border border-amethyst/60 bg-night/60 px-1.5 py-0 text-[9px] font-bold uppercase tracking-wider text-steel">Kanon</span>}
            <span className="chip">Tiga daun: 99% · Empat daun: 1% What If</span>
            {state.grimoire.whatIf && <span className="chip !border-magenta/60 !bg-magenta/15 !text-rose"><Icon name="sparkles" size={12} /> What If</span>}
            <span className="chip">Diterima pada usia {state.grimoire.grantedAtAge}</span>
            <span className="chip !border-gold/40 !text-gold">Peluang atribut {pct}%</span>
            <span className="chip">Kekuatan ×{attr.powerMultiplier.toFixed(2)}</span>
            {state.grimoire.jenis && state.grimoire.jenis !== 'biasa' && (
              <span className="chip !border-magenta/60 !bg-magenta/15 !text-rose">
                {grimoireJenisKey(state.grimoire.jenis) ? (
                  <PixelImage assetKey={grimoireJenisKey(state.grimoire.jenis)} size={16} alt="" />
                ) : (
                  <Icon name="sparkles" size={12} />
                )}
                {grimoireJenisInfo(state.grimoire.jenis).label}
              </span>
            )}
            <button type="button" className="btn-soft !px-2.5 !py-1 !text-[11px]" onClick={() => setCodexTab('grimoire')}>
              <Icon name="bookOpen" size={13} /> Ensiklopedia Grimoire ({ATTRIBUTES.length})
            </button>
          </div>
          <p className="mb-1 text-xs leading-relaxed text-steel">{attr.style}</p>
          <p className="mb-1 text-[11px] leading-relaxed text-[#c5f0dc]"><span className="font-semibold">Kuat: </span>{attr.strengths}</p>
          <p className="mb-3 text-[11px] leading-relaxed text-rose"><span className="font-semibold">Lemah: </span>{attr.weaknesses}</p>
          {state.grimoire.jenis && state.grimoire.jenis !== 'biasa' && (
            <p className="mb-3 rounded-xl border border-magenta/40 bg-night/50 px-3 py-2 text-[11px] leading-relaxed text-silver/90">
              <strong className="text-gold">{grimoireJenisInfo(state.grimoire.jenis).label}:</strong>{' '}
              {grimoireJenisInfo(state.grimoire.jenis).deskripsi}{' '}
              <span className="font-semibold text-rose">{grimoireJenisInfo(state.grimoire.jenis).efek}</span>
            </p>
          )}
          <div className="mb-3 mt-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="section-label">Ritual Grimoire Khusus</p>
              {specialGrimoireOf(state) && (
                <span className="chip !border-magenta/60 !bg-magenta/15 !text-rose">
                  <Icon name="sparkles" size={12} /> {specialGrimoireOf(state)!.name}
                </span>
              )}
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-steel">
              Grimoire bentuk iblis, True Magic, dan Anti-Sihir tidak bisa dipilih saat pembuatan karakter. Penuhi syarat
              di bawah lalu jalani ritual untuk memperolehnya — hasilnya pasti, tanpa undian.
            </p>
            <ul className="mt-2 space-y-2">
              {specialGrimoiresFor(state).map((sg) => {
                const checks = specialRitualChecks(state, sg);
                const lock = specialRitualLockReason(state, sg);
                const owned = state.grimoire.specialId === sg.id;
                const info = grimoireJenisInfo(sg.jenis);
                return (
                  <li key={sg.id} className="panel-soft px-3 py-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[12px] font-bold text-silver">{sg.grimoireName}</span>
                      {owned ? (
                        <span className="chip !border-gold/60 !bg-gold/10 !text-gold">
                          <Icon name="check" size={11} /> Dimiliki
                        </span>
                      ) : (
                        <span className="chip">{sg.name}</span>
                      )}
                      <RarityChip rarity={sg.rarity} />
                    </div>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-steel">{sg.note}</p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-[#c5f0dc]">{info.efek}</p>
                    {!owned && (
                      <>
                        <div className="mt-1 flex flex-wrap gap-1">
                          {checks.map((check) => (
                            <span
                              key={check.id}
                              className={`inline-flex items-center gap-1 rounded-[3px] border px-1.5 py-0.5 text-[10px] font-semibold ${check.met ? 'border-emerald/50 bg-emerald/10 text-[#c5f0dc]' : 'border-steel/40 bg-night/50 text-steel'}`}
                            >
                              <Icon name={check.met ? 'check' : 'lock'} size={10} /> {check.label}
                            </span>
                          ))}
                        </div>
                        {lock && <p className="mt-1 text-[10px] font-semibold text-rose/90">{lock}</p>}
                        <button
                          type="button"
                          className="btn-gold mt-1.5 !px-3 !py-1.5 !text-[11px]"
                          disabled={Boolean(lock)}
                          title={lock ?? `Jalani ritual ${sg.grimoireName}`}
                          onClick={() => dispatch({ type: 'SPECIAL_GRIMOIRE_RITUAL', specialId: sg.id })}
                        >
                          <Icon name="sparkles" size={13} /> Jalani Ritual ({sg.syarat.apCost} AP · {sg.syarat.costYul} Yul)
                        </button>
                      </>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
          <SkillList attribute={c.attribute} level={c.level} mastery={c.skillMastery} />
          <p className="mt-3 rounded-xl border border-amethyst/40 bg-night/50 px-3 py-2 text-[11px] leading-relaxed text-steel">
            <Icon name="info" size={12} className="me-1 inline text-gold" />
            Halaman grimoire baru terbuka saat level naik. Setiap jurus punya mastery 0–100 yang naik +4 saat dipakai di
            pertarungan. Tekan “Ensiklopedia Grimoire” untuk melihat seluruh 95 atribut beserta peluang dan pengalinya.
          </p>
        </Modal>
        {codexTab && <CodexModal initialTab={codexTab} onClose={() => setCodexTab(null)} />}
      </>
    );
  }

  if (panel === 'squad') {
    return (
      <Modal inline={inline} title="Squad" subtitle="Pasukan Magic Knights" icon="flag" onClose={onClose} size="md">
        {squad ? (
          <div>
            <div className="flex flex-wrap items-center gap-3">
              {captainSlugFor(squad.captain) && (
                <span className="grid h-[76px] w-[76px] shrink-0 place-items-center overflow-hidden rounded-xl border-2 border-gold/50 bg-gradient-to-b from-[#143a30] to-[#0a1a15]">
                  <CaptainPortrait slug={captainSlugFor(squad.captain)} size={64} />
                </span>
              )}
              {/* Kapten original beranimasi + potret (captains/kapten-01..09) */}
              {captainPotretKey(squad.id) && (
                <PixelImage assetKey={captainPotretKey(squad.id)} size={44} style={{ objectFit: 'contain' }} />
              )}
              {captainSprite(squad.id, 'idle') && (
                <PixelSprite
                  sprite={captainSprite(squad.id, 'idle')}
                  scale={1}
                  loop
                  playKey={`squad-${squad.id}`}
                  label={`Kapten ${squad.captain}`}
                />
              )}
              <div className="min-w-0">
                <h3 className="font-display text-3xl leading-none text-gold">{squad.name}</h3>
                <p className="mt-1 text-sm font-semibold text-silver">Kapten {squad.captain}</p>
              </div>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-silver/90">{squad.description}</p>
            <dl className="mt-3 space-y-1.5 text-xs">
              <div className="stat-tile"><dt className="text-steel">Gaya pasukan</dt><dd className="font-semibold text-silver">{squad.style}</dd></div>
              <div className="stat-tile"><dt className="text-steel">Bonus pasukan</dt><dd className="font-semibold text-[#c5f0dc]">{squad.bonus}</dd></div>
              <div className="stat-tile"><dt className="text-steel">Aturan tawaran</dt><dd className="text-silver/90">{squad.offerRule}</dd></div>
            </dl>
            {squad.anggota && squad.anggota.length > 0 && (
              <div className="mt-3">
                <p className="section-label mb-1.5">Rekan Satu Pasukan</p>
                <ul className="grid gap-2 sm:grid-cols-2">
                  {squad.anggota.map((m) => (
                    <li key={m.nama} className="panel-soft px-3 py-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="text-[13px] font-bold leading-tight text-silver">{m.nama}</p>
                        <span className="chip !px-2 !py-0 !text-[10px]">{m.peran}</span>
                      </div>
                      <p className="mt-0.5 text-[11px] italic leading-relaxed text-steel">“{m.kutipan}”</p>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <p className="mt-3 text-[11px] leading-relaxed text-steel">
              Keanggotaan, pangkat, +2 reputasi, dan rekan satu pasukan tercatat di sini. Sebagian misi pasukan hanya bisa
              diambil anggota pasukan tertentu; karier dan pasar lokal tersedia lewat menu Career dan Market.
            </p>
          </div>
        ) : (
          <p className="text-sm text-steel">Kamu belum bergabung dengan pasukan mana pun. Selesaikan ujian masuk dan duel, lalu pilih pasukan yang menawarkan diri.</p>
        )}
      </Modal>
    );
  }

  if (panel === 'relationships') {
    return <RelationshipsPanel onClose={onClose} inline={inline} />;
  }

  if (panel === 'lineage') {
    return (
      <>
      <Modal inline={inline} title="Lineage" subtitle="Garis keturunan dan warisan keluarga" icon="clover" onClose={onClose} size="md">
        <div className="panel-soft px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="section-label">Garis Keturunan</p>
            <button type="button" className="btn-soft !px-2.5 !py-1 !text-[11px]" onClick={() => setCodexTab('lineage')}>
              <Icon name="clover" size={13} /> Lihat Semua Garis Keturunan
            </button>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <h3 className="font-display text-3xl leading-none text-gold">{lineageHidden ? '???' : (lineage?.name ?? 'Tidak diketahui')}</h3>
            {lineageHidden ? (
              <span className="inline-flex items-center rounded-full border border-magenta/70 bg-magenta/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-rose">Tersembunyi</span>
            ) : (
              lineage && <RarityChip rarity={lineage.rarity} />
            )}
          </div>
          {lineageHidden ? (
            <p className="mt-2 text-sm leading-relaxed text-steel">
              Rahasia. Garis keturunan ini tersembunyi dan akan terungkap pada arc cerita lanjut. Petunjuk: ia hanya muncul pada
              kurang dari 1% penyihir.
            </p>
          ) : (
            <>
              <p className="mt-2 text-sm leading-relaxed text-silver/90">{lineage?.description}</p>
              {lineage && Object.keys(lineage.effects).length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {Object.entries(lineage.effects).map(([k, v]) => (
                    <span key={k} className="chip !border-[#7ff0bd]/40 !bg-[#7ff0bd]/10 !text-[#c5f0dc]">{k} {v && v > 0 ? `+${v}` : v}</span>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <div className="panel-soft px-3 py-2.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-steel">Orang Tua</p>
            <p className="mt-0.5 text-sm text-silver">{origin?.name ?? '—'}</p>
            <p className="mt-0.5 text-[11px] leading-relaxed text-steel">{origin?.short}</p>
          </div>
          <div className="panel-soft px-3 py-2.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-steel">Pewaris</p>
            <p className="mt-0.5 text-sm text-silver">{c.name}</p>
            <p className="mt-0.5 text-[11px] leading-relaxed text-steel">Pewaris garis keturunan generasi ini.</p>
          </div>
        </div>
        <FamilySection />
      </Modal>
      {codexTab && <CodexModal initialTab={codexTab} onClose={() => setCodexTab(null)} />}
      </>
    );
  }

  if (panel === 'local') {
    return <LocalPanel onClose={onClose} inline={inline} onNavigate={onNavigate} />;
  }

  if (panel === 'kingdom') {
    return <KingdomPanel onClose={onClose} inline={inline} />;
  }

  if (panel === 'chronicle') {
    return <ChroniclePanel inline={inline} onClose={onClose} />;
  }

  if (panel === 'fate') {
    return <FatePanel inline={inline} onClose={onClose} />;
  }

  if (panel === 'shop') {
    return <ShopPanel inline={inline} onClose={onClose} />;
  }

  if (panel === 'equipment') {
    return <EquipmentPanel inline={inline} onClose={onClose} />;
  }

  if (panel === 'career') {
    return <CareerPanel inline={inline} onClose={onClose} />;
  }

  if (panel === 'market') {
    return <MarketPanel inline={inline} onClose={onClose} />;
  }

  if (panel === 'property') {
    return <PropertyPanel inline={inline} onClose={onClose} />;
  }

  if (panel === 'party') {
    return <PartyPanel inline={inline} onClose={onClose} />;
  }

  if (panel === 'codes') {
    return <CodesPanel inline={inline} onClose={onClose} />;
  }

  if (panel === 'comingUp') {
    return <ComingUpPanel inline={inline} onClose={onClose} onNavigate={onNavigate} />;
  }

  // goals
  const goals = goalList(state);
  const doneCount = goals.filter((g) => g.done).length;
  return (
    <Modal inline={inline} title="Goals" subtitle="Sasaran Hidup" icon="target" onClose={onClose} size="md">
      <p className="mb-3 text-xs text-steel">
        {doneCount - goals.filter((g) => g.locked).length} dari {goals.filter((g) => !g.locked).length} sasaran tercapai.
      </p>
      <ul className="space-y-1.5">
        {goals.map((goal) => (
          <li
            key={goal.label}
            className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 text-sm ${
              goal.done ? 'border-[#7ff0bd]/40 bg-[#7ff0bd]/10 text-silver' : goal.locked ? 'border-dashed border-amethyst/50 bg-night/40 text-steel' : 'border-amethyst/50 bg-plum/40 text-silver'
            }`}
          >
            <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border ${goal.done ? 'border-[#7ff0bd]/60 text-[#7ff0bd]' : 'border-amethyst/60 text-steel'}`}>
              <Icon name={goal.locked ? 'lock' : goal.done ? 'check' : 'clock'} size={13} />
            </span>
            <span className="min-w-0 flex-1">{goal.label}</span>
            {goal.locked && <span className="chip !px-2 !py-0 !text-[10px]">Belum tersedia</span>}
            {goal.done && <span className="text-[11px] font-bold text-[#c5f0dc]">Selesai</span>}
          </li>
        ))}
      </ul>
    </Modal>
  );
}
