import { DateTime } from 'luxon';
import { birthdayAt, nextBirthday, sameTimeNextYear } from '../astro/milestones';
import type { ScaleBounds } from './timeScale';

/** Ages offered as one-tap jumps. */
export const JUMP_AGES = [30, 40, 50] as const;

/** A one-tap jump. */
export type JumpTarget =
  | { id: 'today'; ms: number }
  | { id: 'nextYear'; ms: number; year: number }
  | { id: 'birthday'; ms: number; age: number }
  | { id: 'age'; ms: number; age: number; year: number };

/**
 * One-tap jumps: today, the same time next year, the next birthday and ages 30/40/50 — birthdays land exactly on the
 * birth wall-clock time in the birth zone. Targets past the lifetime are left out.
 */
export function jumpTargets(birthMs: number, zone: string, nowMs: number, bounds: ScaleBounds): JumpTarget[] {
  const now = Math.min(bounds.maxMs, Math.max(bounds.minMs, nowMs));
  const yearOf = (ms: number): number => DateTime.fromMillis(ms, { zone }).year;
  const nextYear = sameTimeNextYear(now, zone);
  const bday = nextBirthday(birthMs, zone, now);
  const out: JumpTarget[] = [
    { id: 'today', ms: now },
    { id: 'nextYear', ms: nextYear, year: yearOf(nextYear) },
    { id: 'birthday', ms: bday.ms, age: bday.age },
    ...JUMP_AGES.map((age) => {
      const ms = birthdayAt(birthMs, zone, age);
      return { id: 'age' as const, ms, age, year: yearOf(ms) };
    }),
  ];
  return out.filter((j) => j.ms >= bounds.minMs && j.ms <= bounds.maxMs);
}

/** Wall-clock date (yyyy-MM-dd) and time (HH:mm) in a zone → instant, or null when the input is malformed. */
export function zonedInputToMs(date: string, time: string, zone: string): number | null {
  const d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  const tm = /^(\d{2}):(\d{2})/.exec(time || '12:00');
  if (!d || !tm) return null;
  const dt = DateTime.fromObject(
    { year: Number(d[1]), month: Number(d[2]), day: Number(d[3]), hour: Number(tm[1]), minute: Number(tm[2]) },
    { zone },
  );
  return dt.isValid ? dt.toMillis() : null;
}

/** An instant → the zone's wall-clock date and time, for prefilling inputs. */
export function msToZonedInput(ms: number, zone: string): { date: string; time: string } {
  const dt = DateTime.fromMillis(ms, { zone });
  return { date: dt.toFormat('yyyy-MM-dd'), time: dt.toFormat('HH:mm') };
}
