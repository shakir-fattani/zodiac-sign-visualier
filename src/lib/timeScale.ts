import { DateTime, type DurationLikeObject } from 'luxon';

/** Milliseconds per unit (calendar-average for months/years; used only for spans, never for tick placement). */
export const MS = {
  minute: 60_000,
  hour: 3_600_000,
  day: 86_400_000,
  week: 7 * 86_400_000,
  month: 30.436875 * 86_400_000,
  year: 365.2425 * 86_400_000,
} as const;

/** Lifetime covered by the scale. */
export const LIFESPAN_YEARS = 100;

/** A named zoom level: the time span visible across the scale's width. */
export interface ZoomLevel {
  id: string;
  spanMs: number;
}

/** Zoom levels from the whole lifespan down to one hour (spec Amendment 1). */
export const ZOOM_LEVELS: readonly ZoomLevel[] = [
  { id: '100y', spanMs: 100 * MS.year },
  { id: '20y', spanMs: 20 * MS.year },
  { id: '5y', spanMs: 5 * MS.year },
  { id: '1y', spanMs: MS.year },
  { id: '3mo', spanMs: 3 * MS.month },
  { id: '1mo', spanMs: MS.month },
  { id: '1wk', spanMs: MS.week },
  { id: '1d', spanMs: MS.day },
  { id: '6h', spanMs: 6 * MS.hour },
  { id: '1h', spanMs: MS.hour },
];

/** The visible window of the scale. */
export interface ScaleView {
  startMs: number;
  spanMs: number;
}

/** The scale's allowed range [birth, birth + 100 y]. */
export interface ScaleBounds {
  minMs: number;
  maxMs: number;
}

/** Bounds for a lifetime scale starting at the birth instant, computed in the birth zone. */
export function lifetimeBounds(birthMs: number, zone: string): ScaleBounds {
  const max = DateTime.fromMillis(birthMs, { zone }).plus({ years: LIFESPAN_YEARS }).toMillis();
  return { minMs: birthMs, maxMs: max };
}

/** Clamps a number into [min, max]. */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Clamps a span to [1 h, lifetime]. */
export function clampSpan(spanMs: number, bounds: ScaleBounds): number {
  const total = bounds.maxMs - bounds.minMs;
  const minSpan = ZOOM_LEVELS[ZOOM_LEVELS.length - 1]?.spanMs ?? MS.hour;
  return clamp(spanMs, Math.min(minSpan, total), total);
}

/** Keeps the view inside the bounds and its span between 1 h and the full lifespan. */
export function clampView(view: ScaleView, bounds: ScaleBounds): ScaleView {
  const spanMs = clampSpan(view.spanMs, bounds);
  return { spanMs, startMs: clamp(view.startMs, bounds.minMs, bounds.maxMs - spanMs) };
}

/** Pixel x for a time within a view of `width` px. */
export function timeToX(t: number, view: ScaleView, width: number): number {
  return ((t - view.startMs) / view.spanMs) * width;
}

/** Time at pixel x within a view of `width` px. */
export function xToTime(x: number, view: ScaleView, width: number): number {
  return view.startMs + (x / width) * view.spanMs;
}

/** Zooms to `spanMs` keeping `anchorMs` at the same screen position, then clamps. */
export function zoomAround(view: ScaleView, spanMs: number, anchorMs: number, bounds: ScaleBounds): ScaleView {
  const fraction = (anchorMs - view.startMs) / view.spanMs;
  const span = clampSpan(spanMs, bounds); // clamp first so the anchor keeps its pixel position
  return clampView({ spanMs: span, startMs: anchorMs - fraction * span }, bounds);
}

/** Pans the view by `deltaMs`, then clamps. */
export function panBy(view: ScaleView, deltaMs: number, bounds: ScaleBounds): ScaleView {
  return clampView({ ...view, startMs: view.startMs + deltaMs }, bounds);
}

/** Index of the zoom level closest (in log scale) to a span. */
export function nearestLevelIndex(spanMs: number): number {
  let best = 0;
  ZOOM_LEVELS.forEach((level, i) => {
    const bestLevel = ZOOM_LEVELS[best];
    if (bestLevel && Math.abs(Math.log(level.spanMs / spanMs)) < Math.abs(Math.log(bestLevel.spanMs / spanMs))) best = i;
  });
  return best;
}

/** The next zoom level in (direction 1) or out (direction −1) from the current span. */
export function steppedLevel(spanMs: number, direction: 1 | -1): ZoomLevel {
  const idx = clamp(nearestLevelIndex(spanMs) + direction, 0, ZOOM_LEVELS.length - 1);
  return ZOOM_LEVELS[idx] ?? (ZOOM_LEVELS[0] as ZoomLevel);
}

/** True when the view is at day zoom or finer, where the cursor resolves to minutes. */
export function isFineZoom(view: ScaleView): boolean {
  return view.spanMs <= MS.day * 1.5;
}

/** Arrow-key step: one hour below day zoom, otherwise one day. */
export function keyStepMs(view: ScaleView): number {
  return view.spanMs < MS.day * 0.75 ? MS.hour : MS.day;
}

/**
 * Snaps a cursor time: to whole minutes at day zoom or finer, otherwise to the birth's local wall-clock time on the
 * nearest calendar day in the birth zone (so the age readout moves in clean day steps across DST changes).
 */
export function snapCursor(t: number, view: ScaleView, birthMs: number, zone: string): number {
  if (isFineZoom(view)) return Math.round(t / MS.minute) * MS.minute;
  const birth = DateTime.fromMillis(birthMs, { zone });
  const days = Math.round(DateTime.fromMillis(t, { zone }).diff(birth, 'days').days);
  return birth.plus({ days }).toMillis();
}

