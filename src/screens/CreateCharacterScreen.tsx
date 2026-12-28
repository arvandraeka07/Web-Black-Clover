import { useMemo, useState, type CSSProperties } from 'react';
import {
  ATTRIBUTES,
  ATTRIBUTE_WEIGHT_TOTAL,
  NATURES,
  NATURE_WEIGHT_TOTAL,
  ORIGINS,
  RARITY_LABELS,
  RARITY_ORDER,
  getAttribute,
  getNature,
  getOrigin,
} from '../data';
import { legacyBonusLabel } from '../game/legacy';
import { destinySpins, type DestinyRolls } from '../game/destiny';
import { legacyTotalEffects, rebirthLabel } from '../game/rebirth';
import { buildInitialStats, validateCharacterInput } from '../game/progression';
import { useGame } from '../state/GameContext';
import type { Appearance, AttributeId, CharacterInput, Gender, NatureId, OriginId, Rarity } from '../types/game';
import { CodexModal, type CodexTab } from '../components/CodexModal';
import { OddsScreen } from '../components/OddsScreen';
import { DestinyCeremony } from '../components/DestinyCeremony';
import { Icon, attributeGradientStyle } from '../components/Icon';
import { AttributeIcon } from '../components/PixelIcon';
import { Logo } from '../components/Logo';
import { PixelAvatar } from '../components/PixelAvatar';
import { RarityChip } from '../components/RarityChip';
import { StatsPanel } from '../components/StatsPanel';

const HAIR_COLORS = ['#3b2a1e', '#5b2c1d', '#f2c96b', '#cfd6e4', '#a3125a', '#3fcf8e', '#3d8bff', '#b3123f'];
const SKIN_COLORS = ['#f2d7bb', '#e8c39e', '#d9a878', '#b57f56', '#8a5a3b'];
const EYE_COLORS = ['#2f8f74', '#2f6fd0', '#1f8f63', '#a3125a', '#7a4a12', '#5c6070'];
const HAIR_STYLES: { id: Appearance['hairStyle']; label: string }[] = [
  { id: 'short', label: 'Pendek' },
  { id: 'long', label: 'Panjang' },
  { id: 'spiky', label: 'Spiky' },
];
const GENDERS: { id: Gender; label: string; icon: 'user' | 'heart' | 'star' }[] = [
  { id: 'male', label: 'Laki-laki', icon: 'user' },
  { id: 'female', label: 'Perempuan', icon: 'heart' },
  { id: 'other', label: 'Lainnya', icon: 'star' },
];

const RANK: Record<Rarity, number> = { umum: 0, 'tidak-biasa': 1, langka: 2, epik: 3, legendaris: 4, mitos: 5 };

const PILL_ON = 'border-gold bg-[#d9a62e]/20 text-gold';
const PILL_OFF = 'border-amethyst/45 bg-night/50 text-steel hover:border-amethyst hover:text-silver';

function pickOne<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)]!;
}

function pickWeighted<T extends { weight: number }>(items: readonly T[]): T {
  const total = items.reduce((sum, item) => sum + Math.max(0, item.weight), 0);
  let roll = Math.random() * total;
  for (const item of items) {
    roll -= Math.max(0, item.weight);
    if (roll < 0) return item;
  }
  return items[items.length - 1]!;
}

function formatPct(weight: number, total: number): string {
  const value = total > 0 ? (weight / total) * 100 : 0;
  return `${value.toLocaleString('id-ID', { maximumFractionDigits: value < 1 ? 2 : 1 })}%`;
}

function RarityFilter({ value, onChange }: { value: Rarity | 'semua'; onChange: (value: Rarity | 'semua') => void }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter kelangkaan">
      <button
        type="button"
        aria-pressed={value === 'semua'}
        className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${value === 'semua' ? PILL_ON : PILL_OFF}`}
        onClick={() => onChange('semua')}
      >
        Semua
      </button>
      {RARITY_ORDER.map((r) => (
        <button
          key={r}
          type="button"
          aria-pressed={value === r}
          className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${value === r ? PILL_ON : PILL_OFF}`}
          onClick={() => onChange(r)}
        >
          {RARITY_LABELS[r]}
        </button>
      ))}
    </div>
  );
}

