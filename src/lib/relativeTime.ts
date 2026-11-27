import { DateTime } from 'luxon';

/** How a moment relates to "now", as calendar parts in a zone. */
export interface RelativeParts {
  relation: 'now' | 'future' | 'past';
  years: number;
  months: number;
  days: number;
  hours: number;
}

/** Within this distance of now, a moment reads as "right now". */
export const NOW_TOLERANCE_MS = 30 * 60_000;

/** Calendar distance between `ms` and `nowMs` in `zone` (luxon diff, so month lengths and DST are respected). */
export function relativeParts(ms: number, nowMs: number, zone: string): RelativeParts {
  if (Math.abs(ms - nowMs) < NOW_TOLERANCE_MS) return { relation: 'now', years: 0, months: 0, days: 0, hours: 0 };
  const future = ms > nowMs;
  const a = DateTime.fromMillis(Math.min(ms, nowMs), { zone });
  const b = DateTime.fromMillis(Math.max(ms, nowMs), { zone });
  const d = b.diff(a, ['years', 'months', 'days', 'hours']).toObject();
  return {
    relation: future ? 'future' : 'past',
    years: d.years ?? 0,
    months: d.months ?? 0,
    days: d.days ?? 0,
    hours: Math.round(d.hours ?? 0),
  };
}

/** The coarsest non-zero units of a relative distance, at most two (e.g. years + months). */
export function leadingUnits(p: RelativeParts): { unit: 'years' | 'months' | 'days' | 'hours'; value: number }[] {
  const units = [
    { unit: 'years' as const, value: p.years },
    { unit: 'months' as const, value: p.months },
    { unit: 'days' as const, value: p.days },
    { unit: 'hours' as const, value: p.hours },
  ];
  const first = units.findIndex((u) => u.value > 0);
  if (first < 0) return [{ unit: 'hours', value: Math.max(1, p.hours) }];
  // Hours only matter when the distance is under a day.
  const picked = units.slice(first, first + 2).filter((u) => u.value > 0 && !(u.unit === 'hours' && first < 3));
  return picked.length > 0 ? picked : [units[first] ?? { unit: 'hours', value: 1 }];
}
