import { useState } from 'react';
import { CANON_CHARACTERS, getCanonCharacter } from '../data';
import {
  CANON_AP_COST,
  CANON_ATTITUDE_LABELS,
  canonAttitude,
  canonDialogEntry,
  canonGreeting,
  canonLockReason,
  canonRelationOf,
  canonScheduleLabel,
  choiceLockReason,
  describeCanonEffects,
  resolveCanonChoice,
} from '../game/canon';
import { useGame } from '../state/GameContext';
import type { CanonAttitude, CanonCharacterDef, CanonRelation } from '../types/game';
import { Icon } from './Icon';
import { CaptainPortrait, NpcPortraitImage } from './PixelIcon';
import { PixelSprite } from '../art/PixelSprite';
import { canonNpcRole, captainSlugFor, npcIdleSprite, type NpcRole } from '../art/assets';
import { Modal } from './Modal';
import { RomanceSection } from './RomanceSection';
import {
  BOND_AP_COST,
  BOND_MAX_SESSIONS,
  activeChemistry,
  bondLockReason,
  bondOf,
  bondTier,
  describeRelationshipBonus,
  displayNameFor,
  relationshipBonus,
  relationshipProgress,
  squadMembers,
} from '../game/relationships';

export interface RelationshipsPanelProps {
  onClose: () => void;
  inline?: boolean;
}

const REL_LABELS: Record<string, string> = {
  keluarga: 'Keluarga',
  warga: 'Warga Desa',
  asta: 'Asta',
  yuno: 'Yuno',
  kael: 'Kael',
  yami: 'Yami Sukehiro',
  kapten: 'Para Kapten',
  teman: 'Teman',
};

const ATTITUDE_TINT: Record<CanonAttitude, string> = {
  suka: 'border-magenta/50 bg-magenta/10 text-rose',
  netral: 'border-amethyst/50 bg-night/60 text-steel',
  'tidak-suka': 'border-blood/60 bg-blood/10 text-blood',
};

interface ChoiceResult {
  balasan: string;
  effects: string[];
  affinity: number;
  trust: number;
  next: string | null;
}

interface DialogState {
  characterId: string;
  nodeId: string;
  /** Relasi terbaru selama percakapan (tidak menunggu state global). */
  rel: CanonRelation;
  result: ChoiceResult | null;
}

