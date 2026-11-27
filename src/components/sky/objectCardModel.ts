import { signNameOf } from '../../astro/angles';
import type { ZodiacSystem } from '../../astro/sky';
import { NAKSHATRAS, nakshatraOf } from '../../astro/vedic';
import { dirWord, motionText, whereText } from '../../i18n/skyCopy';
import { t, type StringKey } from '../../i18n/strings';
import { formatDegreeInSign } from '../../lib/degrees';
import { ordinal } from '../../lib/momentCaption';
import { nodeGlyph, planetGlyph } from '../../lib/planetGlyphs';
import { signGlyph } from '../../lib/signs';
import { bodyColor } from '../../lib/skyPalette';
import { brightnessBand, dir8, motionState, norm360 } from '../../lib/skyWords';
import type { SkySelection } from './types';
import { frameZodiacLongitude, type SkyFrame } from './useSkyFrame';

/** Everything the object card shows. */
export interface ObjectCardModel {
  glyph: string;
  color: string;
  kind: string;
  title: string;
  where: string;
  facts: [string, string][];
  blurb: string;
  below: boolean;
}

/** Natal longitudes (bodies and the ASC) in each zodiac. */
export type NatalLongitudes = Readonly<Record<ZodiacSystem, Readonly<Record<string, number>>>>;

const KIND: Readonly<Record<string, StringKey>> = { Sun: 'kindSun', Moon: 'kindMoon', Pluto: 'kindDwarf', Rahu: 'kindNode', Ketu: 'kindNode' };
const BRIGHT: Readonly<Record<ReturnType<typeof brightnessBand>, StringKey>> = { brightest: 'brightBrightest', bright: 'brightBright', dark: 'brightDark', faint: 'brightFaint' };

function zodiacLabel(z: ZodiacSystem): string {
  return t(z === 'sidereal' ? 'zodiacLabelSidereal' : 'zodiacLabelTropical');
}

function signText(lon: number, z: ZodiacSystem): string {
  const sign = signNameOf(Math.floor(norm360(lon) / 30));
  return t('factSignValue', { glyph: signGlyph(sign), sign, deg: formatDegreeInSign(norm360(lon) % 30), zodiac: zodiacLabel(z) });
}

function nowFact(azimuth: number, altitude: number): [string, string] {
  const m = motionText(motionState(azimuth, altitude));
  return [t('factNow'), t('factNowValue', { state: m.label, why: m.why })];
}

function bodyModel(id: Extract<SkySelection, { kind: 'body' }>['id'], frame: SkyFrame, z: ZodiacSystem, natal: NatalLongitudes): ObjectCardModel | null {
  const pos = [...frame.planets, ...frame.nodes].find((p) => p.id === id)?.position;
  const lon = frame.bodyLongitudes.find((b) => b.id === id);
  if (!pos || !lon) return null;
  const zl = z === 'sidereal' ? lon.sidereal : lon.tropical;
  const natalLon = natal[z][id];
  const facts: [string, string][] = [nowFact(pos.azimuth, pos.altitude), [t('factSign'), signText(zl, z)], [t('factNakshatra'), nakshatraOf(lon.sidereal).name]];
  if (natalLon !== undefined) facts.push([t('factBirth'), `${signNameOf(Math.floor(natalLon / 30))} ${formatDegreeInSign(natalLon % 30)}`]);
  return {
    glyph: id === 'Rahu' || id === 'Ketu' ? nodeGlyph(id) : planetGlyph(id),
    color: bodyColor(id),
    kind: t(KIND[id] ?? 'kindPlanet'),
    title: t(`planet${id}`),
    where: whereText(pos.azimuth, pos.altitude),
    facts,
    blurb: t(`blurb${id}`),
    below: pos.altitude < 0,
  };
}

function starModel(id: string, frame: SkyFrame): ObjectCardModel | null {
  const hit = frame.stars.find((s) => s.star.id === id);
  if (!hit) return null;
  const { star, position } = hit;
  const facts: [string, string][] = [nowFact(position.azimuth, position.altitude), [t('factBrightness'), t('brightnessValue', { words: t(BRIGHT[brightnessBand(star.mag)]), mag: star.mag.toFixed(1) })]];
  const yoga = star.yogataraOf;
  const nakshatra = yoga === undefined ? undefined : NAKSHATRAS[yoga];
  if (yoga !== undefined && nakshatra) facts.push([t('factYogatara'), t('yogataraValue', { n: yoga + 1, name: nakshatra })]);
  return {
    glyph: '✦',
    color: '#f4efe0',
    kind: t(nakshatra ? 'kindYogatara' : 'kindBrightStar'),
    title: star.name,
    where: whereText(position.azimuth, position.altitude),
    facts,
    blurb: nakshatra && yoga !== undefined ? t('blurbYogatara', { name: star.name, nth: ordinal(yoga + 1), nakshatra }) : t('blurbStar'),
    below: position.altitude < 0,
  };
}

function ascModel(frame: SkyFrame, z: ZodiacSystem, natal: NatalLongitudes): ObjectCardModel {
  const lon = frameZodiacLongitude(frame, frame.ascendantDeg, z);
  const natalAsc = natal[z].ASC ?? 0;
  return {
    glyph: 'AC',
    color: '#e0b45c',
    kind: t(z === 'sidereal' ? 'kindAscSidereal' : 'kindAscTropical'),
    title: t('ascTitle', { sign: signNameOf(Math.floor(lon / 30)) }),
    where: t('ascWhere', { dir: dirWord(dir8(frame.ascendantPosition.azimuth)) }),
    facts: [
      [t('factDegree'), signText(lon, z)],
      [t('factBirth'), `${signNameOf(Math.floor(natalAsc / 30))} ${formatDegreeInSign(natalAsc % 30)}`],
    ],
    blurb: t('blurbAsc'),
    below: false,
  };
}

function mcModel(frame: SkyFrame, z: ZodiacSystem): ObjectCardModel {
  const lon = frameZodiacLongitude(frame, frame.midheavenDeg, z);
  return {
    glyph: 'MC',
    color: '#8fa6ff',
    kind: t('kindMc'),
    title: t('mcTitle', { sign: signNameOf(Math.floor(lon / 30)) }),
    where: t('mcWhere'),
    facts: [[t('factDegree'), signText(lon, z)]],
    blurb: t('blurbMc'),
    below: false,
  };
}

/** The card for a selection at a frame, or null when the object isn't in the frame. */
export function objectCardModel(sel: SkySelection, frame: SkyFrame, zodiac: ZodiacSystem, natal: NatalLongitudes): ObjectCardModel | null {
  switch (sel.kind) {
    case 'body':
      return bodyModel(sel.id, frame, zodiac, natal);
    case 'star':
      return starModel(sel.id, frame);
    case 'asc':
      return ascModel(frame, zodiac, natal);
    default:
      return mcModel(frame, zodiac);
  }
}
