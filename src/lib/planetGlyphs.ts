import type { PlanetId } from '../astro/planets';

const TEXT_PRESENTATION = '\uFE0E';

const GLYPHS: Record<PlanetId, string> = {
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

/** Monochrome planet glyph (text presentation) for SVG labels. */
export function planetGlyph(id: PlanetId): string {
  return `${GLYPHS[id]}${TEXT_PRESENTATION}`;
}

/** Rahu / Ketu glyphs. */
export function nodeGlyph(id: 'Rahu' | 'Ketu'): string {
  const base = id === 'Rahu' ? '☊' : '☋';
  return `${base}${TEXT_PRESENTATION}`;
}