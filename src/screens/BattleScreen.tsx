import { useEffect, useState } from 'react';
import { findSkillDef, getAttribute, getEnemy, getLocation } from '../data';
import { STATUS_LABELS, critChancePercent } from '../game/combat';
import { getEffectiveness } from '../game/elements';
import { toRoman } from '../game/roman';
import { useGame } from '../state/GameContext';
import type { BattleAction, BattleLogEntry, Combatant, Side } from '../types/game';
import { PixelPortrait } from '../art/PixelPortrait';
import { PixelSprite } from '../art/PixelSprite';
import {
  battleBackgroundAsset,
  battleBackgroundKey,
  bossSpriteSprite,
  characterPortrait,
  characterSpriteSprite,
  effectElementFor,
  effectSprite,
  enemySpriteKey,
  monsterSpriteSprite,
  pixelAssetUrl,
  playerSpriteKey,
  statusIconKey,
  uiBarKey,
  weatherForBackground,
  weatherSprite as weatherSpriteAsset,
  type EffectType,
  type MonsterAnim,
  type SpriteAnim,
} from '../art/assets';
import { BattleField } from '../components/BattleField';
import { Icon, type IconName } from '../components/Icon';
import { AttributeIcon, PixelImage, UiIcon } from '../components/PixelIcon';
import { npcAppearance } from '../components/NpcPortrait';

const EFF_TEXT: Record<string, string> = {
  strong: 'Unggul ×1,3',
  weak: 'Lemah ×0,7',
  neutral: 'Netral ×1,0',
};

/** Jenis log yang punya padanan ikon pixel `icons/ui/`; sisanya tetap ikon glyph. */
const KIND_UI: Partial<Record<BattleLogEntry['kind'], 'attack' | 'skill' | 'ultimate' | 'defend'>> = {
  basic: 'attack',
  skill: 'skill',
  ultimate: 'ultimate',
  defend: 'defend',
};

const KIND_ICON: Record<BattleLogEntry['kind'], IconName> = {
  basic: 'swords',
  skill: 'sparkles',
  ultimate: 'bolt',
  defend: 'shield',
  flee: 'flag',
  info: 'info',
  end: 'star',
};

/** Bar HP pixel-art: bingkai & isi dari ui/bar (hp.png), warna gradien tetap sebagai fallback. */
function HpBar({ value, max }: { value: number; max: number }) {
  const ratio = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
  const color = ratio > 0.5 ? '#7ff0bd' : ratio > 0.22 ? '#f2c96b' : '#ef476f';
  const fill = uiBarKey('hp');
  return (
    <span
      className="relative block h-[14px] flex-1 overflow-hidden bg-black/80"
      style={{
        borderStyle: 'solid',
        borderWidth: 3,
        borderImage: `url(${pixelAssetUrl(uiBarKey('bingkai') ?? 'ui/bar/bingkai.png')}) 3 fill / 3px stretch`,
        imageRendering: 'pixelated',
      }}
    >
      <span className="absolute inset-0 block overflow-hidden">
        <span
          className="block h-full transition-[width] duration-300"
          style={{
            width: `${ratio * 100}%`,
            backgroundColor: color,
            backgroundImage: fill ? `url(${pixelAssetUrl(fill)})` : undefined,
            backgroundSize: '100% 100%',
            imageRendering: 'pixelated',
          }}
        />
      </span>
    </span>
  );
}

function ThinBar({ value, max, color }: { value: number; max: number; color: string }) {
  const ratio = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
  const fill = uiBarKey('mana');
  return (
    <span
      className="relative block h-[12px] flex-1 overflow-hidden bg-black/80"
      style={{
        borderStyle: 'solid',
        borderWidth: 2,
        borderImage: `url(${pixelAssetUrl(uiBarKey('bingkai') ?? 'ui/bar/bingkai.png')}) 3 fill / 2px stretch`,
        imageRendering: 'pixelated',
      }}
    >
      <span className="absolute inset-0 block overflow-hidden">
        <span
          className="block h-full"
          style={{
            width: `${ratio * 100}%`,
            backgroundColor: color,
            backgroundImage: fill ? `url(${pixelAssetUrl(fill)})` : undefined,
            backgroundSize: '100% 100%',
            imageRendering: 'pixelated',
          }}
        />
      </span>
    </span>
  );
}

