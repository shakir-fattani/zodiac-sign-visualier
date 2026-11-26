import type { BirthInput } from '../astro/chart';
import type { NodeType } from '../astro/nodes';
import type { TimeOfDay } from '../astro/sensitivity';
import type { LocalDateTime } from '../astro/zone';
import { zoneForLocation } from '../astro/zone';

export type TimeMode = 'exact' | 'unknown' | 'range';
export type SystemMode = 'western' | 'vedic' | 'both';

export interface BirthFormFields {
  date: string;
  timeMode: TimeMode;
  time: string;
  timeFrom: string;
  timeTo: string;
  latitude: string;
  longitude: string;
  zone: string;
  /** Display label of the chosen place (empty when coordinates were typed). */
  placeLabel: string;
  forecastMonths: number;
  systemMode: SystemMode;
  nodeType: NodeType;
}

export interface BirthFormErrors {
  date?: string;
  time?: string;
  timeFrom?: string;
  timeTo?: string;
  latitude?: string;
  longitude?: string;
  place?: string;
}

function parseDateParts(date: string): { year: number; month: number; day: number } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date.trim());
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return null;
  return { year, month, day };
}

function parseTimeOfDay(value: string): TimeOfDay | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!m) return null;
  const hour = Number(m[1]);
  const minute = Number(m[2]);
  if (!Number.isInteger(hour) || hour < 0 || hour > 23) return null;
  if (!Number.isInteger(minute) || minute < 0 || minute > 59) return null;
  return { hour, minute };
}

function parseCoord(value: string, min: number, max: number): number | null {
  const n = Number(value.trim());
  if (!Number.isFinite(n) || n < min || n > max) return null;
  return n;
}

export function midpointTime(from: TimeOfDay, to: TimeOfDay): TimeOfDay {
  const start = from.hour * 60 + from.minute;
  const end = to.hour * 60 + to.minute;
  const mid = Math.floor((start + end) / 2);
  return { hour: Math.floor(mid / 60), minute: mid % 60 };
}

export function validateBirthForm(fields: BirthFormFields): BirthFormErrors {
  const errors: BirthFormErrors = {};
  if (!parseDateParts(fields.date)) errors.date = 'invalid';
  if (fields.timeMode === 'exact' && !parseTimeOfDay(fields.time)) errors.time = 'invalid';
  if (fields.timeMode === 'range') {
    const from = parseTimeOfDay(fields.timeFrom);
    const to = parseTimeOfDay(fields.timeTo);
    if (!from) errors.timeFrom = 'invalid';
    if (!to) errors.timeTo = 'invalid';
    if (from && to) {
      const start = from.hour * 60 + from.minute;
      const end = to.hour * 60 + to.minute;
      if (end <= start) errors.timeTo = 'before';
    }
  }
  const lat = parseCoord(fields.latitude, -90, 90);
  const lon = parseCoord(fields.longitude, -180, 180);
  if (lat === null) errors.latitude = 'invalid';
  if (lon === null) errors.longitude = 'invalid';
  return errors;
}

export function hasErrors(errors: BirthFormErrors): boolean {
  return Object.keys(errors).length > 0;
}

export function formToBirthInput(fields: BirthFormFields): BirthInput {
  const date = parseDateParts(fields.date);
  const lat = parseCoord(fields.latitude, -90, 90);
  const lon = parseCoord(fields.longitude, -180, 180);
  if (!date || lat === null || lon === null) throw new RangeError('Complete birth place and date');
  const zone = fields.zone.trim() || zoneForLocation(lat, lon);
  const base: BirthInput = {
    date,
    latitude: lat,
    longitude: lon,
    zone,
    nodeType: fields.nodeType,
  };
  if (fields.timeMode === 'unknown') return base;
  if (fields.timeMode === 'exact') {
    const time = parseTimeOfDay(fields.time);
    if (!time) throw new RangeError('Enter a valid birth time');
    return { ...base, time: { hour: time.hour, minute: time.minute } };
  }
  const from = parseTimeOfDay(fields.timeFrom);
  const to = parseTimeOfDay(fields.timeTo);
  if (!from || !to) throw new RangeError('Enter a valid time range');
  const mid = midpointTime(from, to);
  return { ...base, time: { hour: mid.hour, minute: mid.minute } };
}

export function rangeBoundsFromForm(fields: BirthFormFields): { from: TimeOfDay; to: TimeOfDay } | null {
  if (fields.timeMode !== 'range') return null;
  const from = parseTimeOfDay(fields.timeFrom);
  const to = parseTimeOfDay(fields.timeTo);
  if (!from || !to) return null;
  if (to.hour * 60 + to.minute <= from.hour * 60 + from.minute) return null;
  return { from, to };
}

/** Local wall time implied by the form (12:00 when unknown). */
export function localWallTimeFromFields(fields: BirthFormFields): LocalDateTime | null {
  const date = parseDateParts(fields.date);
  if (!date) return null;
  if (fields.timeMode === 'unknown') return { ...date, hour: 12, minute: 0 };
  if (fields.timeMode === 'exact') {
    const time = parseTimeOfDay(fields.time);
    if (!time) return null;
    return { ...date, hour: time.hour, minute: time.minute };
  }
  const from = parseTimeOfDay(fields.timeFrom);
  const to = parseTimeOfDay(fields.timeTo);
  if (!from || !to) return null;
  const mid = midpointTime(from, to);
  return { ...date, hour: mid.hour, minute: mid.minute };
}

export const FIXTURE_A: BirthFormFields = {
  date: '1998-10-05',
  timeMode: 'exact',
  time: '16:00',
  timeFrom: '10:00',
  timeTo: '13:00',
  latitude: '24.8607',
  longitude: '67.0011',
  zone: 'Asia/Karachi',
  placeLabel: 'Karachi, Sindh, PK',
  forecastMonths: 4,
  systemMode: 'both',
  nodeType: 'mean',
};