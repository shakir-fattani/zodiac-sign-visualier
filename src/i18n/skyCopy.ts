import { DateTime } from 'luxon';
import type { InfluenceBody, InfluenceTone } from '../astro/influence';
import type { TwilightPhase } from '../astro/sky';
import { leadingUnits, relativeParts } from '../lib/relativeTime';
import { describePosition, type Dir8, type MoonPhaseName, type MotionState } from '../lib/skyWords';
import { t, type StringKey } from './strings';

const DIR_KEYS: Record<Dir8, StringKey> = {
  north: 'dirNorth',
  northEast: 'dirNorthEast',
  east: 'dirEast',
  southEast: 'dirSouthEast',
  south: 'dirSouth',
  southWest: 'dirSouthWest',
  west: 'dirWest',
  northWest: 'dirNorthWest',
};

/** "south-west" for a direction id. */
export function dirWord(dir: Dir8): string {
  return t(DIR_KEYS[dir]);
}

/** "Low in the south-west, 29° up" for an azimuth / altitude. */
export function whereText(azimuth: number, altitude: number): string {
  const p = describePosition(azimuth, altitude);
  const params = { dir: dirWord(p.dir), deg: p.degrees };
  const key: Record<typeof p.band, StringKey> = { below: 'whereBelow', overhead: 'whereOverhead', low: 'whereLow', partway: 'wherePartway', high: 'whereHigh' };
  return t(key[p.band], params);
}

const MOTION_KEYS: Record<MotionState, [StringKey, StringKey]> = {
  rising: ['motionRising', 'motionRisingSub'],
  high: ['motionHigh', 'motionHighSub'],
  setting: ['motionSetting', 'motionSettingSub'],
  belowRising: ['motionBelowRising', 'motionBelowRisingSub'],
  belowSet: ['motionBelowSet', 'motionBelowSetSub'],
};

/** "Rising" + "climbing in the east" for a motion state. */
export function motionText(state: MotionState): { label: string; why: string } {
  const [label, why] = MOTION_KEYS[state];
  return { label: t(label), why: t(why) };
}

const TWILIGHT_KEYS: Record<TwilightPhase, StringKey> = {
  day: 'twilightDay',
  civil: 'twilightCivil',
  nautical: 'twilightNautical',
  astronomical: 'twilightAstronomical',
  night: 'twilightNight',
};

/** "Civil twilight" for a twilight phase. */
export function twilightWord(phase: TwilightPhase): string {
  return t(TWILIGHT_KEYS[phase]);
}

const PHASE_KEYS: Record<MoonPhaseName, StringKey> = {
  new: 'phaseNew',
  waxingCrescent: 'phaseWaxingCrescent',
  firstQuarter: 'phaseFirstQuarter',
  waxingGibbous: 'phaseWaxingGibbous',
  full: 'phaseFull',
  waningGibbous: 'phaseWaningGibbous',
  lastQuarter: 'phaseLastQuarter',
  waningCrescent: 'phaseWaningCrescent',
};

/** "Waxing gibbous" for a phase name. */
export function moonPhaseWord(name: MoonPhaseName): string {
  return t(PHASE_KEYS[name]);
}

/** Display name of a body (Sun … Ketu). */
export function bodyName(id: InfluenceBody): string {
  return t(`planet${id}`);
}

/** Tone label. */
export function toneWord(tone: InfluenceTone): string {
  const key: Record<InfluenceTone, StringKey> = { supportive: 'toneSupportive', mixed: 'toneMixed', challenging: 'toneChallenging' };
  return t(key[tone]);
}

const LONG_UNITS: Record<'years' | 'months' | 'days' | 'hours', [StringKey, StringKey]> = {
  years: ['unitYear', 'unitYears'],
  months: ['unitMonth', 'unitMonths'],
  days: ['unitDay', 'unitDays'],
  hours: ['unitHour', 'unitHours'],
};
const SHORT_UNITS: Record<'years' | 'months' | 'days' | 'hours', StringKey> = {
  years: 'unitShortYears',
  months: 'unitShortMonths',
  days: 'unitShortDays',
  hours: 'unitShortHours',
};

/** "28 years, 1 month, 21 days" (zeros kept, so "40 years, 0 months, 0 days"). */
export function ageWords(age: { years: number; months: number; days: number }): string {
  const word = (n: number, unit: 'years' | 'months' | 'days'): string => t(LONG_UNITS[unit][n === 1 ? 0 : 1], { n });
  return `${word(age.years, 'years')}, ${word(age.months, 'months')}, ${word(age.days, 'days')}`;
}

/** "1 year, 11 months from now · your future" / "Right now · you are here" / "26 years ago". */
export function relativeLong(ms: number, nowMs: number, zone: string): string {
  const p = relativeParts(ms, nowMs, zone);
  if (p.relation === 'now') return t('relNow');
  const span = leadingUnits(p)
    .map((u) => t(LONG_UNITS[u.unit][u.value === 1 ? 0 : 1], { n: u.value }))
    .join(', ');
  return t(p.relation === 'future' ? 'relFuture' : 'relPast', { span });
}

/** "in 13 y 3 mo" / "26 y ago" / "now". */
export function relativeShort(ms: number, nowMs: number, zone: string): string {
  const p = relativeParts(ms, nowMs, zone);
  if (p.relation === 'now') return t('relShortNow');
  const span = leadingUnits(p)
    .map((u) => t(SHORT_UNITS[u.unit], { n: u.value }))
    .join(' ');
  return t(p.relation === 'future' ? 'relShortFuture' : 'relShortPast', { span });
}

/** Date and time of an instant in a zone, for readouts. */
export function zonedDateTime(ms: number, zone: string): { weekdayDate: string; longDate: string; shortDate: string; time: string } {
  const dt = DateTime.fromMillis(ms, { zone }).setLocale('en-GB');
  return {
    weekdayDate: dt.toFormat('ccc, d LLL yyyy'),
    longDate: dt.toFormat('cccc, d LLLL yyyy'),
    shortDate: dt.toFormat('d LLL yyyy'),
    time: dt.toFormat('h:mm a').replace('AM', 'am').replace('PM', 'pm'),
  };
}