/** Daftar status tempur aktif pada satu combatant (ikon icons/status/*.png). */
function StatusRow({ combatant }: { combatant: Combatant }) {
  const statuses = combatant.statuses ?? [];
  if (statuses.length === 0) return null;
  return (
    <div className="mt-1.5 flex flex-wrap gap-1" aria-label={`Status ${combatant.name}`}>
      {statuses.map((s) => (
        <span key={s.id} className="pixel-pill border-rose/50 bg-rose/10 text-rose" title={`${STATUS_LABELS[s.id]} · ${s.turns} giliran`}>
          <PixelImage
            assetKey={statusIconKey(s.id)}
            size={14}
            alt=""
            fallback={<Icon name="alert" size={10} />}
          />
          {STATUS_LABELS[s.id]} {s.turns}
        </span>
      ))}
    </div>
  );
}

/** Tombol jurus pada menu 2×2 ala Pokémon. */
function MoveButton({
  icon,
  label,
  sub,
  onClick,
  disabled = false,
  tone = 'mint',
}: {
  icon: 'swords' | 'sparkles' | 'shield' | 'bolt';
  label: string;
  sub: string;
  onClick: () => void;
  disabled?: boolean;
  tone?: 'mint' | 'gold' | 'blue';
}) {
  const tones: Record<string, string> = {
    mint: 'border-magenta/70 bg-[#0f221c] hover:bg-[#16352a] text-silver',
    gold: 'border-gold/70 bg-gold/10 hover:bg-gold/20 text-gold',
    blue: 'border-sky/70 bg-sky/10 hover:bg-sky/20 text-sky',
  };
  const uiIcon = ({ swords: 'attack', sparkles: 'skill', shield: 'defend', bolt: 'ultimate' } as const)[icon];
  return (
    <button
      type="button"
      className={`flex min-h-[52px] items-center gap-2 rounded-[3px] border-2 px-2.5 py-1.5 text-left transition-colors active:translate-y-px disabled:cursor-not-allowed disabled:opacity-40 ${tones[tone]}`}
      disabled={disabled}
      onClick={onClick}
    >
      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-[2px] border border-current/40 bg-black/30">
        <UiIcon name={uiIcon} size={18} fallbackIcon={icon} />
      </span>
      <span className="min-w-0 leading-tight">
        <span className="block truncate font-display text-[13px] font-bold uppercase tracking-wide">{label}</span>
        <span className="block truncate text-[10px] text-steel">{sub}</span>
      </span>
    </button>
  );
}