type TickUnit = 'years' | 'months' | 'days' | 'hours' | 'minutes';

interface TickStep {
  unit: TickUnit;
  count: number;
  approxMs: number;
  format: string;
}

const TICK_STEPS: readonly TickStep[] = [
  { unit: 'years', count: 10, approxMs: 10 * MS.year, format: 'yyyy' },
  { unit: 'years', count: 5, approxMs: 5 * MS.year, format: 'yyyy' },
  { unit: 'years', count: 1, approxMs: MS.year, format: 'yyyy' },
  { unit: 'months', count: 3, approxMs: 3 * MS.month, format: 'LLL yyyy' },
  { unit: 'months', count: 1, approxMs: MS.month, format: 'LLL yyyy' },
  { unit: 'days', count: 7, approxMs: MS.week, format: 'd LLL' },
  { unit: 'days', count: 1, approxMs: MS.day, format: 'd LLL' },
  { unit: 'hours', count: 6, approxMs: 6 * MS.hour, format: 'HH:mm' },
  { unit: 'hours', count: 1, approxMs: MS.hour, format: 'HH:mm' },
  { unit: 'minutes', count: 15, approxMs: 15 * MS.minute, format: 'HH:mm' },
  { unit: 'minutes', count: 5, approxMs: 5 * MS.minute, format: 'HH:mm' },
];

/** A labelled major tick. */
export interface MajorTick {
  t: number;
  label: string;
}

/** Tick marks for a view. */
export interface Ticks {
  major: MajorTick[];
  minor: number[];
}

/** Minimum pixel spacing between major and minor ticks. */
export const MAJOR_TICK_MIN_PX = 90;
export const MINOR_TICK_MIN_PX = 10;

/** Smallest step whose spacing is at least `minPx` (falls back to the coarsest step). */
function pickStep(view: ScaleView, width: number, minPx: number): TickStep {
  const fitting = TICK_STEPS.filter((s) => (s.approxMs / view.spanMs) * width >= minPx);
  return fitting[fitting.length - 1] ?? (TICK_STEPS[0] as TickStep);
}

const UNIT_START = { years: 'year', months: 'month', days: 'day', hours: 'hour', minutes: 'minute' } as const;

function alignedStart(t: number, step: TickStep, zone: string): DateTime {
  const unitStart = DateTime.fromMillis(t, { zone }).startOf(UNIT_START[step.unit]);
  const current = unitStart.get(UNIT_START[step.unit]);
  const base = step.unit === 'months' || step.unit === 'days' ? 1 : 0;
  const snapped = current - ((((current - base) % step.count) + step.count) % step.count);
  return unitStart.set({ [UNIT_START[step.unit]]: snapped }).startOf(UNIT_START[step.unit]);
}

/** Calendar steps (years/months/days): each tick recomputed from the base and re-anchored to local midnight. */
function calendarTicks(view: ScaleView, step: TickStep, zone: string, limit: number): number[] {
  const end = view.startMs + view.spanMs;
  const base = alignedStart(view.startMs, step, zone);
  const out: number[] = [];
  for (let k = 0; out.length < limit; k += 1) {
    const plus: DurationLikeObject = { [step.unit]: k * step.count };
    const t = base.plus(plus).startOf('day').toMillis();
    if (t > end) break;
    if (t >= view.startMs && out[out.length - 1] !== t) out.push(t);
  }
  return out;
}

/** Clock steps (hours/minutes): walk real time and keep instants on local wall-clock multiples (DST-safe). */
function clockTicks(view: ScaleView, step: TickStep, zone: string, limit: number): number[] {
  const unitMs = step.unit === 'hours' ? MS.hour : MS.minute;
  const end = view.startMs + view.spanMs;
  const out: number[] = [];
  for (let t = Math.floor(view.startMs / unitMs) * unitMs; t <= end && out.length < limit; t += unitMs) {
    const dt = DateTime.fromMillis(t, { zone });
    const onMultiple = step.unit === 'hours' ? dt.minute === 0 && dt.hour % step.count === 0 : dt.minute % step.count === 0;
    if (t >= view.startMs && onMultiple) out.push(t);
  }
  return out;
}

function stepTimes(view: ScaleView, step: TickStep, zone: string, limit: number): number[] {
  return step.unit === 'hours' || step.unit === 'minutes' ? clockTicks(view, step, zone, limit) : calendarTicks(view, step, zone, limit);
}

/** Labels ticks; a repeated label (the doubled hour when clocks fall back) gets its zone abbreviation appended. */
function labelTicks(times: readonly number[], format: string, zone: string): MajorTick[] {
  return times.map((t, i) => {
    const dt = DateTime.fromMillis(t, { zone });
    const label = dt.toFormat(format);
    const prev = i > 0 ? DateTime.fromMillis(times[i - 1] ?? t, { zone }).toFormat(format) : null;
    return { t, label: prev === label ? `${label} ${dt.offsetNameShort ?? ''}`.trim() : label };
  });
}

/** Calendar-aligned ticks (in the given zone) for a view drawn `width` px wide. */
export function computeTicks(view: ScaleView, width: number, zone: string): Ticks {
  const majorStep = pickStep(view, width, MAJOR_TICK_MIN_PX);
  const minorStep = pickStep(view, width, MINOR_TICK_MIN_PX);
  const maxTicks = Math.ceil(width / MINOR_TICK_MIN_PX) + 2;
  const major = labelTicks(stepTimes(view, majorStep, zone, maxTicks), majorStep.format, zone);
  const majorSet = new Set(major.map((m) => m.t));
  const minor = stepTimes(view, minorStep, zone, maxTicks).filter((t) => !majorSet.has(t));
  return { major, minor };
}
