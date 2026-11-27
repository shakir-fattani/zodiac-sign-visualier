import { MS, type ScaleBounds, type ScaleView } from './timeScale';

/** About one lane sample per this many pixels (spec Amendment 1). */
export const LANE_PX_PER_SAMPLE = 4;
const MIN_SAMPLES = 24;
const MAX_SAMPLES = 900;
/** A cached lane stays valid while its window is at most this many view spans wide. */
const MAX_COVER_SPANS = 5;
/** …and its sampling is at most this much coarser than the target. */
const MAX_COARSENESS = 1.6;

/** Sampling interval for lanes drawn across a view `widthPx` wide. */
export function laneInterval(view: ScaleView, widthPx: number): number {
  return view.spanMs / Math.max(40, widthPx / LANE_PX_PER_SAMPLE);
}

/** One lane computation: a padded window around the view, so panning reuses it. */
export interface LaneRequest {
  startMs: number;
  endMs: number;
  samples: number;
  intervalMs: number;
  /** Bisect sign changes when zoomed to a month or less. */
  refine: boolean;
}

/** The padded window (one view span either side, clamped to the lifetime) to compute for a view; null if empty. */
export function laneRequest(view: ScaleView, widthPx: number, bounds: ScaleBounds): LaneRequest | null {
  const startMs = Math.max(bounds.minMs, view.startMs - view.spanMs);
  const endMs = Math.min(bounds.maxMs, view.startMs + 2 * view.spanMs);
  if (!(endMs > startMs)) return null;
  const target = laneInterval(view, widthPx);
  const samples = Math.round(Math.min(MAX_SAMPLES, Math.max(MIN_SAMPLES, (endMs - startMs) / target)));
  return { startMs, endMs, samples, intervalMs: (endMs - startMs) / samples, refine: view.spanMs <= MS.month * 1.01 };
}

/** What a cached lane covers. */
export interface LaneCoverage {
  startMs: number;
  endMs: number;
  intervalMs: number;
  refine: boolean;
}

/** Whether a cached lane still serves the view: it covers the visible part of the lifetime at a fine enough sampling. */
export function laneCovers(entry: LaneCoverage, view: ScaleView, widthPx: number, bounds: ScaleBounds): boolean {
  const v0 = Math.max(view.startMs, bounds.minMs);
  const v1 = Math.min(view.startMs + view.spanMs, bounds.maxMs);
  const wantRefine = view.spanMs <= MS.month * 1.01;
  return (
    entry.startMs <= v0 &&
    entry.endMs >= v1 &&
    entry.endMs - entry.startMs <= view.spanMs * MAX_COVER_SPANS &&
    entry.intervalMs <= laneInterval(view, widthPx) * MAX_COARSENESS &&
    (!wantRefine || entry.refine)
  );
}