/** Layar duel 1v1 bergaya Pokémon: sprite lawan di kanan-atas, sprite pemain di kiri-bawah, kotak HP, kotak pesan, dan menu 4 gerakan. */
export function BattleScreen() {
  const { state, dispatch, play, settings } = useGame();
  const battle = state?.battle ?? null;
  const [menu, setMenu] = useState<'root' | 'skills'>('root');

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

  // Kembalikan menu ke pilihan utama setiap kali giliran berpindah.
  const queueHead = battle?.queue[0] ?? null;
  const round = battle?.round ?? 0;
  useEffect(() => {
    if (queueHead !== 'player') setMenu('root');
  }, [queueHead, round]);

  if (!state || state.phase !== 'battle' || !battle) return null;

  const { player, enemy } = battle;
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
  const lastLog = battle.log[battle.log.length - 1] ?? null;
  const logs = [...battle.log].reverse();

  const act = (action: BattleAction) => {
    setMenu('root');
    dispatch({ type: 'BATTLE_ACTION', action });
  };

  const lethal = battle.context === 'lethal-encounter';
  const safeMode = lethal && settings.deathRisk === 'safe';
  const resultTitle = lethal
    ? battle.status === 'won'
      ? 'Kemenangan!'
      : battle.status === 'fled'
        ? 'Mundur dari Pertarungan'
        : safeMode
          ? 'Pingsan'
          : 'Gugur'
    : battle.status === 'won'
      ? 'Kemenangan!'
      : battle.status === 'fled'
        ? 'Mundur dari Duel'
        : 'Duel Berakhir';
  const resultText = lethal
    ? battle.status === 'won'
      ? `${enemy.name} tumbang. Misi mematikan selesai dan hadiahnya menantimu.`
      : battle.status === 'fled'
        ? 'Kamu memilih mundur dengan hormat. AP tetap terpakai, tetapi nyawamu utuh.'
        : safeMode
          ? `Kamu dikalahkan ${enemy.name}, tetapi Mode Aman aktif: kamu hanya pingsan dan kehilangan sisa AP tahun ini.`
          : `Kamu dikalahkan ${enemy.name}. Nyawa ${player.name} berakhir di medan pertempuran — warisannya diteruskan ke generasi berikutnya.`
    : battle.status === 'won'
      ? 'Kael tidak mampu melanjutkan. Penonton bersorak, dan para kapten pasukan mencatat namamu.'
      : battle.status === 'fled'
        ? 'Kamu memilih mundur dengan hormat. Nilai duel kecil, tetapi nyawamu utuh.'
        : 'Kamu kalah kali ini. Damage yang kamu timpakan tetap dihargai sebagai keberanian.';
  const damageDealt = Math.max(0, enemy.maxHp - enemy.hp);

  const floatFor = (side: 'player' | 'enemy') => {
    if (!floatEvent || floatEvent.target !== side) return null;
    return (
      <div key={floatEvent.id} className="pointer-events-none absolute -top-6 left-1/2 z-20 -translate-x-1/2 text-center" aria-live="polite">
        <span className={`block animate-floatUp font-display text-[34px] font-bold leading-none text-shadow-glow ${floatEvent.crit ? 'text-gold' : 'text-rose'}`}>
          -{floatEvent.damage}
        </span>
        <span className="mt-0.5 flex flex-wrap justify-center gap-1">
          {floatEvent.crit && <span className="pixel-pill border-gold/70 bg-gold/20 text-gold">KRITIS</span>}
          {floatEvent.effectiveness === 'strong' && <span className="pixel-pill border-magenta/70 bg-magenta/15 text-rose">×1,3</span>}
          {floatEvent.effectiveness === 'weak' && <span className="pixel-pill border-blood/70 bg-blood/20 text-rose">×0,7</span>}
        </span>
      </div>
    );
  };

  const canUltimate = Boolean(ultimateDef) && !player.ultimateUsed && player.mana >= (ultimateDef?.manaCost ?? 0);
  const shakePlayer = Boolean(floatEvent && floatEvent.target === 'player' && lastEvent?.actor === 'enemy');
  const shakeEnemy = Boolean(floatEvent && floatEvent.target === 'enemy' && lastEvent?.actor === 'player');
  const enemyAttr = getAttribute(enemy.attribute);
  const playerAttr = getAttribute(player.attribute);
  const enemyLook = npcAppearance(enemy.name);

  // Tahap 10: sprite pixel-art orisinal (fallback ke PixelPortrait lama bila gambar gagal dimuat).
  const spriteAnim = (side: Side): SpriteAnim => {
    if (battle.status === 'won') return side === 'player' ? 'idle' : 'ko';
    if (battle.status === 'lost') return side === 'player' ? 'ko' : 'idle';
    if (battle.status === 'fled') return side === 'player' ? 'run' : 'idle';
    if (!lastEvent) return 'idle';
    if (lastEvent.actor === side) {
      if (lastEvent.kind === 'skill' || lastEvent.kind === 'ultimate') return 'cast';
      if (lastEvent.kind === 'basic') return 'attack';
      return 'idle';
    }
    if (lastEvent.target === side && (lastEvent.kind === 'basic' || lastEvent.kind === 'skill' || lastEvent.kind === 'ultimate')) {
      return 'hurt';
    }
    return 'idle';
  };
  const playerAnim = spriteAnim('player');
  const enemyAnim = spriteAnim('enemy');
  const playerSprite = characterSpriteSprite(playerSpriteKey(state.character), playerAnim);
  const enemySpriteRef = enemySpriteKey(battle.enemyDefId, enemy.name);
  const enemyIsCharacter = enemySpriteRef.kind === 'character';
  const monsterAnimFor = (a: SpriteAnim): MonsterAnim =>
    a === 'hurt' || a === 'ko' ? 'hurt' : a === 'attack' || a === 'cast' ? 'attack' : 'idle';
  const enemyCreatureAnim = monsterAnimFor(enemyAnim);
  const enemySprite = enemyIsCharacter
    ? characterSpriteSprite(enemySpriteRef.key, enemyAnim)
    : enemySpriteRef.kind === 'boss'
      ? bossSpriteSprite(enemySpriteRef.key, enemyCreatureAnim)
      : monsterSpriteSprite(enemySpriteRef.key, enemyCreatureAnim);
  const enemySpriteLoop = enemyIsCharacter ? enemyAnim === 'idle' : enemyCreatureAnim === 'idle';
  const enemySpriteScale = enemySpriteRef.kind === 'boss' ? 1 : 2;
  const locationDef = getLocation(state.world.locationId);
  const battleBgName = battleBackgroundKey(battle.context, locationDef?.kingdom, state.world.locationId);
  const battleBgKey = battleBackgroundAsset(battle.context, locationDef?.kingdom, state.world.locationId);
  const weatherKey = weatherForBackground(battleBgName);
  const weatherFx = weatherKey ? weatherSpriteAsset(weatherKey) : null;
  const playStamp = `${lastEvent?.id ?? 0}-${battle.status}-${battle.round}`;
  const fx = (() => {
    if (!lastEvent) return null;
    const actorSide = lastEvent.actor;
    if (!actorSide) return null;
    const actorAttr = actorSide === 'player' ? player.attribute : enemy.attribute;
    let type: EffectType | null = null;
    let target: Side = actorSide === 'player' ? 'enemy' : 'player';
    if (lastEvent.kind === 'basic') type = 'slash';
    else if (lastEvent.kind === 'skill') type = 'projectile';
    else if (lastEvent.kind === 'ultimate') type = 'impact';
    else if (lastEvent.kind === 'defend') {
      type = 'shield';
      target = actorSide;
    }
    if (!type) return null;
    const sprite = effectSprite(effectElementFor(actorAttr), type);
    return sprite ? { sprite, target, id: `${lastEvent.id}-${type}` } : null;
  })();

  return (
    <div className="space-y-3">
      {/* ===== Layar duel ala Pokémon ===== */}
      <section className="relative overflow-hidden rounded-[4px] border-2 border-magenta/70 bg-[#0b1a16]" aria-label={lethal ? 'Arena misi mematikan' : 'Arena duel ujian'}>
        <div className="relative flex min-h-[420px] flex-col sm:min-h-[460px]">
          <div className="absolute inset-0">
            <BattleField accent={enemyAccent} />
            {battleBgKey && (
              <img
                src={pixelAssetUrl(battleBgKey)}
                alt=""
                aria-hidden="true"
                draggable={false}
                className="absolute inset-0 h-full w-full object-cover"
                style={{ imageRendering: 'pixelated' }}
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
            )}
            {battleBgKey && weatherFx && !settings.reduceAnimations && (
              <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center overflow-hidden">
                <PixelSprite sprite={weatherFx} scale={2} loop playKey={`cuaca-${weatherKey}`} className="opacity-70" />
              </div>
            )}
          </div>

          {/* HUD atas: ikut alur agar chip yang terbungkus tidak menutupi kartu lawan */}
          <div className="relative z-10 flex flex-wrap items-center gap-1 p-2 sm:gap-1.5 sm:p-2.5">
            <span className={`chip !bg-night/90 ${lethal ? '!border-blood/70 !text-rose' : '!border-gold/60 !text-gold'}`}>
              <UiIcon name="quest" size={12} fallbackIcon={lethal ? 'skull' : 'swords'} /> {lethal ? 'Misi Mematikan' : 'Duel Ujian'}
            </span>
            {lethal && (
              <span className={`chip !bg-night/90 ${safeMode ? '!border-sky/60 !text-sky' : '!border-blood/70 !text-rose'}`}>
                <UiIcon name={safeMode ? 'defend' : 'attack'} size={12} fallbackIcon={safeMode ? 'shield' : 'alert'} /> {safeMode ? 'Mode Aman' : 'Risiko Kematian'}
              </span>
            )}
            <span className="chip !bg-night/90">
              <UiIcon name="time" size={12} fallbackIcon="clock" /> Ronde {toRoman(battle.round)}
            </span>
            <span
              className={`chip !bg-night/90 ${eff === 'strong' ? '!border-magenta/60 !text-rose' : eff === 'weak' ? '!border-blood/60 !text-rose' : ''}`}
            >
              <AttributeIcon id={player.attribute} size={14} /> vs <AttributeIcon id={enemy.attribute} size={14} /> · {EFF_TEXT[eff]}
            </span>
            <span className="chip ms-auto hidden !bg-night/90 sm:inline-flex">
              <Icon name="target" size={12} /> Peluang kritis ±{critChancePercent(player.luck)}%
            </span>
          </div>

          {/* ===== Lawan: kotak HP kiri-atas, sprite kanan-atas ===== */}
          <div className="relative z-10 flex items-start justify-between gap-2 px-2 sm:px-5">
            <div className="min-w-0 flex-1 rounded-[4px] border-2 border-gold/70 bg-night/95 px-2.5 py-2 shadow-[0_3px_0_0_rgba(0,0,0,0.55)] sm:max-w-[248px]">
              <div className="flex items-baseline justify-between gap-2">
                {enemyIsCharacter && (
                  <PixelImage
                    assetKey={characterPortrait(enemySpriteRef.key)}
                    size={30}
                    alt=""
                    className="shrink-0 rounded-[3px] border border-amethyst/50"
                    style={{ objectFit: 'contain' }}
                  />
                )}
                <span className="min-w-0 flex-1 truncate font-display text-[15px] font-bold text-silver">{enemy.name}</span>
                <span className="shrink-0 text-[10px] font-bold text-gold">Lv {enemy.level}</span>
              </div>
              <div className="mt-1.5 flex items-center gap-1.5">
                <span title="HP" className="inline-flex shrink-0 items-center">
                  <UiIcon name="hp" size={12} fallbackIcon="heart" />
                </span>
                <HpBar value={Math.max(0, enemy.hp)} max={enemy.maxHp} />
                <span className="w-[46px] text-right text-[10px] font-semibold tabular-nums text-steel sm:w-[58px]">
                  {Math.max(0, Math.ceil(enemy.hp))}/{enemy.maxHp}
                </span>
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1">
                <span className="pixel-pill border-amethyst bg-night/80 text-steel">
                  <AttributeIcon id={enemy.attribute} size={13} /> {enemyAttr.name}
                </span>
                {enemy.defending && (
                  <span className="pixel-pill border-sky/60 bg-sky/10 text-sky">
                    <PixelImage assetKey={statusIconKey('tahan-naik')} size={14} fallback={<Icon name="shield" size={10} />} /> Bertahan
                  </span>
                )}
              </div>
              <StatusRow combatant={enemy} />
            </div>

            <div className={`relative mt-0.5 w-[92px] shrink-0 sm:mt-1 sm:w-[150px] ${shakeEnemy ? 'anim-shake' : ''}`}>
              {floatFor('enemy')}
              <PixelPortrait appearance={enemyLook} attribute={enemy.attribute} variant="portrait" label={`${enemy.name} di arena`} />
              {enemySprite && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <PixelSprite
                    sprite={enemySprite}
                    scale={enemySpriteScale}
                    flip
                    loop={enemySpriteLoop}
                    playKey={`${enemySprite.key}-${enemyAnim}-${playStamp}`}
                    label={`Sprite ${enemy.name}`}
                  />
                </div>
              )}
              {fx && fx.target === 'enemy' && (
                <div key={fx.id} className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
                  <PixelSprite sprite={fx.sprite} scale={2} loop={false} playKey={fx.id} />
                </div>
              )}
            </div>
          </div>

          {/* Ruang kosong yang meregang agar lawan di atas dan pemain di bawah */}
          <div className="min-h-3 flex-1" aria-hidden="true" />

          {/* ===== Pemain: sprite kiri-bawah, kotak HP kanan-bawah ===== */}
          <div className="relative z-10 flex items-end justify-between gap-2 px-2 pb-2.5 sm:px-5 sm:pb-3">
            <div className={`relative w-[82px] shrink-0 sm:w-[128px] ${shakePlayer ? 'anim-shake' : ''}`}>
              {floatFor('player')}
              <PixelPortrait appearance={state.character.appearance} attribute={player.attribute} gender={state.character.gender} variant="full" label={`${player.name} di arena`} />
              {playerSprite && (
                <div className="pointer-events-none absolute inset-0 flex items-end justify-center pb-2">
                  <PixelSprite
                    sprite={playerSprite}
                    scale={2}
                    loop={playerAnim === 'idle'}
                    playKey={`${playerSprite.key}-${playerAnim}-${playStamp}`}
                    label={`Sprite ${player.name}`}
                  />
                </div>
              )}
              {fx && fx.target === 'player' && (
                <div key={fx.id} className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
                  <PixelSprite sprite={fx.sprite} scale={2} loop={false} playKey={fx.id} />
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1 rounded-[4px] border-2 border-magenta/70 bg-night/95 px-2.5 py-2 shadow-[0_3px_0_0_rgba(0,0,0,0.55)] sm:max-w-[266px]">
              <div className="flex items-baseline justify-between gap-2">
                <span className="truncate font-display text-[15px] font-bold text-silver">{player.name}</span>
                <span className="shrink-0 text-[10px] font-bold text-gold">Lv {player.level}</span>
              </div>
              <div className="mt-1.5 flex items-center gap-1.5">
                <span title="HP" className="inline-flex shrink-0 items-center">
                  <UiIcon name="hp" size={12} fallbackIcon="heart" />
                </span>
                <HpBar value={Math.max(0, player.hp)} max={player.maxHp} />
                <span className="w-[52px] text-right text-[10px] font-semibold tabular-nums text-steel sm:w-[64px]">
                  {Math.max(0, Math.ceil(player.hp))}/{player.maxHp}
                </span>
              </div>
              <div className="mt-1 flex items-center gap-1.5">
                <span title="Mana" className="inline-flex shrink-0 items-center">
                  <UiIcon name="mana" size={12} fallbackIcon="sparkles" />
                </span>
                <ThinBar value={player.mana} max={Math.max(1, player.maxMana)} color="#38c6e8" />
                <span className="w-[52px] text-right text-[10px] font-semibold tabular-nums text-sky sm:w-[64px]">
                  {player.mana}/{player.maxMana}
                </span>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-1">
                <span className="pixel-pill border-amethyst bg-night/80 text-steel">
                  <AttributeIcon id={player.attribute} size={13} /> {playerAttr.name}
                </span>
                {player.defending && (
                  <span className="pixel-pill border-sky/60 bg-sky/10 text-sky">
                    <PixelImage assetKey={statusIconKey('tahan-naik')} size={14} fallback={<Icon name="shield" size={10} />} /> Bertahan
                  </span>
                )}
                {canUltimate && (
                  <span className="pixel-pill border-gold/60 bg-gold/10 text-gold">
                    <PixelImage assetKey={statusIconKey('serang-naik')} size={14} fallback={<Icon name="bolt" size={10} />} /> Ultimate siap
                  </span>
                )}
                {player.ultimateUsed && <span className="pixel-pill border-amethyst bg-night/80 text-steel">Ultimate terpakai</span>}
              </div>
              <StatusRow combatant={player} />
            </div>
          </div>
        </div>

        {/* ===== Kotak pesan + menu gerakan ala Pokémon ===== */}
        <div className="grid border-t-2 border-magenta/70 bg-[#0b1512] sm:grid-cols-[minmax(0,1fr)_352px]">
          <div className="border-b-2 border-amethyst/70 p-3 sm:border-b-0 sm:border-e-2" aria-live="polite">
            <p className="flex items-start gap-1.5 text-[13px] font-semibold leading-relaxed text-silver">
              <span aria-hidden="true" className="text-gold">
                ▸
              </span>
              <span className="min-w-0">{lastLog ? lastLog.text : 'Layar duel telah siap.'}</span>
            </p>
            <p className="mt-1.5 text-[12px] text-steel">
              {ongoing
                ? myTurn
                  ? `Apa yang akan dilakukan ${player.name}?`
                  : `Menunggu giliran ${enemy.name}…`
                : lethal
                  ? 'Pertarungan selesai — lihat hasilnya pada banner di atas.'
                  : 'Duel selesai — lihat hasilnya pada banner di atas.'}
            </p>
          </div>

          <div className="p-2.5">
            {!ongoing ? (
              <p className="grid h-full min-h-[112px] place-items-center text-[12px] text-steel">
                {lethal ? 'Pertarungan telah berakhir.' : 'Duel telah berakhir.'}
              </p>
            ) : !myTurn ? (
              <p className="grid h-full min-h-[112px] place-items-center text-[12px] text-steel">Musuh sedang bergerak…</p>
            ) : menu === 'root' ? (
              <div>
                <div className="grid grid-cols-2 gap-1.5">
                  <MoveButton icon="swords" label="Serangan" sub="Tanpa mana · ×0,85" onClick={() => act({ type: 'basic' })} />
                  <MoveButton icon="sparkles" label="Jurus Sihir" sub={`${skills.length} jurus`} onClick={() => setMenu('skills')} />
                  <MoveButton icon="shield" label="Bertahan" sub="Damage −50%" tone="blue" onClick={() => act({ type: 'defend' })} />
                  <MoveButton
                    icon="bolt"
                    label="Ultimate"
                    sub={!ultimateDef ? 'Belum terbuka' : player.ultimateUsed ? 'Sudah dipakai' : player.mana < ultimateDef.manaCost ? 'Mana kurang' : 'Sekali per duel'}
                    tone="gold"
                    disabled={!canUltimate}
                    onClick={() => act({ type: 'ultimate' })}
                  />
                </div>
                {(battle.assists ?? []).length > 0 && (
                  <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                    {(battle.assists ?? []).map((assist) => (
                      <button
                        key={assist.id}
                        type="button"
                        className="choice-card !p-2.5 text-left"
                        disabled={assist.used}
                        title={assist.used ? 'Bantuan sudah dipakai' : `Bantuan ${assist.source === 'spirit' ? 'roh' : 'rekan'} · sekali per pertarungan`}
                        onClick={() => act({ type: 'assist', id: assist.id })}
                      >
                        <span className="block text-[11px] font-bold leading-tight text-gold">{assist.name}</span>
                        <span className="mt-0.5 block text-[10px] text-steel">
                          {assist.used ? 'Sudah dipakai' : assist.source === 'spirit' ? 'Roh · sekali pakai' : 'Rekan · sekali pakai'}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
                <button type="button" className="btn-danger mt-1.5 w-full !py-1.5 !text-[11px]" onClick={() => act({ type: 'flee' })}>
                  <UiIcon name="flee" size={13} fallbackIcon="flag" /> {lethal ? 'Kabur dari pertarungan' : 'Kabur dari duel'}
                </button>
              </div>
            ) : (
              <div>
                <div className="grid grid-cols-2 gap-1.5">
                  {skills.map((skill) => {
                    const enough = player.mana >= skill.manaCost;
                    return (
                      <button
                        key={skill.id}
                        type="button"
                        className="choice-card !p-2.5 text-left"
                        disabled={!enough}
                        title={skill.description}
                        onClick={() => act({ type: 'skill', skillId: skill.id })}
                      >
                        <span className="flex items-center justify-between gap-1">
                          <span className="truncate font-display text-[13px] font-bold uppercase tracking-wide text-silver">{skill.name}</span>
                          {!enough && <UiIcon name="lock" size={12} fallbackIcon="lock" className="shrink-0 text-rose" />}
                        </span>
                        <span className="mt-0.5 flex flex-wrap gap-1">
                          <span className="pixel-pill border-gold/60 bg-gold/10 text-gold">×{skill.power.toFixed(2)}</span>
                          <span className="pixel-pill border-sky/60 bg-sky/10 text-sky">{skill.manaCost} mana</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
                <button type="button" className="btn-soft mt-1.5 w-full !py-1.5 !text-[11px]" onClick={() => setMenu('root')}>
                  <Icon name="arrowLeft" size={12} /> Kembali
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Banner hasil */}
        {!ongoing && (
          <div className="anim-fade absolute inset-0 z-30 flex items-center justify-center bg-black/85 p-4">
            <div className="panel-gold anim-rise w-full max-w-md p-5 text-center">
              <span className="mx-auto grid h-14 w-14 place-items-center rounded-[4px] border-2 border-gold/60 bg-gold/15 text-gold">
                <Icon name={battle.status === 'won' ? 'star' : battle.status === 'fled' ? 'flag' : lethal && !safeMode ? 'skull' : 'shield'} size={26} />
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
                  dispatch({ type: 'BATTLE_FINISH', deathRisk: settings.deathRisk });
                }}
              >
                {lethal ? 'Lanjutkan' : 'Lihat Hasil Ujian'} <Icon name="arrowRight" size={17} />
              </button>
            </div>
          </div>
        )}
      </section>

      {/* ===== Catatan pertarungan & tips ===== */}
      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        <section className="panel p-3.5" aria-labelledby="battle-log-title">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h2 id="battle-log-title" className="section-label">
              Catatan Pertarungan
            </h2>
            <span className="text-[11px] text-steel">Mana pulih ±5% setiap awal giliran · Bertahan memotong damage setengah</span>
          </div>
          <ol className="max-h-[220px] space-y-1.5 overflow-y-auto pe-1" aria-live="polite">
            {logs.map((entry) => (
              <li
                key={entry.id}
                className={`rounded-[3px] border px-2.5 py-1.5 text-xs leading-relaxed ${
                  entry.kind === 'end'
                    ? 'border-gold/50 bg-gold/10 text-gold'
                    : entry.kind === 'ultimate'
                      ? 'border-magenta/50 bg-magenta/10 text-rose'
                      : entry.actor === 'player'
                        ? 'border-magenta/25 bg-magenta/5 text-silver'
                        : 'border-amethyst bg-night/50 text-silver/90'
                }`}
              >
                <span className="me-1.5 inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-steel">
                  {KIND_UI[entry.kind] ? (
                    <UiIcon name={KIND_UI[entry.kind]!} size={12} fallbackIcon={KIND_ICON[entry.kind]} />
                  ) : (
                    <Icon name={KIND_ICON[entry.kind]} size={11} />
                  )}{' '}
                  R{entry.round}
                </span>
                {entry.text}
                {entry.damage !== undefined && (
                  <span className="ms-1 whitespace-nowrap font-bold text-rose">
                    (-{entry.damage}
                    {entry.crit ? ' KRITIS' : ''}
                    {entry.effectiveness === 'strong' ? ' ×1,3' : entry.effectiveness === 'weak' ? ' ×0,7' : ''})
                  </span>
                )}
              </li>
            ))}
          </ol>
        </section>

        <section className="panel p-3.5" aria-labelledby="battle-tips-title">
          <h2 id="battle-tips-title" className="section-label mb-2">
            Info Duel
          </h2>
          <ul className="space-y-2 text-[11px] leading-relaxed text-steel">
            <li>
              <strong className="text-silver">Segitiga elemen:</strong> Api → Angin → Air → Api. Elemen unggul memberi ×1,3, elemah ×0,7.
            </li>
            <li>
              <strong className="text-silver">Mana</strong> mengisi ±5% tiap awal giliran. Jurus kuat butuh mana lebih besar.
            </li>
            <li>
              <strong className="text-silver">Bertahan</strong> memotong damage berikutnya setengah dan tetap memulihkan mana.
            </li>
            <li>
              <strong className="text-gold">Ultimate</strong> hanya sekali per duel dan butuh mana penuh.
            </li>
          </ul>
          {enemyDef?.hint && (
            <p className="mt-3 flex items-start gap-2 rounded-[3px] border border-gold/50 bg-gold/10 px-3 py-2 text-[11px] leading-relaxed text-gold">
              <Icon name="info" size={14} className="mt-0.5 shrink-0" /> {enemyDef.hint}
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
