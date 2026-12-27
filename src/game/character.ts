import { LINEAGES, getAttribute, getLineage, getNature, getOrigin } from '../data';
import type {
  AttributeId,
  Character,
  CharacterInput,
  EffectMap,
  Flags,
  Grimoire,
  LegacyState,
  LineageRoll,
  SkillDef,
} from '../types/game';
import { buildInitialStats } from './progression';
import { legacyTotalEffects } from './rebirth';
import { nextFloat, weightedIndex } from './rng';

/** Roll garis keturunan berbobot. Keturunan Elf tersembunyi (hidden). */
export function rollLineage(rngState: number): { lineage: LineageRoll; rngState: number } {
  const step = weightedIndex(
    rngState,
    LINEAGES.map((l) => l.weight),
  );
  const def = LINEAGES[step.value] ?? LINEAGES[0]!;
  return {
    lineage: {
      id: def.id,
      hidden: Boolean(def.hidden),
      revealed: !def.hidden,
    },
    rngState: step.state,
  };
}

/** Roll jumlah daun grimoire: 3 daun 99%, 4 daun (What If) 1%. */
export function rollGrimoire(rngState: number): { leafCount: 3 | 4; whatIf: boolean; rngState: number } {
  const roll = nextFloat(rngState);
  const four = roll.value < 0.01;
  return { leafCount: four ? 4 : 3, whatIf: four, rngState: roll.state };
}

export interface CreateCharacterResult {
  character: Character;
  grimoire: Grimoire;
  flags: Flags;
  relationships: Record<string, number>;
  rngState: number;
}

/** Buat karakter awal lengkap dengan statistik, garis keturunan, dan grimoire. */
export function createCharacter(input: CharacterInput, rngState: number, legacy?: LegacyState): CreateCharacterResult {
  const lineageStep = rollLineage(rngState);
  const grimoireStep = rollGrimoire(lineageStep.rngState);
  const lineageDef = getLineage(lineageStep.lineage.id);
  // v18: bonus warisan lama + efek penuh klan/ras/trait rebirth digabung secara aditif.
  const legacyEffects: EffectMap = legacyTotalEffects(legacy);
  const stats = buildInitialStats(input.origin, input.nature, lineageDef?.effects ?? {}, legacyEffects);
  const attr = getAttribute(input.attribute);
  const origin = getOrigin(input.origin);
  const nature = getNature(input.nature);

  const flags: Flags = {};
  for (const f of origin?.flags ?? []) flags[f] = true;
  if (nature) flags[`sifat_${nature.id}`] = true;

  const relationships: Record<string, number> = {
    keluarga: 0,
    warga: 0,
    rival_kecil: 0,
    asta: 0,
    yuno: 0,
    kael: 0,
  };

  const character: Character = {
    name: input.name.trim(),
    gender: input.gender,
    appearance: { ...input.appearance },
    nature: input.nature,
    origin: input.origin,
    attribute: input.attribute,
    age: 6,
    level: 1,
    exp: 0,
    attrPoints: 0,
    skillPoints: 0,
    stats,
    lineage: lineageStep.lineage,
    rank: 'Calon Magic Knight',
    squad: null,
    skillMastery: {},
  };

  const grimoire: Grimoire = {
    id: `grim-${grimoireStep.leafCount}-${input.attribute}`,
    leafCount: grimoireStep.leafCount,
    attribute: input.attribute,
    name: attr.grimoireName,
    whatIf: grimoireStep.whatIf,
    grantedAtAge: 15,
  };

  return { character, grimoire, flags, relationships, rngState: grimoireStep.rngState };
}

/** Jurus biasa yang sudah terbuka pada level tertentu. */
export function unlockedSkills(attribute: AttributeId, level: number): SkillDef[] {
  return getAttribute(attribute).skills.filter((s) => s.unlockLevel <= level);
}

/** Apakah ultimate sudah terbuka pada level tertentu. */
export function isUltimateUnlocked(attribute: AttributeId, level: number): boolean {
  return getAttribute(attribute).ultimate.unlockLevel <= level;
}

/** Semua id jurus (biasa + ultimate) milik atribut. */
export function allSkillIds(attribute: AttributeId): string[] {
  const attr = getAttribute(attribute);
  return [...attr.skills.map((s) => s.id), attr.ultimate.id];
}

/** Acak atribut musuh dari daftar atribut yang diizinkan. */
export function pickEnemyAttribute(rngState: number, attributes: AttributeId[]): { attribute: AttributeId; rngState: number } {
  if (attributes.length === 0) return { attribute: 'fire', rngState };
  const step = weightedIndex(
    rngState,
    attributes.map(() => 1),
  );
  return { attribute: attributes[step.value] ?? attributes[0]!, rngState: step.state };
}
