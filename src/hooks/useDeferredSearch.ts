import { useEffect, useState } from 'react';
import { firstOfCycles, ingressesInto, returnGapMs } from '../astro/milestones';
import type { LaneBody, LaneSystem } from '../astro/moment';
import type { NodeType } from '../astro/nodes';

const YEAR_MS = 365.2425 * 86_400_000;
/** Each timeout slice searches this many years, so a 100-year search never blocks the page for long. */
const SLICE_YEARS = 4;

/** Finished searches, shared across components and re-renders (results are pure functions of the key). */
const cache = new Map<string, number[]>();

/** What to search: every ingress of `body` into `signIndex` across [fromMs, untilMs]. */
export interface IngressSearch {
  body: LaneBody;
  signIndex: number;
  fromMs: number;
  untilMs: number;
  system: LaneSystem;
  nodeType: NodeType;
  /** Keep only the first entry of each cycle (sign returns). */
  returnsOnly?: boolean;
}

function keyOf(s: IngressSearch): string {
  return [s.body, s.signIndex, s.fromMs, s.untilMs, s.system, s.nodeType, s.returnsOnly ? 'r' : 'i'].join('|');
}

/**
 * Ingress (or sign-return) instants for a search, computed outside the frame loop in setTimeout slices and memoised by
 * key. Returns null while the search is running; `null` input skips the search.
 */
export function useIngressSearch(search: IngressSearch | null): number[] | null {
  const key = search ? keyOf(search) : null;
  const [result, setResult] = useState<{ key: string; times: number[] } | null>(null);

  useEffect(() => {
    if (!search || !key) return undefined;
    const hit = cache.get(key);
    if (hit) {
      setResult({ key, times: hit });
      return undefined;
    }
    let cancelled = false;
    let timer = 0;
    let found: number[] = [];
    let start = search.fromMs;
    const slice = (): void => {
      if (cancelled) return;
      const end = Math.min(search.untilMs, start + SLICE_YEARS * YEAR_MS);
      found = [...found, ...ingressesInto(search.body, search.signIndex, start, end, { system: search.system, nodeType: search.nodeType })];
      start = end;
      if (start < search.untilMs) {
        timer = window.setTimeout(slice, 0);
        return;
      }
      const times = search.returnsOnly ? firstOfCycles(found, returnGapMs(search.body)) : found;
      cache.set(key, times);
      setResult({ key, times });
    };
    timer = window.setTimeout(slice, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
    // `key` captures every field of `search`, so it is the only dependency needed.
  }, [key]);

  return result && result.key === key ? result.times : null;
}