export interface CreateCharacterScreenProps {
  onCancel: () => void;
}

/** Layar pembuatan karakter: panel "Buat Karakter" dengan potret chibi besar, pemilih ringkas, dan bagian takdir. */
export function CreateCharacterScreen({ onCancel }: CreateCharacterScreenProps) {
  const { startNewGame, play, legacy } = useGame();
  const [inheritBonus, setInheritBonus] = useState(true);
  const [name, setName] = useState('');
  const [gender, setGender] = useState<Gender>('male');
  const [appearance, setAppearance] = useState<Appearance>({
    hairColor: HAIR_COLORS[0]!,
    skinColor: SKIN_COLORS[1]!,
    eyeColor: EYE_COLORS[0]!,
    hairStyle: 'short',
  });
  const [nature, setNature] = useState<NatureId>('brave');
  const [origin, setOrigin] = useState<OriginId>('commoner');
  const [attribute, setAttribute] = useState<AttributeId>('fire');
  const [attempted, setAttempted] = useState(false);

  // Filter daftar sifat & atribut
  const [natureRarity, setNatureRarity] = useState<Rarity | 'semua'>('semua');
  const [attrRarity, setAttrRarity] = useState<Rarity | 'semua'>('umum');
  const [attrSource, setAttrSource] = useState<'semua' | 'referensi' | 'kanon'>('semua');
  const [codexTab, setCodexTab] = useState<CodexTab | null>(null);
  const [oddsOpen, setOddsOpen] = useState(false);
  // Tahap 18: Upacara Takdir — putaran lokal pembuatan karakter (5 + 1 per rebirth).
  const [ceremonyOpen, setCeremonyOpen] = useState(true);
  const [ceremonySpins, setCeremonySpins] = useState(() => destinySpins(legacy.rebirths ?? 0));

  const input: CharacterInput = useMemo(
    () => ({ name: name.trim(), gender, appearance, nature, origin, attribute }),
    [name, gender, appearance, nature, origin, attribute],
  );
  const error = validateCharacterInput(input);
  const attr = getAttribute(attribute);
  const legacyEffects = useMemo(
    () => (inheritBonus && legacy.lives > 0 ? legacyTotalEffects(legacy) : undefined),
    [inheritBonus, legacy],
  );
  const previewStats = useMemo(
    () => buildInitialStats(origin, nature, {}, legacyEffects),
    [origin, nature, legacyEffects],
  );

  const visibleNatures = NATURES.filter((n) => natureRarity === 'semua' || n.rarity === natureRarity).sort(
    (a, b) => RANK[a.rarity] - RANK[b.rarity] || b.weight - a.weight,
  );
  const visibleAttributes = ATTRIBUTES.filter(
    (a) =>
      (attrRarity === 'semua' || a.rarity === attrRarity) &&
      (attrSource === 'semua' || (attrSource === 'kanon') === Boolean(a.canon)),
  ).sort((a, b) => RANK[a.rarity] - RANK[b.rarity] || b.weight - a.weight);

  const randomAppearance = () => {
    setAppearance({
      hairColor: pickOne(HAIR_COLORS),
      skinColor: pickOne(SKIN_COLORS),
      eyeColor: pickOne(EYE_COLORS),
      hairStyle: pickOne(HAIR_STYLES).id,
    });
    play('click');
  };
  const randomNature = () => {
    const picked = pickWeighted(NATURES);
    setNature(picked.id);
    if (natureRarity !== 'semua' && picked.rarity !== natureRarity) setNatureRarity('semua');
    play('click');
  };
  const randomAttribute = () => {
    const picked = pickWeighted(ATTRIBUTES);
    setAttribute(picked.id);
    if (attrRarity !== 'semua' && picked.rarity !== attrRarity) setAttrRarity('semua');
    if (attrSource === 'kanon' && !picked.canon) setAttrSource('semua');
    if (attrSource === 'referensi' && picked.canon) setAttrSource('semua');
    play('click');
  };

  /** Terapkan hasil Upacara Takdir ke formulir (filter dikembalikan ke "semua" agar pilihan terlihat). */
  const applyDestiny = (rolls: DestinyRolls) => {
    setAttribute(rolls.attribute);
    setNature(rolls.nature);
    setOrigin(rolls.origin);
    setNatureRarity('semua');
    setAttrRarity('semua');
    setAttrSource('semua');
  };

  const onSubmit = () => {
    setAttempted(true);
    if (error) return;
    play('confirm');
    startNewGame(input, undefined, inheritBonus);
  };

  return (
    <div className="relative min-h-screen">
      {ceremonyOpen && (
        <DestinyCeremony
          key="upacara-takdir"
          initial={{ attribute, nature, origin }}
          spinsLeft={ceremonySpins}
          onSpend={() => setCeremonySpins((n) => Math.max(0, n - 1))}
          onRolled={applyDestiny}
          onAccept={() => setCeremonyOpen(false)}
          onManual={() => setCeremonyOpen(false)}
        />
      )}
      <main className="relative z-10 mx-auto w-full max-w-5xl px-4 pb-32 pt-4 sm:px-6">
        <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="btn-soft !px-3 !py-2 !text-xs"
              onClick={onCancel}
              aria-label="Kembali ke beranda"
            >
              <Icon name="arrowLeft" size={15} /> Kembali
            </button>
            <div className="flex items-center gap-2">
              <Logo size={34} />
              <span className="font-display text-xl leading-none text-gold">Kitab Takdirku</span>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              className="btn-soft !px-3 !py-2 !text-xs"
              onClick={() => {
                play('click');
                setOddsOpen(true);
              }}
            >
              <Icon name="orbit" size={15} /> Peluang Takdir
            </button>
            <button
              type="button"
              className="btn-soft !px-3 !py-2 !text-xs"
              onClick={() => {
                play('click');
                setCodexTab('grimoire');
              }}
            >
              <Icon name="bookOpen" size={15} /> Ensiklopedia Takdir
            </button>
          </div>
        </header>

        {/* Panel utama: nama, potret chibi besar, dan pemilih penampilan ringkas */}
        <section className="panel p-4 sm:p-5" aria-labelledby="judul-buat">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h1 id="judul-buat" className="font-display text-3xl leading-none text-gold sm:text-4xl">Buat Karakter</h1>
              <p className="mt-1.5 text-xs text-steel">Takdir dimulai sejak bayi (usia 0). Pilih nama, penampilan, dan jalan sihirmu.</p>
            </div>
            <span className="chip !border-amethyst/50"><Icon name="sparkles" size={12} className="text-gold" /> Bayi · Tahun 0</span>
          </div>

          <div className="mt-4 flex items-stretch gap-2">
            <div className="min-w-0 flex-1">
              <label htmlFor="char-name" className="mb-1 block text-sm font-semibold text-silver">Nama karakter</label>
              <input
                id="char-name"
                type="text"
                className="field-input"
                placeholder="Nama"
                autoComplete="off"
                maxLength={20}
                value={name}
                onChange={(event) => setName(event.target.value)}
                aria-describedby="char-name-help"
                aria-invalid={attempted && Boolean(error)}
              />
            </div>
            <button
              type="button"
              className="btn self-end !px-5"
              onClick={randomAppearance}
              title="Acak penampilan"
            >
              <Icon name="refresh" size={15} /> Acak
            </button>
          </div>
          <p id="char-name-help" className="mt-1 text-[11px] text-steel">
            2–20 karakter. Nama panggilanmu sepanjang petualangan.
          </p>

          <div className="mt-4 grid gap-4 md:grid-cols-[200px_minmax(0,1fr)] md:items-start">
            {/* Potret chibi besar */}
            <div className="panel-soft mx-auto flex w-full max-w-[220px] flex-col items-center px-3 pb-3 pt-4 md:max-w-none">
              <div className="bob">
                <PixelAvatar appearance={appearance} gender={gender} size={164} />
              </div>
              <h2 className="mt-2 max-w-full truncate font-display text-2xl leading-none text-gold">
                {name.trim() || 'Tanpa Nama'}
              </h2>
              <div className="mt-2 flex flex-wrap justify-center gap-1.5">
                <span className="chip !px-2 !py-0.5 !text-[10px]"><AttributeIcon id={attribute} size={14} /> {attr.name}</span>
                <span className="chip !px-2 !py-0.5 !text-[10px]">{getOrigin(origin)?.name}</span>
                <span className="chip !px-2 !py-0.5 !text-[10px]">{getNature(nature)?.name}</span>
              </div>
              <p className="mt-1.5 text-center text-[10px] leading-relaxed text-steel">
                Grimoire: <span className="text-silver">{attr.grimoireName}</span>
              </p>
              <RarityChip rarity={attr.rarity} className="mt-1" />
              <p className="mt-1.5 text-center text-[10px] leading-relaxed text-steel">Garis keturunan diundi saat takdir dimulai.</p>
            </div>

            {/* Pemilih ringkas */}
            <div className="space-y-3">
              <div>
                <p className="mb-1.5 text-xs font-semibold text-steel">Jenis kelamin</p>
                <div className="flex flex-wrap gap-2" role="group" aria-label="Jenis kelamin">
                  {GENDERS.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      aria-pressed={gender === g.id}
                      className={`inline-flex items-center gap-1.5 rounded-[6px] border px-3 py-1.5 text-xs font-semibold transition-colors ${gender === g.id ? PILL_ON : PILL_OFF}`}
                      onClick={() => setGender(g.id)}
                    >
                      <Icon name={g.icon} size={14} /> {g.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-1.5 text-xs font-semibold text-steel">Gaya rambut</p>
                <div className="flex flex-wrap gap-2" role="group" aria-label="Gaya rambut">
                  {HAIR_STYLES.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      aria-pressed={appearance.hairStyle === s.id}
                      className={`rounded-[6px] border px-3 py-1.5 text-xs font-semibold transition-colors ${appearance.hairStyle === s.id ? PILL_ON : PILL_OFF}`}
                      onClick={() => setAppearance((prev) => ({ ...prev, hairStyle: s.id }))}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-1.5 text-xs font-semibold text-steel">Warna rambut</p>
                <div className="flex flex-wrap gap-2" role="group" aria-label="Warna rambut">
                  {HAIR_COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      aria-label={`Warna rambut ${color}`}
                      aria-pressed={appearance.hairColor === color}
                      className={`h-8 w-8 rounded-[6px] border-2 transition-transform hover:scale-105 ${appearance.hairColor === color ? 'border-white ring-2 ring-gold' : 'border-amethyst/40'}`}
                      style={{ backgroundColor: color }}
                      onClick={() => setAppearance((prev) => ({ ...prev, hairColor: color }))}
                    />
                  ))}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <p className="mb-1.5 text-xs font-semibold text-steel">Warna mata</p>
                  <div className="flex flex-wrap gap-2" role="group" aria-label="Warna mata">
                    {EYE_COLORS.map((color) => (
                      <button
                        key={color}
                        type="button"
                        aria-label={`Warna mata ${color}`}
                        aria-pressed={appearance.eyeColor === color}
                        className={`h-8 w-8 rounded-full border-2 transition-transform hover:scale-105 ${appearance.eyeColor === color ? 'border-white ring-2 ring-gold' : 'border-amethyst/40'}`}
                        style={{ backgroundColor: color }}
                        onClick={() => setAppearance((prev) => ({ ...prev, eyeColor: color }))}
                      />
                    ))}
                  </div>
                </div>
                <div>
                  <p className="mb-1.5 text-xs font-semibold text-steel">Warna kulit</p>
                  <div className="flex flex-wrap gap-2" role="group" aria-label="Warna kulit">
                    {SKIN_COLORS.map((color) => (
                      <button
                        key={color}
                        type="button"
                        aria-label={`Warna kulit ${color}`}
                        aria-pressed={appearance.skinColor === color}
                        className={`h-8 w-8 rounded-full border-2 transition-transform hover:scale-105 ${appearance.skinColor === color ? 'border-white ring-2 ring-gold' : 'border-amethyst/40'}`}
                        style={{ backgroundColor: color }}
                        onClick={() => setAppearance((prev) => ({ ...prev, skinColor: color }))}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_286px] lg:items-start">
          <div className="space-y-4">
            {/* Sifat */}
            <section className="panel p-4" aria-labelledby="sec-sifat">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 id="sec-sifat" className="section-label">2 · Sifat (Nature) — {NATURES.length} pilihan</h2>
                  <p className="mt-0.5 text-[11px] text-steel">Dipilih bebas; “Acak Sifat” mengambil menurut peluang di bawah.</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className="btn-soft !px-3 !py-1.5 !text-xs" onClick={() => setCodexTab('nature')}>
                    <Icon name="bookOpen" size={14} /> Info Peluang
                  </button>
                  <button type="button" className="btn-soft !px-3 !py-1.5 !text-xs" onClick={randomNature}>
                    <Icon name="refresh" size={14} /> Acak Sifat
                  </button>
                </div>
              </div>
              <RarityFilter value={natureRarity} onChange={setNatureRarity} />
              <div className="mt-3 grid gap-2 sm:grid-cols-2" role="group" aria-label="Sifat karakter">
                {visibleNatures.map((n) => {
                  const selected = nature === n.id;
                  return (
                    <button
                      key={n.id}
                      type="button"
                      aria-pressed={selected}
                      className={`choice-card group !p-3 ${selected ? '!border-gold !bg-gold/10' : ''}`}
                      onClick={() => setNature(n.id)}
                    >
                      <span className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-silver group-hover:text-white">{n.name}</span>
                        <span className="flex shrink-0 items-center gap-1.5">
                          <RarityChip rarity={n.rarity} />
                          {selected && <Icon name="check" size={15} className="text-gold" />}
                        </span>
                      </span>
                      <span className="mt-0.5 block text-[11px] leading-relaxed text-steel">{n.description}</span>
                      <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <span className="inline-block rounded-[4px] border border-amethyst/50 bg-grape/60 px-2 py-0.5 text-[11px] font-semibold text-rose">
                          {n.effectText}
                        </span>
                        <span className="text-[10px] tabular-nums text-steel">Acak: {formatPct(n.weight, NATURE_WEIGHT_TOTAL)}</span>
                      </span>
                    </button>
                  );
                })}
                {visibleNatures.length === 0 && (
                  <p className="text-sm text-steel sm:col-span-2">Tidak ada sifat pada kelangkaan ini.</p>
                )}
              </div>
            </section>

            {/* Asal keluarga */}
            <section className="panel p-4" aria-labelledby="sec-asal">
              <h2 id="sec-asal" className="section-label mb-2">3 · Asal Keluarga</h2>
              <div className="grid gap-2 sm:grid-cols-2" role="group" aria-label="Asal keluarga">
                {ORIGINS.map((o) => {
                  const selected = origin === o.id;
                  return (
                    <button
                      key={o.id}
                      type="button"
                      aria-pressed={selected}
                      className={`choice-card group !p-3.5 ${selected ? '!border-gold !bg-gold/10' : ''}`}
                      onClick={() => setOrigin(o.id)}
                    >
                      <span className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-silver group-hover:text-white">{o.name}</span>
                        {selected && <Icon name="check" size={16} className="text-gold" />}
                      </span>
                      <span className="mt-1 block text-xs leading-relaxed text-steel">{o.short}</span>
                      <span className="mt-2 flex flex-wrap gap-1.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-rose">Kelebihan</span>
                        <span className="w-full text-[11px] leading-relaxed text-silver/90">{o.strengths}</span>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-blood">Kekurangan</span>
                        <span className="w-full text-[11px] leading-relaxed text-silver/90">{o.weaknesses}</span>
                      </span>
                      <span className="mt-2 flex flex-wrap gap-1">
                        {o.effectsDescription.map((line) => (
                          <span key={line} className="chip !px-2 !py-0.5 !text-[10px]">{line}</span>
                        ))}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Atribut grimoire */}
            <section className="panel p-4" aria-labelledby="sec-atribut">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 id="sec-atribut" className="section-label">4 · Atribut Grimoire — {ATTRIBUTES.length} pilihan</h2>
                  <p className="mt-0.5 text-[11px] text-steel">35 atribut dari daftar referensi + 60 atribut kanon anime/manga.</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className="btn-soft !px-3 !py-1.5 !text-xs" onClick={() => setCodexTab('grimoire')}>
                    <Icon name="bookOpen" size={14} /> Info Peluang
                  </button>
                  <button type="button" className="btn-soft !px-3 !py-1.5 !text-xs" onClick={randomAttribute}>
                    <Icon name="refresh" size={14} /> Acak Atribut
                  </button>
                </div>
              </div>
              <RarityFilter value={attrRarity} onChange={setAttrRarity} />
              <div className="mt-2 flex flex-wrap items-center gap-1.5" role="group" aria-label="Sumber atribut">
                {(
                  [
                    ['semua', `Semua (${ATTRIBUTES.length})`],
                    ['referensi', 'Referensi gambar (35)'],
                    ['kanon', 'Kanon anime/manga (60)'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={attrSource === id}
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${attrSource === id ? PILL_ON : PILL_OFF}`}
                    onClick={() => setAttrSource(id)}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3" role="group" aria-label="Atribut grimoire">
                {visibleAttributes.map((a) => {
                  const selected = attribute === a.id;
                  const style: CSSProperties = selected ? { borderColor: a.color } : {};
                  return (
                    <button
                      key={a.id}
                      type="button"
                      aria-pressed={selected}
                      className={`choice-card group !p-2.5 ${selected ? '!bg-grape/70' : ''}`}
                      style={style}
                      onClick={() => setAttribute(a.id)}
                    >
                      <span className="flex items-center gap-2.5">
                        <span
                          className="grid h-9 w-9 shrink-0 place-items-center rounded-[6px] border border-white/10 text-white"
                          style={attributeGradientStyle(a.color)}
                        >
                          <AttributeIcon id={a.id} size={20} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center gap-1.5">
                            <span className="truncate text-sm font-bold text-silver group-hover:text-white">{a.name}</span>
                            {selected && <Icon name="check" size={13} className="shrink-0 text-gold" />}
                          </span>
                          <span className="mt-0.5 flex flex-wrap items-center gap-1">
                            <RarityChip rarity={a.rarity} />
                            <span className="text-[10px] tabular-nums text-steel">{formatPct(a.weight, ATTRIBUTE_WEIGHT_TOTAL)}</span>
                            {a.canon && <span className="text-[9px] font-bold uppercase tracking-wider text-steel/80">Kanon</span>}
                          </span>
                        </span>
                      </span>
                    </button>
                  );
                })}
                {visibleAttributes.length === 0 && (
                  <p className="text-sm text-steel sm:col-span-3">Tidak ada atribut untuk filter ini. Coba “Semua”.</p>
                )}
              </div>

              {/* Detail atribut terpilih */}
              <div className="mt-3 rounded-[10px] border-2 px-3.5 py-3" style={{ borderColor: `${attr.color}80`, backgroundColor: 'rgba(8,18,16,0.6)' }}>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="grid h-11 w-11 shrink-0 place-items-center rounded-[6px] border border-white/10 text-white"
                    style={attributeGradientStyle(attr.color)}
                  >
                    <AttributeIcon id={attr.id} size={26} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-base font-bold text-silver">{attr.name}</span>
                      <RarityChip rarity={attr.rarity} />
                      {attr.canon && (
                        <span className="rounded-[4px] border border-amethyst/60 bg-night/60 px-1.5 py-0 text-[9px] font-bold uppercase tracking-wider text-steel">
                          Kanon
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-gold">{attr.grimoireName}</p>
                  </div>
                  <div className="text-right text-[10px] leading-tight text-steel">
                    <p>Peluang roll <span className="font-semibold text-gold">{formatPct(attr.weight, ATTRIBUTE_WEIGHT_TOTAL)}</span></p>
                    <p>Kekuatan <span className="font-semibold text-silver">×{attr.powerMultiplier.toFixed(2)}</span></p>
                  </div>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-silver/90">{attr.style}</p>
                <p className="mt-1.5 text-[11px] leading-relaxed text-rose"><span className="font-semibold">Kuat: </span>{attr.strengths}</p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-blood"><span className="font-semibold">Lemah: </span>{attr.weaknesses}</p>
                <p className="mt-1.5 text-[11px] leading-relaxed text-steel">
                  Jurus: {attr.skills.map((s) => s.name).join(', ')} · Ultimate Lv 3: <span className="text-gold">{attr.ultimate.name}</span>
                </p>
              </div>
            </section>

            {/* Garis keturunan & trait */}
            <section className="panel p-4" aria-labelledby="sec-takdir">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <h2 id="sec-takdir" className="section-label">5 · Garis Keturunan &amp; Trait</h2>
                <button type="button" className="btn-soft !px-3 !py-1.5 !text-xs" onClick={() => setCodexTab('lineage')}>
                  <Icon name="clover" size={14} /> Lihat Peluang Garis Keturunan
                </button>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <div className="panel-soft flex items-start gap-3 px-3.5 py-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[6px] border border-gold/40 bg-gold/10 text-gold">
                    <Icon name="clover" size={17} />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-silver">Garis Keturunan · ???</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-steel">
                      Diundi secara rahasia saat takdir dimulai dari 34 garis: 29 keluarga (Ayunan, Silva, Yami, Novachrono,
                      Zogratis, dan lainnya) serta 5 garis generik. Sebagian keluarga memberi bonus statistik; satu garis
                      keturunan tersembunyi baru terungkap di tahap lanjut.
                    </p>
                  </div>
                </div>
                <div className="panel-soft flex items-start gap-3 px-3.5 py-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[6px] border border-gold/40 bg-gold/10 text-gold">
                    <Icon name="sparkles" size={17} />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-silver">Trait · {getNature(nature)?.name}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-steel">
                      Trait mengikuti sifat yang kamu pilih: {getNature(nature)?.effectText}. Pilihan sifat juga
                      memengaruhi tawaran pasukan nanti.
                    </p>
                  </div>
                </div>
              </div>
            </section>
          </div>

          {/* Aside: Putaran Takdir dan perkiraan statistik */}
          <aside className="space-y-4 lg:sticky lg:top-4">
            {legacy.lives > 0 && (
              <section className="panel-gold p-4" aria-labelledby="sec-warisan">
                <h2 id="sec-warisan" className="section-label !text-gold">Warisan · {legacy.lives} Kehidupan</h2>
                <p className="mt-1 text-[11px] leading-relaxed text-steel">{legacyBonusLabel(legacy)}</p>
                {(legacy.rebirths ?? 0) > 0 && (
                  <p className="mt-1 flex items-start gap-1 text-[11px] leading-relaxed text-gold">
                    <Icon name="sparkles" size={12} className="mt-0.5 shrink-0" /> {rebirthLabel(legacy)}
                  </p>
                )}
                {legacy.names.length > 0 && (
                  <p className="mt-1 truncate text-[10px] text-steel/80">Jejak: {legacy.names.join(' · ')}</p>
                )}
                <div className="mt-2 grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    className={inheritBonus ? 'btn-gold !px-2 !py-2 !text-[11px]' : 'btn-soft !px-2 !py-2 !text-[11px]'}
                    aria-pressed={inheritBonus}
                    onClick={() => {
                      play('click');
                      setInheritBonus(true);
                    }}
                  >
                    <Icon name="crown" size={13} /> Warisi bonus
                  </button>
                  <button
                    type="button"
                    className={!inheritBonus ? 'btn-gold !px-2 !py-2 !text-[11px]' : 'btn-soft !px-2 !py-2 !text-[11px]'}
                    aria-pressed={!inheritBonus}
                    onClick={() => {
                      play('click');
                      setInheritBonus(false);
                    }}
                  >
                    <Icon name="refresh" size={13} /> Tanpa bonus
                  </button>
                </div>
              </section>
            )}

            <section className="panel-gold p-4" aria-labelledby="sec-putaran">
              <h2 id="sec-putaran" className="section-label !text-gold">Upacara Takdir · sisa {ceremonySpins} putaran</h2>
              <p className="mt-1 text-[11px] leading-relaxed text-steel">
                Undi Grimoire, Sifat, dan Asal Keluarga ala spin BitGrimoire: kunci hasil bagus, putar sisanya.
                Putaran = 5 + jumlah rebirth.
              </p>
              <button
                type="button"
                className="btn-gold mt-2 w-full !py-2.5 !text-sm"
                disabled={ceremonySpins <= 0}
                onClick={() => {
                  play('click');
                  setCeremonyOpen(true);
                }}
                title="Buka layar Upacara Takdir"
              >
                <Icon name="sparkles" size={15} /> {ceremonySpins > 0 ? 'Buka Upacara Takdir' : 'Putaran habis'}
              </button>
            </section>

            <section className="panel p-4" aria-labelledby="sec-statistik">
              <h2 id="sec-statistik" className="section-label mb-2">Perkiraan Statistik Awal</h2>
              <StatsPanel stats={previewStats} compact />
              <p className="mt-2 text-[10px] leading-relaxed text-steel">
                Belum termasuk bonus garis keturunan yang diundi saat kamu menekan “Mulai Petualangan”.
              </p>
            </section>
          </aside>
        </div>
      </main>

      {/* Bilah aksi bawah */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t-2 border-amethyst/60 bg-abyss/95 safe-bottom">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center gap-3 px-4 pt-3 sm:px-6">
          <div className="min-w-0 flex-1">
            {(attempted || name.length > 0) && error ? (
              <p role="alert" className="flex items-center gap-2 text-sm font-semibold text-blood">
                <Icon name="alert" size={16} className="shrink-0" /> {error}
              </p>
            ) : (
              <p className="flex items-center gap-2 text-xs text-steel">
                <Icon name="info" size={14} className="shrink-0" />
                {error ? 'Isi nama 2–20 karakter untuk memulai.' : 'Semua pilihan siap. Periksa ringkasan, lalu mulai.'}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2 pb-0.5">
            <button type="button" className="btn-soft" onClick={onCancel}>
              Batal
            </button>
            <button type="button" className="btn-gold" onClick={onSubmit} disabled={Boolean(error)}>
              <Icon name="sparkles" size={16} /> Mulai Petualangan
            </button>
          </div>
        </div>
      </div>

      {codexTab && <CodexModal initialTab={codexTab} onClose={() => setCodexTab(null)} />}
      {oddsOpen && <OddsScreen onClose={() => setOddsOpen(false)} />}
    </div>
  );
}
