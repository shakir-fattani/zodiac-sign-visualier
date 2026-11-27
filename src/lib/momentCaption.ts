import { DateTime } from 'luxon';

/** A milestone that can name the selected moment. */
export interface CaptionMilestone {
  id: string;
  ms: number;
}

/** What the selected moment is, in the person's life. */
export type MomentCaption =
  | { kind: 'birth' }
  | { kind: 'today' }
  | { kind: 'milestone'; id: string }
  | { kind: 'birthday'; age: number }
  | { kind: 'firstDay' }
  | { kind: 'future'; yearOfLife: number }
  | { kind: 'past'; yearOfLife: number };

const MINUTE = 60_000;
const DAY = 86_400_000;
/** A milestone names the moment when the cursor is within this of it. */
export const MILESTONE_TOLERANCE_MS = 12 * 3_600_000;

/** Caption for the selected moment (birth, today, a milestone, a birthday, or the year of life, past or future). */
export function momentCaption(
  ms: number,
  birthMs: number,
  nowMs: number,
  zone: string,
  ageYears: number,
  milestones: readonly CaptionMilestone[],
): MomentCaption {
  if (Math.abs(ms - birthMs) < MINUTE) return { kind: 'birth' };
  const at = DateTime.fromMillis(ms, { zone });
  const now = DateTime.fromMillis(nowMs, { zone });
  if (at.hasSame(now, 'day')) return { kind: 'today' };
  const near = milestones.find((m) => Math.abs(m.ms - ms) < MILESTONE_TOLERANCE_MS);
  if (near) return { kind: 'milestone', id: near.id };
  const birth = DateTime.fromMillis(birthMs, { zone });
  if (ms < birthMs + DAY) return { kind: 'firstDay' };
  // The whole birthday counts, including the morning before the birth time (age would still read N−1 then).
  if (at.year > birth.year && at.month === birth.month && at.day === birth.day) return { kind: 'birthday', age: at.year - birth.year };
  return ms > nowMs ? { kind: 'future', yearOfLife: ageYears + 1 } : { kind: 'past', yearOfLife: ageYears + 1 };
}

/** English ordinal suffix (1st, 2nd, 3rd, 4th, 11th, 21st …). */
export function ordinal(n: number): string {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] ?? s[v] ?? s[0] ?? 'th'}`;
}
