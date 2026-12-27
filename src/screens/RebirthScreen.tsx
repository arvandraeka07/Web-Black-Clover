import { useMemo, useState } from 'react';
import { CLANS, RACES, RARITY_LABELS, TRAITS, TRAIT_WEIGHT_TOTAL, getClan, getRace, getTrait } from '../data';
import { formatEffectSummary } from '../game/progression';
import { legacyBonusLabel } from '../game/legacy';
import { applyRebirth, legacyTotalEffects, rebirthCount, rebirthLabel } from '../game/rebirth';
import { useGame } from '../state/GameContext';
import type { LegacyState } from '../types/game';
import { Icon, type IconName } from '../components/Icon';
import { Logo } from '../components/Logo';
import { RarityChip } from '../components/RarityChip';

const PILL_ON = 'border-gold bg-[#d9a62e]/20 text-gold';
const PILL_OFF = 'border-amethyst/45 bg-night/50 text-steel hover:border-amethyst hover:text-silver';

function formatTraitChance(weight: number): string {
  const value = TRAIT_WEIGHT_TOTAL > 0 ? (weight / TRAIT_WEIGHT_TOTAL) * 100 : 0;
  return `${value.toLocaleString('id-ID', { maximumFractionDigits: value < 1 ? 2 : 1 })}%`;
}

interface RollResult {
  traitId: string;
  legacy: LegacyState;
}