function RelationMeter({ label, value, tone }: { label: string; value: number; tone: 'rose' | 'gold' }) {
  const pct = Math.max(0, Math.min(100, ((value + 100) / 200) * 100));
  const bar =
    tone === 'rose' ? 'bg-gradient-to-r from-rose to-magenta' : 'bg-gradient-to-r from-gold to-violet';
  return (
    <div>
      <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-steel">
        <span>{label}</span>
        <span className="tabular-nums text-silver">{value > 0 ? `+${value}` : value}</span>
      </div>
      <div className="mt-0.5 h-1.5 overflow-hidden rounded-full bg-night/80">
        <div className={`h-full rounded-full ${bar}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

/** Panel Relationships: relasi peristiwa lama + karakter kanon dengan dialog bercabang. */
export function RelationshipsPanel({ onClose, inline = false }: RelationshipsPanelProps) {
  const { state, dispatch, play } = useGame();
  const [dialog, setDialog] = useState<DialogState | null>(null);
  if (!state) return null;

  const activeDef = dialog ? getCanonCharacter(dialog.characterId) : undefined;
  const activeNode = activeDef?.dialog.find((n) => n.id === dialog?.nodeId);

  const openDialog = (def: CanonCharacterDef) => {
    const entry = canonDialogEntry(state, def.id);
    if (!entry) return;
    play('click');
    setDialog({
      characterId: def.id,
      nodeId: entry.nodeId,
      rel: canonRelationOf(state, def.id),
      result: null,
    });
  };

  const choose = (index: number) => {
    if (!dialog || !activeDef || !activeNode) return;
    const choice = activeNode.pilihan[index];
    if (!choice) return;
    if (choiceLockReason(state, dialog.rel, choice)) return;
    const applied = resolveCanonChoice(state, dialog.characterId, dialog.nodeId, index);
    const rel = applied.canonRelations[dialog.characterId] ?? dialog.rel;
    dispatch({ type: 'CANON_RESPOND', characterId: dialog.characterId, nodeId: dialog.nodeId, choiceIndex: index });
    play('confirm');
    setDialog({
      ...dialog,
      rel,
      result: {
        balasan: choice.balasan,
        effects: describeCanonEffects(choice.efek),
        affinity: rel.affinity,
        trust: rel.trust,
        next: choice.next ?? null,
      },
    });
  };

  const backToList = () => {
    setDialog(null);
  };

  const legacyEntries = Object.entries(state.relationships);
  const chemistry = activeChemistry(state);
  const relBonus = describeRelationshipBonus(relationshipBonus(state));
  const relProgress = relationshipProgress(state);
  const members = squadMembers(state);
  const train = (memberId: string) => {
    dispatch({ type: 'TRAIN_SQUAD_MEMBER', memberId });
    play('confirm');
  };

  const cards = [...CANON_CHARACTERS]
    .map((def) => ({
      def,
      entry: canonDialogEntry(state, def.id),
      reason: canonLockReason(state, def.id),
      rel: canonRelationOf(state, def.id),
      attitude: canonAttitude(state, def),
    }))
    .sort((a, b) => Number(b.entry !== null) - Number(a.entry !== null));

  return (
    <Modal
      inline={inline}
      title={activeDef ? activeDef.name : 'Relationships'}
      subtitle={
        activeDef
          ? `${activeDef.squad} · ${activeDef.provisional ? 'jadwal usulan' : 'kanon'} · ${activeDef.sumber}`
          : 'Keluarga, teman, rival, dan karakter kanon Black Clover'
      }
      icon={activeDef ? 'user' : 'heart'}
      onClose={onClose}
      size="lg"
    >
      {dialog && activeDef && activeNode ? (
        <div>
          <button type="button" className="btn-soft mb-3 !px-2.5 !py-1 !text-[11px]" onClick={backToList}>
            <Icon name="arrowLeft" size={13} /> Kembali ke daftar
          </button>

          {activeNode.id === activeDef.dialog[0]?.id && (
            <p className="mb-2 text-[12px] italic leading-relaxed text-rose/90">{canonGreeting(state, activeDef)}</p>
          )}
          <p className="text-sm leading-relaxed text-silver">{activeNode.teks}</p>

          {dialog.result ? (
            <div className="panel-soft mt-3 px-3 py-2.5">
              <p className="text-[13px] leading-relaxed text-silver">{dialog.result.balasan}</p>
              {dialog.result.effects.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {dialog.result.effects.map((line) => (
                    <span
                      key={line}
                      className="rounded-full border border-magenta/50 bg-magenta/10 px-1.5 py-0.5 text-[10px] font-semibold text-rose"
                    >
                      {line}
                    </span>
                  ))}
                </div>
              )}
              <p className="mt-2 text-[11px] text-steel">
                Affinity sekarang <span className="font-bold text-silver">{dialog.result.affinity}</span> · Trust sekarang{' '}
                <span className="font-bold text-silver">{dialog.result.trust}</span> · tercatat di Jurnal (Relasi)
              </p>
              <div className="mt-2 flex justify-end gap-2">
                {dialog.result.next ? (
                  <button
                    type="button"
                    className="btn-primary !px-3 !py-1.5 !text-xs"
                    onClick={() => setDialog({ ...dialog, nodeId: dialog.result!.next!, result: null })}
                  >
                    Lanjut <Icon name="chevronRight" size={13} />
                  </button>
                ) : (
                  <button type="button" className="btn-soft !px-3 !py-1.5 !text-xs" onClick={backToList}>
                    <Icon name="check" size={13} /> Selesai
                  </button>
                )}
              </div>
            </div>
          ) : (
            <ul className="mt-3 space-y-2">
              {activeNode.pilihan.map((choice, index) => {
                const lock = choiceLockReason(state, dialog.rel, choice);
                const effects = describeCanonEffects(choice.efek);
                return (
                  <li key={index}>
                    <button
                      type="button"
                      className="panel-soft block w-full px-3 py-2 text-left disabled:opacity-60"
                      disabled={lock !== null}
                      title={lock ?? undefined}
                      onClick={() => choose(index)}
                    >
                      <span className="flex items-start gap-2">
                        <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border border-amethyst/60 text-gold">
                          <Icon name={lock ? 'lock' : 'heart'} size={13} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[13px] font-semibold leading-snug text-silver">{choice.teks}</span>
                          <span className="mt-1 flex flex-wrap gap-1">
                            {effects.map((line) => (
                              <span
                                key={line}
                                className="rounded-full border border-magenta/40 bg-night/70 px-1.5 py-0.5 text-[10px] font-semibold text-rose"
                              >
                                {line}
                              </span>
                            ))}
                          </span>
                          {lock && <span className="mt-1 block text-[10px] font-semibold text-rose/90">{lock}</span>}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ) : (
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="section-label">Karakter Kanon</p>
            <span className="chip">
              <Icon name="bolt" size={12} className="text-gold" /> {state.actions.ap}/{state.actions.apMax} AP · biaya {CANON_AP_COST} AP
            </span>
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-steel">
            Temui karakter yang sedang berada di lokasimu. Satu percakapan memakai 1 AP dan hanya sekali per karakter per
            tahun; pilihanmu mengubah relasi serta bisa membuka akses misi.
          </p>

          <ul className="mt-2 space-y-2">
            {cards.map(({ def, entry, reason, rel, attitude }) => (
              <li key={def.id} className="panel-soft flex flex-wrap items-start gap-3 px-3 py-2.5 sm:flex-nowrap">
                <span className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-[3px] border-2 border-rose/40 bg-rose/10 text-rose">
                  {captainSlugFor(def.id) ? (
                    <CaptainPortrait slug={captainSlugFor(def.id)} size={40} />
                  ) : (
                    <NpcPortraitImage role={(def.role as NpcRole | undefined) ?? canonNpcRole(def.id)} size={40} fallback={<Icon name="user" size={18} />} />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="text-[13px] font-bold leading-tight text-silver">{def.name}</p>
                    <span
                      className={`rounded-full border px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider ${ATTITUDE_TINT[attitude.attitude]}`}
                    >
                      {CANON_ATTITUDE_LABELS[attitude.attitude]}
                    </span>
                    <span className="rounded-full border border-amethyst bg-night px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-steel">
                      {rel.met ? 'Sudah ditemui' : 'Belum ditemui'}
                    </span>
                    {!rel.alive && (
                      <span className="rounded-full border border-blood/60 bg-blood/10 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-blood">
                        Tidak hidup
                      </span>
                    )}
                    <span className="rounded-full border border-amethyst/60 bg-night/60 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-steel">
                      {def.sumber}
                    </span>
                  </div>
                  <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] leading-snug text-steel">
                    {def.squad} · {canonScheduleLabel(def)}
                    {!captainSlugFor(def.id) && npcIdleSprite((def.role as NpcRole | undefined) ?? canonNpcRole(def.id)) && (
                      <PixelSprite
                        sprite={npcIdleSprite((def.role as NpcRole | undefined) ?? canonNpcRole(def.id))}
                        scale={1}
                        loop
                        playKey={`npc-${def.id}`}
                        label={`NPC ${def.name}`}
                        className="hidden sm:inline-block"
                      />
                    )}
                  </p>
                  {rel.met && (
                    <div className="mt-1.5 grid gap-1 sm:grid-cols-2">
                      <RelationMeter label="Affinity" value={rel.affinity} tone="rose" />
                      <RelationMeter label="Trust" value={rel.trust} tone="gold" />
                    </div>
                  )}
                  {entry === null && reason && <p className="mt-1 text-[10px] font-semibold text-rose/90">{reason}</p>}
                  {entry?.resumed && (
                    <p className="mt-1 text-[10px] font-semibold text-gold">
                      Melanjutkan percakapan tahun ini (tanpa AP).
                    </p>
                  )}
                </div>
                <div className="flex w-full shrink-0 justify-end sm:w-auto sm:items-center">
                  <button
                    type="button"
                    className="btn-primary !px-3 !py-1.5 !text-xs"
                    disabled={entry === null}
                    title={reason ?? `Temui ${def.name} (${CANON_AP_COST} AP)`}
                    aria-label={`Temui ${def.name}`}
                    onClick={() => openDialog(def)}
                  >
                    <Icon name={entry?.resumed ? 'chevronRight' : 'heart'} size={13} /> {entry?.resumed ? 'Lanjut' : 'Temui'}
                  </button>
                </div>
              </li>
            ))}
          </ul>

          <div className="mt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="section-label">Chemistry</p>
              <span className="chip">
                <Icon name="sparkles" size={12} className="text-gold" /> {relProgress.chemistry}/{relProgress.chemistryTotal} aktif
              </span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-steel">
              Pasangan yang saling melengkapi memberi bonus stat pasif selama salah satu karakternya sudah kamu kenal.
            </p>
            {relBonus.length > 0 && (
              <div className="mt-1.5 flex flex-wrap gap-1">
                {relBonus.map((line) => (
                  <span key={line} className="rounded-full border border-gold/50 bg-gold/10 px-1.5 py-0.5 text-[10px] font-semibold text-gold">
                    {line}
                  </span>
                ))}
              </div>
            )}
            <ul className="mt-2 space-y-2">
              {chemistry.length === 0 && (
                <li className="panel-soft px-3 py-2 text-[11px] text-steel">
                  Belum ada pasangan aktif. Temui karakter kanon atau latih anggota pasukan untuk membuka Chemistry.
                </li>
              )}
              {chemistry.map((chem) => (
                <li key={chem.id} className="panel-soft flex flex-wrap items-start gap-2 px-3 py-2.5">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-magenta/50 bg-magenta/10 text-rose">
                    <Icon name="heart" size={14} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-bold leading-tight text-silver">{chem.nama}</p>
                    <p className="mt-0.5 text-[11px] leading-snug text-steel">
                      {displayNameFor(state, chem.a)} &amp; {displayNameFor(state, chem.b)}
                    </p>
                    <p className="mt-1 text-[11px] leading-relaxed text-silver/90">{chem.deskripsi}</p>
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {describeRelationshipBonus(chem.bonus).map((line) => (
                        <span key={line} className="rounded-full border border-gold/50 bg-gold/10 px-1.5 py-0.5 text-[10px] font-semibold text-gold">
                          {line}
                        </span>
                      ))}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="section-label">Squad Members</p>
              <span className="chip">
                <Icon name="bolt" size={12} className="text-gold" /> {state.actions.ap}/{state.actions.apMax} AP · latihan {BOND_AP_COST} AP
              </span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-steel">
              Anggota pasukanmu bisa diajak latihan bersama sekali per tahun untuk mempererat ikatan. Tiap tingkat ikatan memberi
              bonus stat pasif.
            </p>
            {members.length === 0 ? (
              <p className="panel-soft mt-2 px-3 py-2 text-[11px] text-steel">
                Gabung pasukan Magic Knights dulu untuk mengenal rekan satu pasukan.
              </p>
            ) : (
              <ul className="mt-2 space-y-2">
                {members.map((member) => {
                  const bond = bondOf(state, member.id);
                  const tier = bondTier(bond.sesi);
                  const lock = bondLockReason(state, member.id);
                  return (
                    <li key={member.id} className="panel-soft flex flex-wrap items-start gap-3 px-3 py-2.5 sm:flex-nowrap">
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[3px] border-2 border-rose/40 bg-rose/10 text-rose">
                        <Icon name="user" size={18} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="text-[13px] font-bold leading-tight text-silver">{member.nama}</p>
                          <span className="rounded-full border border-amethyst/60 bg-night/60 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-steel">
                            {tier.label}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] leading-snug text-steel">{member.peran}</p>
                        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-night/80">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-rose to-magenta"
                            style={{ width: `${Math.min(100, (bond.sesi / BOND_MAX_SESSIONS) * 100)}%` }}
                          />
                        </div>
                        <p className="mt-1 text-[10px] text-steel">
                          Sesi latihan {bond.sesi}/{BOND_MAX_SESSIONS}
                        </p>
                        <p className="mt-1 text-[11px] italic leading-snug text-steel/90">“{member.kutipan}”</p>
                        {lock && <p className="mt-1 text-[10px] font-semibold text-rose/90">{lock}</p>}
                      </div>
                      <div className="flex w-full shrink-0 justify-end sm:w-auto sm:items-center">
                        <button
                          type="button"
                          className="btn-primary !px-3 !py-1.5 !text-xs"
                          disabled={lock !== null}
                          title={lock ?? `Latihan bersama ${member.nama} (${BOND_AP_COST} AP)`}
                          aria-label={`Latihan bersama ${member.nama}`}
                          onClick={() => train(member.id)}
                        >
                          <Icon name="swords" size={13} /> Latih
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {legacyEntries.length > 0 && (
            <div className="mt-4">
              <p className="section-label mb-1.5">Relasi Peristiwa</p>
              <ul className="space-y-2">
                {legacyEntries.map(([key, value]) => (
                  <li key={key} className="panel-soft flex items-center gap-3 px-3 py-2">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-rose/40 bg-rose/10 text-rose">
                      <Icon name="heart" size={16} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-silver">
                        {REL_LABELS[key] ?? key.charAt(0).toUpperCase() + key.slice(1)}
                      </p>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-night/80">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-rose to-magenta"
                          style={{ width: `${Math.max(0, Math.min(100, ((value + 10) / 40) * 100))}%` }}
                        />
                      </div>
                    </div>
                    <span className="shrink-0 text-sm font-bold tabular-nums text-gold">
                      {value > 0 ? `+${value}` : value}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <p className="mt-3 text-[11px] leading-relaxed text-steel">
            <Icon name="info" size={12} className="me-1 inline text-gold" />
            Karakter kanon punya jadwal, tujuan, dan batasan sendiri. Sikap mereka dipengaruhi sifat, asal, dan pasukanmu —
            belum tentu suka.
          </p>

          <RomanceSection />
        </div>
      )}
    </Modal>
  );
}
