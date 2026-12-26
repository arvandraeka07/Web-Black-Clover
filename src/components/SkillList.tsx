import { getAttribute } from '../data';
import type { AttributeId } from '../types/game';
import { StatBar } from './Bars';
import { Icon } from './Icon';
import { AttributeIcon } from './PixelIcon';

export interface SkillListProps {
  attribute: AttributeId;
  level: number;
  mastery: Record<string, number>;
  compact?: boolean;
}

/** Daftar jurus atribut (termasuk ultimate) dengan status kunci dan mastery. */
export function SkillList({ attribute, level, mastery, compact = false }: SkillListProps) {
  const attr = getAttribute(attribute);
  const all = [...attr.skills.map((s) => ({ ...s, ultimate: false as const })), { ...attr.ultimate, ultimate: true as const }];
  return (
    <ul className={`grid gap-2 ${compact ? '' : 'sm:grid-cols-2'}`}>
      {all.map((skill) => {
        const locked = skill.unlockLevel > level;
        const value = mastery[skill.id] ?? 0;
        return (
          <li
            key={skill.id}
            className={`rounded-xl border px-3 py-2.5 ${
              skill.ultimate
                ? 'border-gold/45 bg-gold/10'
                : locked
                  ? 'border-amethyst/30 bg-night/40 opacity-70'
                  : 'border-amethyst/50 bg-plum/45'
            }`}
          >
            <div className="flex items-start gap-2.5">
              <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg border ${skill.ultimate ? 'border-gold/50 bg-gold/15 text-gold' : 'border-amethyst/50 bg-night/60 text-gold'}`}>
                {locked ? (
                  <Icon name="lock" size={16} />
                ) : skill.ultimate ? (
                  <Icon name="bolt" size={16} />
                ) : (
                  <AttributeIcon id={attribute} size={20} />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className={`text-sm font-bold ${skill.ultimate ? 'text-gold' : 'text-silver'}`}>{skill.name}</span>
                  {skill.ultimate && <span className="chip !border-gold/50 !px-2 !py-0 !text-[10px] !text-gold">ULTIMATE</span>}
                  <span className="chip !px-2 !py-0 !text-[10px]">Lv {skill.unlockLevel}</span>
                </div>
                <p className="mt-0.5 text-[11px] leading-relaxed text-steel">{skill.description}</p>
                <p className="mt-1 text-[11px] text-steel">
                  Kekuatan <span className="font-semibold text-silver">×{skill.power.toFixed(2)}</span> · Mana{' '}
                  <span className="font-semibold text-[#9bd8ff]">{skill.manaCost}</span>
                  {locked && <span className="ms-1.5 text-rose">· Terkunci sampai Level {skill.unlockLevel}</span>}
                </p>
                {!locked && (
                  <StatBar className="mt-1.5" label="Mastery" value={value} max={100} tone="mastery" size="sm" valueText={`${value}/100`} />
                )}
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
