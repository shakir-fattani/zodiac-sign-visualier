import { useEffect, useMemo, useRef, useState } from 'react';
import { laneResolvable, signLanes, type LaneBody, type LaneSegment, type LaneSystem } from '../astro/moment';
import type { NodeType } from '../astro/nodes';
import { laneCovers, laneInterval, laneRequest, type LaneCoverage } from '../lib/laneWindow';
import type { ScaleBounds, ScaleView } from '../lib/timeScale';

/** Bodies drawn as lanes, top to bottom. */
export const LANE_BODIES: readonly LaneBody[] = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto', 'Rahu', 'Ketu'];

/** A computed lane: what it covers and its sign segments. */
export interface LaneEntry extends LaneCoverage {
  system: LaneSystem;
  /** Node model the Rahu/Ketu segments were computed with. */
  nodeType: NodeType;
  segments: LaneSegment[];
}

/** Lanes for the visible window, filled in over a few timeouts. */
export interface LaneCache {
  /** The cached lane for a body (may be from a slightly older window while recomputing). */
  get: (body: LaneBody) => LaneEntry | undefined;
  /** Whether a body changes sign slowly enough to draw at this zoom. */
  resolvable: (body: LaneBody) => boolean;
  /** Bumps whenever a lane is (re)computed, so canvases can redraw. */
  version: number;
}

/** Time budget per timeout slice, so lane sampling never blocks a frame for long. */
const SLICE_BUDGET_MS = 8;

/**
 * Memoised sign lanes per (window, zoom, zodiac): a padded window is computed once and reused while panning inside it.
 * Stale lanes are recomputed in setTimeout slices of about {@link SLICE_BUDGET_MS}, outside the render and frame loop.
 */
export function useLaneCache(view: ScaleView, widthPx: number, bounds: ScaleBounds, system: LaneSystem, nodeType: NodeType): LaneCache {
  const entries = useRef<ReadonlyMap<LaneBody, LaneEntry>>(new Map());
  const [version, setVersion] = useState(0);
  const interval = laneInterval(view, widthPx);

  useEffect(() => {
    let timer = 0;
    let cancelled = false;
    const slice = (): void => {
      if (cancelled) return;
      const t0 = performance.now();
      let changed = false;
      for (const body of LANE_BODIES) {
        if (!laneResolvable(body, interval)) continue;
        const cached = entries.current.get(body);
        if (cached && cached.system === system && cached.nodeType === nodeType && laneCovers(cached, view, widthPx, bounds)) continue;
        const req = laneRequest(view, widthPx, bounds);
        if (!req) return;
        const segments = signLanes(body, new Date(req.startMs), new Date(req.endMs), { samples: req.samples, system, nodeType, refine: req.refine });
        entries.current = new Map(entries.current).set(body, { ...req, system, nodeType, segments });
        changed = true;
        if (performance.now() - t0 > SLICE_BUDGET_MS) break;
      }
      if (!changed) return;
      setVersion((v) => v + 1);
      timer = window.setTimeout(slice, 0);
    };
    timer = window.setTimeout(slice, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [view, widthPx, bounds, system, nodeType, interval]);

  // A stable handle per (system, node model, zoom, version), so canvases only redraw when lanes actually change.
  return useMemo(
    () => ({
      get: (body: LaneBody) => {
        const e = entries.current.get(body);
        return e && e.system === system && e.nodeType === nodeType ? e : undefined;
      },
      resolvable: (body: LaneBody) => laneResolvable(body, interval),
      version,
    }),
    [system, nodeType, interval, version],
  );
}
