import type { InfluenceTone } from '../../astro/influence';
import { trimSegment } from '../../lib/skyLayout';
import { TONE_SIGN } from '../insight/ToneTag';

const TONES: readonly InfluenceTone[] = ['supportive', 'mixed', 'challenging'];

/** Arrowhead markers, one per tone; ids are prefixed so two SVGs on a page never clash. */
export function InfluenceMarkers({ prefix }: { prefix: string }) {
  return (
    <>
      {TONES.map((tone) => (
        <marker key={tone} id={`${prefix}-arrow-${tone}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse" markerUnits="strokeWidth">
          <path d="M0,0L10,5L0,10Z" className={`arrow arrow--${tone}`} />
        </marker>
      ))}
    </>
  );
}

/** One influence line from a body to the focused sign. */
export interface InfluenceLine {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  kind: 'occupies' | 'drishti' | 'aspect';
  tone: InfluenceTone;
}

/** Props for {@link InfluenceArrows}. */
export interface InfluenceArrowsProps {
  lines: readonly InfluenceLine[];
  prefix: string;
  /** User units per CSS px, so strokes and tags keep their on-screen size. */
  k: number;
}

/** Solid lines for bodies in the sign, dashed for aspects; arrowheads and a +/±/− tag by tone. */
export function InfluenceArrows({ lines, prefix, k }: InfluenceArrowsProps) {
  const scale = Math.min(k, 1.8);
  return (
    <g className="infl-group" aria-hidden="true">
      {lines.map((l) => {
        const s = trimSegment(l.x1, l.y1, l.x2, l.y2, 9 * scale);
        const kind = l.kind === 'occupies' ? 'occupy' : 'aspect';
        return (
          <g key={`${l.id}-${l.kind}`} className={`infl infl--${kind} infl--${l.tone}`}>
            <line x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2} strokeWidth={2 * scale} markerEnd={`url(#${prefix}-arrow-${l.tone})`} />
            {s.length > 40 * scale ? (
              <text x={l.x1 + (l.x2 - l.x1) * 0.42} y={l.y1 + (l.y2 - l.y1) * 0.42} fontSize={11 * scale} textAnchor="middle" dominantBaseline="central">
                {TONE_SIGN[l.tone]}
              </text>
            ) : null}
          </g>
        );
      })}
    </g>
  );
}