/** Layar Rebirth: pilih klan & ras, undi satu trait permanen, lalu lanjut membuat penerus. */
export function RebirthScreen() {
  const { state, dispatch, play, exitToHome } = useGame();
  const [clanId, setClanId] = useState<string | null>(() => state?.legacy.clanId ?? null);
  const [raceId, setRaceId] = useState<string | null>(() => state?.legacy.raceId ?? null);
  const [result, setResult] = useState<RollResult | null>(null);

  const legacy = state?.legacy;
  const existingTraitIds = useMemo(() => new Set(legacy?.traits ?? []), [legacy]);

  // Pratinjau total bonus bila klan & ras terpilih diterapkan di atas warisan lama.
  const previewLegacy = useMemo<LegacyState | null>(() => {
    if (!legacy) return null;
    return { ...legacy, clanId, raceId };
  }, [legacy, clanId, raceId]);

  const previewLines = useMemo(() => {
    if (!previewLegacy) return [];
    return formatEffectSummary(legacyTotalEffects(previewLegacy));
  }, [previewLegacy]);

  if (!state || !legacy) return null;

  const c = state.character;
  const nextNumber = rebirthCount(legacy) + 1;
  const selectedClan = clanId ? getClan(clanId) : undefined;
  const selectedRace = raceId ? getRace(raceId) : undefined;
  const rolledTrait = result ? getTrait(result.traitId) : undefined;
  const locked = result !== null;

  const chooseClan = (id: string) => {
    if (locked) return;
    play('click');
    setClanId(id);
  };

  const chooseRace = (id: string) => {
    if (locked) return;
    play('click');
    setRaceId(id);
  };

  const rollAndApply = () => {
    if (!clanId || !raceId || locked) return;
    play('confirm');
    // Hitung hasil yang sama persis dengan reducer (RNG sama) agar trait bisa langsung ditampilkan.
    const applied = applyRebirth(legacy, { clanId, raceId }, state.rngState);
    dispatch({ type: 'REBIRTH_APPLY', clanId, raceId });
    setResult({ traitId: applied.traitId, legacy: applied.legacy });
  };

  const proceed = () => {
    play('confirm');
    dispatch({ type: 'REBIRTH_CONFIRM' });
  };

  const skip = () => {
    play('click');
    dispatch({ type: 'REBIRTH_SKIP' });
  };

  const rebornLegacy = result?.legacy ?? null;

  return (
    <div className="relative min-h-screen">
      <main className="relative z-10 mx-auto w-full max-w-5xl px-4 pb-32 pt-4 sm:px-6">
        <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Logo size={34} />
            <span className="font-display text-xl leading-none text-gold">Kitab Takdirku</span>
          </div>
          <span className="chip !border-gold/60 !bg-gold/10 !text-gold">
            <Icon name="sparkles" size={12} /> Rebirth ke-{nextNumber}
          </span>
        </header>

        <section className="panel p-4 sm:p-5" aria-labelledby="judul-rebirth">
          <h1 id="judul-rebirth" className="font-display text-3xl leading-none text-gold sm:text-4xl">
            Rebirth Keluarga
          </h1>
          <p className="mt-1.5 text-xs leading-relaxed text-steel">
            {c.name} telah menutup kehidupannya. Sebelum {state.legacy.names.length > 0 ? 'meneruskan jejak keluarga' : 'memulai generasi baru'}{' '}
            pilih <span className="text-silver">1 klan</span> dan <span className="text-silver">1 ras</span>, lalu undi{' '}
            <span className="text-silver">1 trait permanen</span>. Bonusnya menumpuk di atas warisan lama, tanpa batas jumlah
            rebirth.
          </p>
          <div className="mt-3 rounded-xl border border-amethyst/40 bg-plum/40 px-3 py-2 text-[11px] leading-relaxed">
            <p className="text-steel">
              Warisan sekarang: <span className="font-semibold text-gold">{legacyBonusLabel(legacy)}</span>
            </p>
            {rebirthCount(legacy) > 0 && (
              <p className="mt-0.5 text-steel">
                Rebirth sebelumnya: <span className="text-silver">{rebirthLabel(legacy)}</span>
              </p>
            )}
          </div>
        </section>

        {result && rolledTrait && (
          <section className="panel-gold mt-4 p-4 sm:p-5" aria-labelledby="judul-trait" role="status">
            <p className="section-label !text-gold">Trait Permanen Terundi</p>
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <h2 id="judul-trait" className="font-display text-2xl leading-none text-gold">
                {rolledTrait.name}
              </h2>
              <RarityChip rarity={rolledTrait.rarity} />
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-silver">{rolledTrait.description}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {formatEffectSummary(rolledTrait.effects).map((line) => (
                <span key={line} className="chip !border-gold/60 !bg-gold/10 !text-gold">
                  {line}
                </span>
              ))}
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-steel">
              {selectedClan?.name ?? 'Klan'} · {selectedRace?.name ?? 'Ras'} · total rebirth{' '}
              {rebirthCount(result.legacy)}. Trait ini akan menumpuk bersama trait lain di generasi berikutnya.
            </p>
            {rebornLegacy && (
              <div className="mt-2 rounded-xl border border-gold/40 bg-night/50 px-3 py-2">
                <p className="text-[10px] font-bold uppercase tracking-wider text-steel">Total bonus generasi berikutnya</p>
                <div className="mt-1 flex flex-wrap gap-1">
                  {formatEffectSummary(legacyTotalEffects(rebornLegacy)).map((line) => (
                    <span key={line} className="chip !px-2 !py-0.5 !text-[10px]">
                      {line}
                    </span>
                  ))}
                </div>
              </div>
            )}
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <button type="button" className="btn-gold !px-4 !py-2.5 !text-sm" onClick={proceed}>
                <Icon name="check" size={15} /> Lanjut Membuat Karakter
              </button>
              <button
                type="button"
                className="btn-soft !px-4 !py-2.5 !text-sm"
                onClick={() => {
                  play('cancel');
                  exitToHome();
                }}
              >
                <Icon name="home" size={15} /> Beranda
              </button>
            </div>
          </section>
        )}

        {/* Pilih klan */}
        <section className="mt-4" aria-labelledby="judul-klan">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h2 id="judul-klan" className="section-label">
              1. Pilih Klan
            </h2>
            <span className="text-[10px] text-steel">{selectedClan ? selectedClan.gelar : 'Belum dipilih'}</span>
          </div>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3" role="group" aria-label="Pilih klan">
            {CLANS.map((clan) => {
              const active = clanId === clan.id;
              return (
                <button
                  key={clan.id}
                  type="button"
                  aria-pressed={active}
                  disabled={locked}
                  className={`flex h-full flex-col items-start gap-1 rounded-[10px] border p-3 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                    active ? PILL_ON : PILL_OFF
                  }`}
                  onClick={() => chooseClan(clan.id)}
                >
                  <span className="flex w-full items-center gap-2">
                    <span
                      className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-white/10"
                      style={{ backgroundColor: `${clan.warna}33`, color: clan.warna }}
                    >
                      <Icon name={clan.ikon as IconName} size={16} />
                    </span>
                    <span className="min-w-0">
                      <span className={`block truncate text-sm font-semibold ${active ? 'text-gold' : 'text-silver'}`}>
                        {clan.name}
                      </span>
                      <span className="block truncate text-[10px] text-steel">{clan.gelar}</span>
                    </span>
                  </span>
                  <span className="text-[11px] leading-relaxed text-steel">{clan.description}</span>
                  <span className="mt-auto flex flex-wrap gap-1 pt-1">
                    {formatEffectSummary(clan.effects).map((line) => (
                      <span key={line} className="chip !px-2 !py-0.5 !text-[10px]">
                        {line}
                      </span>
                    ))}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Pilih ras */}
        <section className="mt-4" aria-labelledby="judul-ras">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h2 id="judul-ras" className="section-label">
              2. Pilih Ras
            </h2>
            <span className="text-[10px] text-steel">{selectedRace ? selectedRace.name : 'Belum dipilih'}</span>
          </div>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3" role="group" aria-label="Pilih ras">
            {RACES.map((race) => {
              const active = raceId === race.id;
              return (
                <button
                  key={race.id}
                  type="button"
                  aria-pressed={active}
                  disabled={locked}
                  className={`flex h-full flex-col items-start gap-1 rounded-[10px] border p-3 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                    active ? PILL_ON : PILL_OFF
                  }`}
                  onClick={() => chooseRace(race.id)}
                >
                  <span className="flex w-full items-center gap-2">
                    <span
                      className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-white/10"
                      style={{ backgroundColor: `${race.warna}33`, color: race.warna }}
                    >
                      <Icon name={race.ikon as IconName} size={16} />
                    </span>
                    <span className={`min-w-0 truncate text-sm font-semibold ${active ? 'text-gold' : 'text-silver'}`}>
                      {race.name}
                    </span>
                  </span>
                  <span className="text-[11px] leading-relaxed text-steel">{race.description}</span>
                  <span className="mt-auto flex flex-wrap gap-1 pt-1">
                    {formatEffectSummary(race.effects).map((line) => (
                      <span key={line} className="chip !px-2 !py-0.5 !text-[10px]">
                        {line}
                      </span>
                    ))}
                    {race.penalti &&
                      formatEffectSummary(race.penalti).map((line) => (
                        <span
                          key={line}
                          className="chip !border-blood/60 !bg-blood/15 !px-2 !py-0.5 !text-[10px] !text-rose"
                        >
                          {line}
                        </span>
                      ))}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Pratinjau + trait pool */}
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <section className="panel p-4" aria-labelledby="judul-pratinjau">
            <h2 id="judul-pratinjau" className="section-label mb-2">
              Pratinjau Bonus Generasi Berikutnya
            </h2>
            {!clanId || !raceId ? (
              <p className="text-[11px] leading-relaxed text-steel">
                Pilih satu klan dan satu ras untuk melihat total bonus warisan + klan + ras + trait yang sudah terkumpul.
              </p>
            ) : (
              <>
                <div className="flex flex-wrap gap-1.5">
                  {previewLines.map((line) => (
                    <span key={line} className="chip !border-gold/50 !bg-gold/10 !text-gold">
                      {line}
                    </span>
                  ))}
                </div>
                <p className="mt-2 text-[11px] leading-relaxed text-steel">
                  {selectedClan?.name} + {selectedRace?.name} ditambahkan ke bonus warisan lama (+6 HP, +3 Mana per generasi,
                  pangkat tertinggi, warisan anak). Klan/ras pilihan sebelumnya diganti; trait yang sudah dimiliki tetap
                  menumpuk.
                </p>
              </>
            )}
          </section>

          <section className="panel p-4" aria-labelledby="judul-kolam-trait">
            <h2 id="judul-kolam-trait" className="section-label mb-2">
              Kolam Trait ({TRAITS.length})
            </h2>
            <ul className="space-y-1">
              {TRAITS.map((trait) => {
                const owned = existingTraitIds.has(trait.id);
                return (
                  <li key={trait.id} className="stat-tile flex items-center justify-between gap-2 !px-2.5 !py-1.5">
                    <span className="flex min-w-0 items-center gap-1.5">
                      <span className={`truncate text-xs font-semibold ${owned ? 'text-steel line-through' : 'text-silver'}`}>
                        {trait.name}
                      </span>
                      <RarityChip rarity={trait.rarity} className="!px-1.5 !py-0 !text-[9px]" />
                      {owned && <span className="text-[9px] text-steel">(dimiliki)</span>}
                    </span>
                    <span className="shrink-0 text-[10px] tabular-nums text-steel">{formatTraitChance(trait.weight)}</span>
                  </li>
                );
              })}
            </ul>
            <p className="mt-2 text-[10px] leading-relaxed text-steel">
              Trait yang belum dimiliki punya peluang lebih besar untuk terundi; bila semua sudah dimiliki, undian boleh
              mengulang dan bonusnya menumpuk.
            </p>
          </section>
        </div>

        {/* Aksi */}
        {!result && (
          <section className="panel-gold mt-4 p-4" aria-labelledby="judul-aksi-rebirth">
            <h2 id="judul-aksi-rebirth" className="section-label !text-gold mb-2">
              3. Undi Trait & Lanjutkan
            </h2>
            <div className="flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                className="btn-gold !px-4 !py-2.5 !text-sm"
                disabled={!clanId || !raceId}
                onClick={rollAndApply}
              >
                <Icon name="sparkles" size={15} /> Undi Trait Permanen
              </button>
              <button type="button" className="btn-soft !px-4 !py-2.5 !text-sm" onClick={skip}>
                <Icon name="arrowRight" size={15} /> Lewati Rebirth
              </button>
            </div>
            {(!clanId || !raceId) && (
              <p className="mt-2 text-[10px] leading-relaxed text-steel">
                Pilih klan dan ras terlebih dahulu. Bila ingin melewati Rebirth, kamu tetap membawa bonus warisan lama.
              </p>
            )}
            <p className="mt-2 text-[10px] leading-relaxed text-steel">{RARITY_LABELS.langka} — trait langka ke atas lebih
              jarang terundi. Trait bersifat permanen: tidak bisa dibatalkan setelah terundi.
            </p>
          </section>
        )}
      </main>
    </div>
  );
}
