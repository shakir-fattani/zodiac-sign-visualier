import type { InfluenceBody } from '../../astro/influence';

/** Which compass view is shown. */
export type SkyView = 'sky' | 'astrolabe';

/** What the object card is about. */
export type SkySelection = { kind: 'body'; id: InfluenceBody } | { kind: 'star'; id: string } | { kind: 'asc' } | { kind: 'mc' };

const BODY_IDS: readonly string[] = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto', 'Rahu', 'Ketu'];

/** Roving-focus id of a selection. */
export function selectionId(sel: SkySelection | null): string | null {
  if (!sel) return null;
  if (sel.kind === 'asc') return 'ASC';
  if (sel.kind === 'mc') return 'MC';
  return sel.id;
}

/** Selection for a roving-focus id (bodies, ASC, MC, otherwise a star id). */
export function selectionFromId(id: string): SkySelection {
  if (id === 'ASC') return { kind: 'asc' };
  if (id === 'MC') return { kind: 'mc' };
  if (BODY_IDS.includes(id)) return { kind: 'body', id: id as InfluenceBody };
  return { kind: 'star', id };
}
