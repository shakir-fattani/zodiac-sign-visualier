import type { SignName } from '../astro/angles';

const GLYPHS: Record<SignName, string> = {
  Aries: '♈',
  Taurus: '♉',
  Gemini: '♊',
  Cancer: '♋',
  Leo: '♌',
  Virgo: '♍',
  Libra: '♎',
  Scorpio: '♏',
  Sagittarius: '♐',
  Capricorn: '♑',
  Aquarius: '♒',
  Pisces: '♓',
};

/** U+FE0E VARIATION SELECTOR-15: request text (monochrome) presentation instead of the emoji tile. */
const TEXT_PRESENTATION = '\uFE0E';

/** Zodiac glyph for a sign, forced to text presentation so it inherits the surrounding colour and font. */
export function signGlyph(sign: SignName): string {
  return `${GLYPHS[sign]}${TEXT_PRESENTATION}`;
}