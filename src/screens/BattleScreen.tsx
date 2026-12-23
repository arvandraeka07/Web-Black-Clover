import { useEffect, type ReactNode } from 'react';
import { findSkillDef, getAttribute, getEnemy } from '../data';
import { critChancePercent } from '../game/combat';
import { getEffectiveness } from '../game/elements';
import { toRoman } from '../game/roman';
import { useGame } from '../state/GameContext';
import type { BattleAction, BattleLogEntry, Combatant } from '../types/game';
import { StatBar } from '../components/Bars';
import { Icon, attributeIcon } from '../components/Icon';
import { NpcPortrait } from '../components/NpcPortrait';
import { PixelAvatar } from '../components/PixelAvatar';
import { SceneBackground } from '../components/SceneBackground';

const EFF_TEXT: Record<string, string> = {
  strong: 'Unggul ×1,3',
  weak: 'Lemah ×0,7',
  neutral: 'Netral ×1,0',
};

const KIND_ICON: Record<BattleLogEntry['kind'], 'swords' | 'sparkles' | 'bolt' | 'shield' | 'flag' | 'info' | 'star'> = {
  basic: 'swords',
  skill: 'sparkles',
  ultimate: 'bolt',
  defend: 'shield',
  flee: 'flag',
  info: 'info',
  end: 'star',
};

function FighterPanel({
  side,
  combatant,
  accent,
  avatar,
  shaking,
  flash,
}: {
  side: 'player' | 'enemy';
  combatant: Combatant;
  accent: string;
  avatar: ReactNode;
  shaking: boolean;
  flash: BattleLogEntry | null;
}) {
  const attr = getAttribute(combatant.attribute);
  const showFloat = flash && flash.target === side && flash.damage !== undefined;
  return (
    <div className={`relative flex min-w-0 flex-1 flex-col ${side === 'enemy' ? 'items-end text-right' : 'items-start text-left'} ${shaking ? 'anim-shake' : ''}`}>
      {/* Angka damage melayang */}
      {showFloat && (
        <div key={flash.id} className="pointer-events-none absolute -top-5 left-1/2 z-20 -translate-x-1/2 text-center" aria-live="polite">
          <span className={`block animate-floatUp font-display text-4xl leading-none text-shadow-glow ${flash.crit ? 'text-gold' : 'text-rose'}`}>
            -{flash.damage}
          </span>
          <span className="mt-0.5 flex flex-wrap justify-center gap-1">
            {flash.crit && <span className="chip !border-gold/70 !bg-gold/20 !px-1.5 !py-0 !text-[10px] !text-gold">KRITIS ×1,5</span>}
            {flash.effectiveness === 'strong' && <span className="chip !border-[#5fe0a0]/70 !bg-[#5fe0a0]/15 !px-1.5 !py-0 !text-[10px] !text-[#a9f0cf]">×1,3</span>}
            {flash.effectiveness === 'weak' && <span className="chip !border-blood/70 !bg-blood/20 !px-1.5 !py-0 !text-[10px] !text-rose">×0,7</span>}
          </span>
        </div>
      )}

      {/* Kartu nama tempur */}
      <div className="w-full max-w-[260px] rounded-xl border border-amethyst/60 bg-night/85 p-2.5 backdrop-blur-sm" style={{ borderColor: `${accent}66` }}>
        <div className="flex items-center gap-2">
          {side === 'player' ? (
            <>
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-gradient-to-br text-white" style={{ backgroundColor: accent }}>
                <Icon name={attributeIcon(combatant.attribute)} size={16} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-silver">{combatant.name}</p>
                <p className="text-[10px] text-steel">{attr.name} · Lv {combatant.level}</p>
              </div>
            </>
          ) : (
            <>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-silver">{combatant.name}</p>
                <p className="text-[10px] text-steel">{attr.name} · Lv {combatant.level}</p>
              </div>
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-gradient-to-br text-white" style={{ backgroundColor: accent }}>
                <Icon name={attributeIcon(combatant.attribute)} size={16} />
              </span>
            </>
          )}
        </div>
        <div className="mt-2 space-y-1.5">
          <StatBar label="HP" value={Math.max(0, combatant.hp)} max={combatant.maxHp} tone={side === 'player' ? 'hp' : 'enemyHp'} size="sm" icon="heart" />
          <StatBar label="Mana" value={combatant.mana} max={combatant.maxMana} tone="mana" size="sm" icon="sparkles" />
        </div>
        <div className="mt-1.5 flex flex-wrap gap-1">
          {combatant.defending && <span className="chip !border-[#7fd0ff]/50 !bg-[#7fd0ff]/10 !px-2 !py-0 !text-[10px] !text-[#bfe6ff]"><Icon name="shield" size={10} /> Bertahan</span>}
          {combatant.ultimateUsed && <span className="chip !px-2 !py-0 !text-[10px]">Ultimate terpakai</span>}
        </div>
      </div>

      {/* Avatar tempur */}
      <div className="relative mt-3">
        {avatar}
        <span className="absolute -bottom-1 left-1/2 h-3 w-24 -translate-x-1/2 rounded-full bg-black/60 blur-md" aria-hidden="true" />
      </div>
    </div>
  );
}

