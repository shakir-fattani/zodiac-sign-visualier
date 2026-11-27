import { signNameOf } from '../../../astro/angles';
import { t } from '../../../i18n/strings';
import type { AstrolabeScene, DialPoint } from '../../../lib/astrolabeScene';
import { formatDegreeInSign } from '../../../lib/degrees';
import { nodeGlyph, planetGlyph } from '../../../lib/planetGlyphs';
import { bodyColor, inkFor } from '../../../lib/skyPalette';

/** Props for {@link AstrolabeBodies}. */
export interface AstrolabeBodiesProps {
  scene: AstrolabeScene;
  discR: number;
  k: number;
  selectedId: string | null;
  highlight: readonly string[];
  tabIndexFor: (id: string) => 0 | -1;
  focusedOn: (id: string) => void;
  onSelect: (id: string) => void;
}

const glyphOf = (id: string): string => (id === 'Rahu' || id === 'Ketu' ? nodeGlyph(id) : planetGlyph(id as Parameters<typeof planetGlyph>[0]));

/** Natal ghosts, today's planets on their tracks, and the ASC / MC pins (keyboard-reachable buttons). */
export function AstrolabeBodies(p: AstrolabeBodiesProps) {
  const { scene, discR, k } = p;
  const pin = Math.min(1.9, Math.max(1, k * 0.9));
  const cls = (id: string): string => `obj${p.selectedId === id ? ' is-selected' : ''}${p.highlight.includes(id) ? ' is-highlight' : ''}`;
  const handlers = (id: string) => ({ onClick: () => p.onSelect(id), onFocus: () => p.focusedOn(id), tabIndex: p.tabIndexFor(id), 'data-roving-id': id, role: 'button' as const });
  return (
    <>
      <g className="astro-ghosts">
        {scene.ghosts.map((g) => (
          <g key={g.id} className={`ghost${g.id === 'Sun' || g.id === 'Moon' ? ' ghost--key' : ''}${p.highlight.includes(g.id) ? ' is-highlight' : ''}`} transform={`translate(${g.x.toFixed(1)},${g.y.toFixed(1)}) scale(${Math.min(2, Math.max(1, k)).toFixed(2)})`}>
            <title>{t('ghostTitle', { body: t(`planet${g.id as 'Sun'}`), sign: signNameOf(Math.floor(g.lon / 30)), deg: formatDegreeInSign(g.lon % 30) })}</title>
            <circle r={9} />
            <text textAnchor="middle" dominantBaseline="central" className="glyph">
              {glyphOf(g.id)}
            </text>
          </g>
        ))}
        <g className="astro-natal-asc" transform={`translate(${scene.natalAsc.x.toFixed(1)},${scene.natalAsc.y.toFixed(1)})`}>
          <path d="M0,-5L5,0L0,5L-5,0Z" />
        </g>
      </g>
      <g aria-hidden="true">
        <Axis d={scene.ascAxis} cls="astro-axis" />
        <Axis d={scene.mcAxis} cls="astro-axis astro-axis--mc" />
        {scene.bodies.map((b) => (
          <g key={b.id}>
            <line {...b.tick} className="astro-exact" />
            <line {...b.leader} className="leader" />
          </g>
        ))}
      </g>
      {scene.bodies.map((b) => {
        const color = bodyColor(b.id);
        return (
          <g key={b.id} transform={`translate(${b.x.toFixed(1)},${b.y.toFixed(1)})`} className={cls(b.id)} aria-label={`${t(`planet${b.id}`)} · ${signNameOf(Math.floor(b.lon / 30))} ${formatDegreeInSign(b.lon % 30)}`} {...handlers(b.id)}>
            <circle r={discR + 4} className="obj-hit" />
            <circle r={discR + 5} className="obj-halo" />
            <circle r={discR} fill={color} className="obj-disc" />
            <text fontSize={discR * 1.1} textAnchor="middle" dominantBaseline="central" className="glyph obj-glyph" fill={inkFor(color)}>
              {glyphOf(b.id)}
            </text>
          </g>
        );
      })}
      <Pin at={scene.ascPin} id="ASC" label={t('skyAsc')} aria={t('objAsc', { sign: signNameOf(Math.floor(scene.asc / 30)), dir: t('dirEast') })} scale={pin} className={`${cls('ASC')} pin--asc`} handlers={handlers('ASC')} />
      <Pin at={scene.mcPin} id="MC" label={t('angleMc')} aria={t('objMc', { sign: signNameOf(Math.floor(scene.mc / 30)) })} scale={pin} className={`${cls('MC')} pin--mc`} handlers={handlers('MC')} />
    </>
  );
}

function Axis({ d, cls }: { d: { x1: number; y1: number; x2: number; y2: number }; cls: string }) {
  return <line {...d} className={cls} />;
}

interface PinProps {
  at: DialPoint;
  id: string;
  label: string;
  aria: string;
  scale: number;
  className: string;
  handlers: Record<string, unknown>;
}

function Pin({ at, label, aria, scale, className, handlers }: PinProps) {
  const w = label.length > 2 ? 52 : 44;
  return (
    <g transform={`translate(${at.x.toFixed(1)},${at.y.toFixed(1)}) scale(${scale.toFixed(2)})`} className={className} aria-label={aria} {...handlers}>
      <circle r={20} className="obj-hit" />
      <circle r={22} className="obj-halo" />
      <rect x={-w / 2} y={-11} width={w} height={22} rx={8} className="pin-rect" />
      <text textAnchor="middle" dominantBaseline="central" className="pin-text">
        {label}
      </text>
    </g>
  );
}
