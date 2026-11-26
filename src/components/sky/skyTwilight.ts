import type { CSSProperties } from 'react';
import type { TwilightPhase } from '../../astro/sky';

/** CSS fill for the compass sky disc from twilight phase (uses theme tokens). */
export function twilightFill(phase: TwilightPhase): string {
  switch (phase) {
    case 'day':
      return 'var(--sky-day)';
    case 'civil':
      return 'var(--sky-civil)';
    case 'nautical':
      return 'var(--sky-nautical)';
    case 'astronomical':
      return 'var(--sky-astro)';
    default:
      return 'var(--sky-night)';
  }
}
/** Phases dark enough that the sky disc needs light ink (stars, labels, rules). */
const DARK_SKY: ReadonlySet<TwilightPhase> = new Set(['nautical', 'astronomical', 'night']);

/**
 * Local token overrides for content drawn on the sky disc: on a dark sky, `--text`, `--text-muted` and `--rule`
 * switch to starlight values so stars read as light on dark in both themes.
 */
export function skyInkStyle(phase: TwilightPhase): CSSProperties | undefined {
  if (!DARK_SKY.has(phase)) return undefined;
  return {
    '--text': 'var(--color-starlight)',
    '--text-muted': 'var(--color-starlight-muted)',
    '--rule': 'oklch(0.93 0.02 265 / 0.35)',
  } as CSSProperties;
}
