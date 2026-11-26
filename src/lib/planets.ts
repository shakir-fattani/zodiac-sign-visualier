import type { VedicBodyId } from '../astro/chart';
import type { PlanetId } from '../astro/planets';

const TEXT_PRESENTATION = '\uFE0E';

/** Western planet glyphs (monochrome). `planetGlyph` appends U+FE0E. */
export const PLANET_GLYPHS: Record<PlanetId, string> = {
  Sun: '☉',
  Moon: '☽',
  Mercury: '☿',
  Venus: '♀',
  Mars: '♂',
  Jupiter: '♃',
  Saturn: '♄',
  Uranus: '♅',
  Neptune: '♆',
  Pluto: '♇',
};

/** Glyph forced to text presentation so it inherits colour. */
export function planetGlyph(id: PlanetId): string {
  return `${PLANET_GLYPHS[id]}${TEXT_PRESENTATION}`;
}

export function isPlanetId(value: string): value is PlanetId {
  return Object.prototype.hasOwnProperty.call(PLANET_GLYPHS, value);
}

const VEDIC_ABBR: Partial<Record<VedicBodyId, string>> = {
  Sun: 'Su',
  Moon: 'Mo',
  Mars: 'Ma',
  Mercury: 'Me',
  Jupiter: 'Ju',
  Venus: 'Ve',
  Saturn: 'Sa',
  Rahu: 'Ra',
  Ketu: 'Ke',
};

/** Short Vedic label, e.g. Su, Ra. Outer planets fall back to two letters. */
export function vedicAbbr(id: VedicBodyId): string {
  return VEDIC_ABBR[id] ?? id.slice(0, 2);
}