/** Duel ujian 1v1 bergaya arena RPG: giliran, jurus, ultimate, log, dan efek damage. */
export function BattleScreen() {
  const { state, dispatch, play } = useGame();
  const battle = state?.battle ?? null;

  // Efek suara mengikuti peristiwa pertarungan terakhir.
  const lastEvent = battle?.lastEvent ?? null;
  const lastId = lastEvent?.id ?? 0;
  useEffect(() => {
    if (!lastEvent) return;
    if (lastEvent.kind === 'skill' || lastEvent.kind === 'ultimate') play('magic');
    else if (lastEvent.kind === 'basic' || lastEvent.kind === 'defend') play('hit');
    else if (lastEvent.kind === 'end') {
      if (battle?.status === 'won') play('victory');
      else if (battle?.status === 'lost') play('defeat');
      else if (battle?.status === 'fled') play('cancel');
    }
    // Hanya bereaksi saat id peristiwa berubah.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastId]);

  if (!state || state.phase !== 'battle' || !battle) return null;

  const { player, enemy } = battle;
  const playerAccent = getAttribute(player.attribute).color;
  const enemyAccent = getAttribute(enemy.attribute).color;
  const enemyDef = getEnemy(battle.enemyDefId);
  const ongoing = battle.status === 'ongoing';
  const myTurn = ongoing && battle.queue[0] === 'player';
  const eff = getEffectiveness(player.attribute, enemy.attribute);
  const skills = player.skillIds.flatMap((id) => {
    const def = findSkillDef(player.attribute, id);
    return def ? [def] : [];
  });
  const ultimateDef = player.ultimateId ? findSkillDef(player.attribute, player.ultimateId) : undefined;
  const floatEvent = lastEvent && lastEvent.damage !== undefined ? lastEvent : null;

  const act = (action: BattleAction) => dispatch({ type: 'BATTLE_ACTION', action });

  const resultTitle = battle.status === 'won' ? 'Kemenangan!' : battle.status === 'fled' ? 'Mundur dari Duel' : 'Duel Berakhir';
  const resultText =
    battle.status === 'won'
      ? 'Kael tidak mampu melanjutkan. Penonton bersorak, dan para kapten pasukan mencatat namamu.'
      : battle.status === 'fled'
        ? 'Kamu memilih mundur dengan hormat. Nilai duel kecil, tetapi nyawamu utuh.'
        : 'Kamu kalah kali ini. Damage yang kamu timpakan tetap dihargai sebagai keberanian.';
  const damageDealt = Math.max(0, enemy.maxHp - enemy.hp);

  return (
    <div className="space-y-3">
      {/* Arena */}
      <section className="relative overflow-hidden rounded-2xl border border-amethyst/60" aria-label="Arena duel ujian">
        <div className="relative min-h-[430px] sm:min-h-[460px]">
          <SceneBackground variant="arena" accent={enemyAccent} />
          <div className="relative z-10 flex h-full min-h-[430px] flex-col sm:min-h-[460px]">
            {/* Bar atas arena */}
            <div className="flex flex-wrap items-center gap-2 px-4 pt-3">
              <span className="chip !border-gold/50 !bg-night/70 !text-gold"><Icon name="swords" size={12} /> Duel Ujian</span>
              <span className="chip !bg-night/70">Ronde {toRoman(battle.round)}</span>
              <span className={`chip !bg-night/70 ${eff === 'strong' ? '!border-[#5fe0a0]/60 !text-[#a9f0cf]' : eff === 'weak' ? '!border-blood/60 !text-rose' : ''}`}>
                <Icon name={attributeIcon(player.attribute)} size={12} /> vs <Icon name={attributeIcon(enemy.attribute)} size={12} /> · {EFF_TEXT[eff]}
              </span>
              <span className="chip ms-auto hidden !bg-night/70 sm:inline-flex">
                <Icon name="target" size={12} /> Peluang kritis ±{critChancePercent(player.luck)}%
              </span>
            </div>

            {/* Urutan giliran */}
            <div className="flex flex-wrap items-center gap-1.5 px-4 pt-2.5" aria-label="Urutan giliran ronde ini">
              <span className="text-[10px] font-bold uppercase tracking-wider text-steel">Giliran</span>
              {battle.queue.map((side, i) => (
                <span
                  key={`${side}-${i}`}
                  className={`chip !px-2 !py-0.5 !text-[10px] ${
                    i === 0 ? '!border-gold/70 !bg-gold/15 !text-gold' : '!bg-night/70 !text-steel'
                  }`}
                >
                  {i === 0 && <Icon name="play" size={10} />}
                  {side === 'player' ? player.name : enemy.name}
                </span>
              ))}
            </div>

            {/* Petarung */}
            <div className="flex flex-1 items-end justify-between gap-2 px-4 pb-6 pt-10 sm:gap-6 sm:px-8">
              <FighterPanel
                side="player"
                combatant={player}
                accent={playerAccent}
                shaking={Boolean(floatEvent && floatEvent.target === 'player' && lastEvent?.actor === 'enemy')}
                flash={floatEvent}
                avatar={<PixelAvatar appearance={state.character.appearance} size={130} accent={playerAccent} className="rounded-3xl drop-shadow-[0_18px_24px_rgba(0,0,0,0.75)]" />}
              />

              <div className="mb-10 hidden shrink-0 flex-col items-center gap-1 sm:flex" aria-hidden="true">
                <span className="grid h-12 w-12 place-items-center rounded-full border border-gold/50 bg-night/80 font-display text-xl text-gold shadow-goldglow">VS</span>
                <span className="text-[10px] uppercase tracking-[0.25em] text-steel">Ronde {toRoman(battle.round)}</span>
              </div>

              <FighterPanel
                side="enemy"
                combatant={enemy}
                accent={enemyAccent}
                shaking={Boolean(floatEvent && floatEvent.target === 'enemy' && lastEvent?.actor === 'player')}
                flash={floatEvent}
                avatar={<NpcPortrait name={enemy.name} size={130} accent={enemyAccent} className="rounded-3xl drop-shadow-[0_18px_24px_rgba(0,0,0,0.75)]" />}
              />
            </div>
          </div>
        </div>

        {/* Banner hasil */}
        {!ongoing && (
          <div className="anim-fade absolute inset-0 z-30 flex items-center justify-center bg-night/80 p-4 backdrop-blur-sm">
            <div className="panel-gold anim-rise w-full max-w-md p-5 text-center">
              <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-gold/50 bg-gold/15 text-gold">
                <Icon name={battle.status === 'won' ? 'star' : battle.status === 'fled' ? 'flag' : 'shield'} size={26} />
              </span>
              <h2 className="mt-3 font-display text-4xl leading-none text-gold text-shadow-gold">{resultTitle}</h2>
              <p className="mt-2 text-sm leading-relaxed text-silver">{resultText}</p>
              <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                <div className="stat-tile">
                  <p className="text-[10px] uppercase tracking-wider text-steel">Ronde</p>
                  <p className="font-display text-2xl text-silver">{battle.round}</p>
                </div>
                <div className="stat-tile">
                  <p className="text-[10px] uppercase tracking-wider text-steel">Damage</p>
                  <p className="font-display text-2xl text-silver">{damageDealt}</p>
                </div>
                <div className="stat-tile">
                  <p className="text-[10px] uppercase tracking-wider text-steel">Sisa HP</p>
                  <p className="font-display text-2xl text-silver">{Math.max(0, player.hp)}</p>
                </div>
              </div>
              <button
                type="button"
                className="btn-gold mt-4 w-full !py-3"
                onClick={() => {
                  play('confirm');
                  dispatch({ type: 'BATTLE_FINISH' });
                }}
              >
                Lihat Hasil Ujian <Icon name="arrowRight" size={17} />
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Aksi + log */}
      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        <section className="panel p-3.5" aria-labelledby="battle-actions-title">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <h2 id="battle-actions-title" className="section-label">
              {ongoing ? (myTurn ? `Giliran ${player.name}` : 'Menunggu giliran musuh…') : 'Duel selesai'}
            </h2>
            <span className="text-[11px] text-steel">Mana pulih ±5% setiap awal giliran · Bertahan memotong damage setengah</span>
          </div>

          {myTurn ? (
            <div className="space-y-3">
              <div>
                <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-steel">Jurus Sihir</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {skills.map((skill) => {
                    const enough = player.mana >= skill.manaCost;
                    return (
                      <button
                        key={skill.id}
                        type="button"
                        className="choice-card group !p-3"
                        disabled={!enough}
                        title={skill.description}
                        onClick={() => act({ type: 'skill', skillId: skill.id })}
                      >
                        <span className="flex items-center gap-2.5">
                          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-amethyst/60 bg-night/60 text-gold">
                            <Icon name={attributeIcon(player.attribute)} size={17} />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-bold text-silver group-hover:text-white">{skill.name}</span>
                            <span className="mt-0.5 block text-[11px] text-steel">
                              Kekuatan ×{skill.power.toFixed(2)} · Mana {skill.manaCost}
                            </span>
                          </span>
                          {!enough && <Icon name="lock" size={14} className="shrink-0 text-rose" />}
                        </span>
                      </button>
                    );
                  })}
                  {ultimateDef && (
                    <button
                      type="button"
                      className={`choice-card group !p-3 sm:col-span-2 ${player.ultimateUsed || player.mana < ultimateDef.manaCost ? '' : '!border-gold/60 !bg-gold/10'}`}
                      disabled={player.ultimateUsed || player.mana < ultimateDef.manaCost}
                      title={ultimateDef.description}
                      onClick={() => act({ type: 'ultimate' })}
                    >
                      <span className="flex items-center gap-2.5">
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-gold/50 bg-gold/15 text-gold">
                          <Icon name="bolt" size={17} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-center gap-2">
                            <span className="truncate text-sm font-bold text-gold">{ultimateDef.name}</span>
                            <span className="chip !border-gold/50 !px-2 !py-0 !text-[10px] !text-gold">ULTIMATE</span>
                          </span>
                          <span className="mt-0.5 block text-[11px] text-steel">
                            Kekuatan ×{ultimateDef.power.toFixed(2)} · Mana {ultimateDef.manaCost} · Sekali per duel
                            {player.ultimateUsed ? ' · sudah dipakai' : player.mana < ultimateDef.manaCost ? ' · mana kurang' : ''}
                          </span>
                        </span>
                      </span>
                    </button>
                  )}
                </div>
              </div>

              <div>
                <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-steel">Aksi Dasar</p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  <button type="button" className="btn-ghost !justify-start !px-3 !py-2.5" onClick={() => act({ type: 'basic' })}>
                    <Icon name="swords" size={16} className="text-gold" />
                    <span className="text-left leading-tight">
                      <span className="block text-xs font-bold">Serangan Dasar</span>
                      <span className="block text-[10px] font-medium text-steel">Tanpa mana · ×0,85</span>
                    </span>
                  </button>
                  <button type="button" className="btn-ghost !justify-start !px-3 !py-2.5" onClick={() => act({ type: 'defend' })}>
                    <Icon name="shield" size={16} className="text-[#7fd0ff]" />
                    <span className="text-left leading-tight">
                      <span className="block text-xs font-bold">Bertahan</span>
                      <span className="block text-[10px] font-medium text-steel">Damage masuk −50%</span>
                    </span>
                  </button>
                  <button type="button" className="btn-danger col-span-2 !justify-start !px-3 !py-2.5 sm:col-span-1" onClick={() => act({ type: 'flee' })}>
                    <Icon name="flag" size={16} />
                    <span className="text-left leading-tight">
                      <span className="block text-xs font-bold">Kabur</span>
                      <span className="block text-[10px] font-medium opacity-80">Nilai duel rendah</span>
                    </span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <p className="text-sm text-steel">
              {ongoing
                ? 'Musuh sedang bergerak. Bila pesan ini menetap, muat ulang simpanan otomatis.'
                : 'Gulir ke atas untuk melihat banner hasil duel, lalu tekan “Lihat Hasil Ujian”.'}
            </p>
          )}

          {enemyDef?.hint && (
            <p className="mt-3 flex items-start gap-2 rounded-xl border border-amethyst/40 bg-night/50 px-3 py-2 text-[11px] leading-relaxed text-steel">
              <Icon name="info" size={14} className="mt-0.5 shrink-0 text-gold" /> {enemyDef.hint}
            </p>
          )}
        </section>

        <section className="panel flex max-h-[420px] min-h-[200px] flex-col p-3.5" aria-labelledby="battle-log-title">
          <h2 id="battle-log-title" className="section-label mb-2">Catatan Pertarungan</h2>
          <ol className="min-h-0 flex-1 space-y-1.5 overflow-y-auto pe-1" aria-live="polite">
            {[...battle.log].reverse().map((entry) => (
              <li
                key={entry.id}
                className={`rounded-lg border px-2.5 py-1.5 text-xs leading-relaxed ${
                  entry.kind === 'end'
                    ? 'border-gold/50 bg-gold/10 text-gold'
                    : entry.kind === 'ultimate'
                      ? 'border-magenta/50 bg-magenta/10 text-rose'
                      : entry.actor === 'player'
                        ? 'border-[#5fe0a0]/25 bg-[#5fe0a0]/5 text-silver'
                        : 'border-amethyst/40 bg-night/50 text-silver/90'
                }`}
              >
                <span className="me-1.5 inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-steel">
                  <Icon name={KIND_ICON[entry.kind]} size={11} /> R{entry.round}
                </span>
                {entry.text}
                {entry.damage !== undefined && (
                  <span className="ms-1 whitespace-nowrap font-bold text-rose">
                    (-{entry.damage}{entry.crit ? ' KRITIS' : ''}{entry.effectiveness === 'strong' ? ' ×1,3' : entry.effectiveness === 'weak' ? ' ×0,7' : ''})
                  </span>
                )}
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  );
}
