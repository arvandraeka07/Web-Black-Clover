import { ELEMENT_CHART } from '../data';
import type { AttributeId, ElementChart } from '../types/game';

export type Effectiveness = 'strong' | 'weak' | 'neutral';

export const ELEMENT_ADVANTAGE = 1.3;
export const ELEMENT_DISADVANTAGE = 0.7;

/** Pengali elemen: 1.3 bila unggul, 0.7 bila lemah, 1.0 netral. */
export function getElementMultiplier(
  attacker: AttributeId,
  defender: AttributeId,
  chart: ElementChart = ELEMENT_CHART,
): number {
  if (attacker === defender) return 1;
  const strong = chart[attacker] ?? [];
  if (strong.includes(defender)) return ELEMENT_ADVANTAGE;
  const reverse = chart[defender] ?? [];
  if (reverse.includes(attacker)) return ELEMENT_DISADVANTAGE;
  return 1;
}

export function getEffectiveness(
  attacker: AttributeId,
  defender: AttributeId,
  chart: ElementChart = ELEMENT_CHART,
): Effectiveness {
  const mult = getElementMultiplier(attacker, defender, chart);
  if (mult > 1) return 'strong';
  if (mult < 1) return 'weak';
  return 'neutral';
}
