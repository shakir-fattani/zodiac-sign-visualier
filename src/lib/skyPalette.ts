/** Colours that carry meaning in the sky views: sky gradient by Sun altitude, sign and body colours, readable ink. */

/** Sign colours by element (fire / earth / air / water), indexed Aries … Pisces. Always paired with glyphs or names. */
export const SIGN_COLORS: readonly string[] = [
  '#d8553f', // Aries (fire)
  '#6f9a4c', // Taurus (earth)
  '#e4c249', // Gemini (air)
  '#8ea9e2', // Cancer (water)
  '#ec952c', // Leo (fire)
  '#a9a956', // Virgo (earth)
  '#9fd0e3', // Libra (air)
  '#5d50b5', // Scorpio (water)
  '#c8506f', // Sagittarius (fire)
  '#46775a', // Capricorn (earth)
  '#3ea7b9', // Aquarius (air)
  '#4a79d0', // Pisces (water)
];

/** Element of each sign, indexed Aries … Pisces. */
export const SIGN_ELEMENTS = ['fire', 'earth', 'air', 'water', 'fire', 'earth', 'air', 'water', 'fire', 'earth', 'air', 'water'] as const;

/** Sign colour for a zero-based sign index (wraps). */
export function signColor(signIndex: number): string {
  return SIGN_COLORS[((signIndex % 12) + 12) % 12] ?? '#888888';
}

/** Disc colours for the bodies on the sky compass and astrolabe. */
export const BODY_COLORS: Readonly<Record<string, string>> = {
  Sun: '#f4b63c',
  Moon: '#d9dbe6',
  Mercury: '#9fb8c4',
  Venus: '#f1dfb0',
  Mars: '#e0664a',
  Jupiter: '#e2b98a',
  Saturn: '#cdbd7a',
  Uranus: '#86d3d8',
  Neptune: '#7d9cf0',
  Pluto: '#c39bd3',
  Rahu: '#a7a1c9',
  Ketu: '#a7a1c9',
};

/** Disc colour for a body id. */
export function bodyColor(id: string): string {
  return BODY_COLORS[id] ?? '#cccccc';
}

function hexToRgb(hex: string): [number, number, number] {
  const n = (i: number): number => parseInt(hex.slice(i, i + 2), 16);
  return [n(1), n(3), n(5)];
}

function rgbToHex(rgb: readonly number[]): string {
  return `#${rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
}

/** Linear mix of two #rrggbb colours (t = 0 → a, t = 1 → b). */
export function mixHex(a: string, b: string, t: number): string {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  return rgbToHex(A.map((v, i) => v + ((B[i] ?? v) - v) * t));
}

/** Relative luminance (WCAG) of a #rrggbb colour. */
export function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Dark or white ink, whichever reads on the given background colour. */
export function inkFor(hex: string): string {
  return luminance(hex) > 0.3 ? '#14172a' : '#ffffff';
}

/** Sky keyframes by Sun altitude: [altitude, zenith, horizon]. */
const SKY_KEYS: readonly (readonly [number, string, string])[] = [
  [-18, '#050817', '#0b1230'],
  [-12, '#0a1030', '#16204a'],
  [-6, '#141d4e', '#38407a'],
  [-1, '#27367a', '#c9785a'],
  [4, '#3d6fc4', '#f0b783'],
  [14, '#3f7fd3', '#a9d2f1'],
  [40, '#3a7fd6', '#bfe0f6'],
];

/** Zenith and horizon colours of the sky for a Sun altitude, interpolated between twilight keyframes. */
export function skyGradient(sunAltitude: number): { zenith: string; horizon: string } {
  const first = SKY_KEYS[0];
  const last = SKY_KEYS[SKY_KEYS.length - 1];
  if (!first || !last) return { zenith: '#050817', horizon: '#0b1230' };
  if (sunAltitude <= first[0]) return { zenith: first[1], horizon: first[2] };
  for (let i = 1; i < SKY_KEYS.length; i += 1) {
    const hi = SKY_KEYS[i];
    const lo = SKY_KEYS[i - 1];
    if (!hi || !lo) continue;
    if (sunAltitude <= hi[0]) {
      const t = (sunAltitude - lo[0]) / (hi[0] - lo[0]);
      return { zenith: mixHex(lo[1], hi[1], t), horizon: mixHex(lo[2], hi[2], t) };
    }
  }
  return { zenith: last[1], horizon: last[2] };
}

/** How visible stars are (0.14 … 1) for a Sun altitude: faint in daylight, full at night. */
export function starVisibility(sunAltitude: number): number {
  return Math.max(0.14, Math.min(1, (-sunAltitude + 2) / 14));
}

/** Strength of the Sun's horizon glow (0 … 1): strongest just around sunrise/sunset. */
export function sunGlowStrength(sunAltitude: number): number {
  if (sunAltitude <= -10) return 0;
  return Math.min(1, Math.max(0.25, 1 - Math.abs(sunAltitude - 2) / 30));
}
