import { signNameOf } from '../../../astro/angles';
import { dirWord, whereText } from '../../../i18n/skyCopy';
import { t } from '../../../i18n/strings';
import type { CompassScene, SceneBody, SceneStar } from '../../../lib/compassScene';
import { nodeGlyph, planetGlyph } from '../../../lib/planetGlyphs';
import { bodyColor, inkFor } from '../../../lib/skyPalette';
import { dir8, moonLitPath } from '../../../lib/skyWords';
import { signGlyph } from '../../../lib/signs';

/** Sign and degree of a body in the chosen zodiac. */
export interface BodySign {
  signIndex: number;
  degree: number;
}

/** Props for {@link CompassObjects}. */
export interface CompassObjectsProps {
  scene: CompassScene;
  moonPhaseDeg: number;
  ascSignIndex: number;
  ascAzimuth: number;
  bodySigns: ReadonlyMap<string, BodySign>;
  k: number;
  selectedId: string | null;
  highlight: readonly string[];
  tabIndexFor: (id: string) => 0 | -1;
  focusedOn: (id: string) => void;
  onSelect: (id: string) => void;
}

/** Stars, planets and nodes, and the ASC pill: each a keyboard-reachable button with a spoken position. */
export function CompassObjects(props: CompassObjectsProps) {
  const { scene, k } = props;
  return (
    <>
      <g className="sky-leaders" aria-hidden="true">
        {scene.bodies
          .filter((b) => Math.hypot(b.x - b.trueX, b.y - b.trueY) > 3)
          .map((b) => (
            <line key={b.id} x1={b.trueX} y1={b.trueY} x2={b.x} y2={b.y} />
          ))}
      </g>
      {scene.stars.map((s) => (
        <StarMark key={s.id} star={s} {...props} />
      ))}
      <AscPill {...props} />
      {scene.bodies.map((b) => (
        <BodyMark key={b.id} body={b} {...props} k={k} />
      ))}
    </>
  );
}

function objClass(id: string, below: boolean, p: CompassObjectsProps, kind: string): string {
  return `obj obj--${kind}${below ? ' is-below' : ''}${p.selectedId === id ? ' is-selected' : ''}${p.highlight.includes(id) ? ' is-highlight' : ''}`;
}

function activate(p: CompassObjectsProps, id: string): { onClick: () => void; onFocus: () => void } {
  return { onClick: () => p.onSelect(id), onFocus: () => p.focusedOn(id) };
}

function StarMark({ star, ...p }: CompassObjectsProps & { star: SceneStar }) {
  const where = whereText(star.position.azimuth, star.position.altitude);
  const label = star.yogatara !== null ? t('objStarYoga', { name: star.name, n: star.yogatara, where }) : t('objStar', { name: star.name, where });
  return (
    <g transform={`translate(${star.x.toFixed(1)},${star.y.toFixed(1)})`} className={objClass(star.id, star.below, p, 'star')} style={{ opacity: star.opacity }} role="button" aria-label={label} tabIndex={p.tabIndexFor(star.id)} data-roving-id={star.id} {...activate(p, star.id)}>
      <circle r={9 * p.k} className="obj-hit" />
      <circle r={7 * p.k} className="obj-halo" />
      <circle r={star.r} className="star-dot" />
      {star.showName ? (
        <text x={5 * p.k} y={3.2 * p.k} fontSize={9.5 * p.k} className="obj-label">
          {star.name}
        </text>
      ) : null}
      {star.yogatara !== null && !(star.below && p.k >= 1.45) ? (
        <text x={-4 * p.k} y={-4 * p.k} fontSize={8.5 * p.k} textAnchor="end" className="yoga-num">
          {star.yogatara}
        </text>
      ) : null}
    </g>
  );
}

function BodyMark({ body, ...p }: CompassObjectsProps & { body: SceneBody }) {
  const sign = p.bodySigns.get(body.id);
  const where = whereText(body.position.azimuth, body.position.altitude);
  const label = t('objPlanet', { name: t(`planet${body.id}`), where, sign: sign ? signNameOf(sign.signIndex) : '', deg: Math.floor(sign?.degree ?? 0) });
  const color = bodyColor(body.id);
  const glyph = body.id === 'Rahu' || body.id === 'Ketu' ? nodeGlyph(body.id) : planetGlyph(body.id);
  return (
    <g transform={`translate(${body.x.toFixed(1)},${body.y.toFixed(1)})`} className={objClass(body.id, body.below, p, 'body')} role="button" aria-label={label} tabIndex={p.tabIndexFor(body.id)} data-roving-id={body.id} {...activate(p, body.id)}>
      <circle r={Math.max(body.r + 4, 12 * p.k)} className="obj-hit" />
      <circle r={body.r + 5} className="obj-halo" />
      {body.id === 'Sun' ? <circle r={body.r * 1.7} className="sun-corona" filter="url(#soft-blur)" /> : null}
      {body.id === 'Moon' ? (
        <>
          <circle r={body.r} className="obj-disc" fill="#2a2d3d" />
          <path d={moonLitPath(0, 0, body.r, p.moonPhaseDeg)} className="moon-lit" />
        </>
      ) : (
        <>
          <circle r={body.r} className="obj-disc" fill={color} />
          {body.id === 'Sun' ? null : (
            <text fontSize={10.5 * p.k} textAnchor="middle" dominantBaseline="central" className="glyph obj-glyph" fill={inkFor(color)}>
              {glyph}
            </text>
          )}
        </>
      )}
      {body.label ? (
        <text x={body.label.dx} y={body.label.dy} fontSize={10.5 * p.k} textAnchor={body.label.anchor} className="obj-label">
          {t(`planet${body.id}`)}
        </text>
      ) : null}
    </g>
  );
}

function AscPill(p: CompassObjectsProps) {
  const fs = 9.5 * p.k;
  const sign = signNameOf(p.ascSignIndex);
  return (
    <g
      transform={`translate(${p.scene.asc.x.toFixed(1)},${p.scene.asc.y.toFixed(1)})`}
      className={objClass('ASC', false, p, 'point')}
      role="button"
      aria-label={t('objAsc', { sign, dir: dirWord(dir8(p.ascAzimuth)) })}
      tabIndex={p.tabIndexFor('ASC')}
      data-roving-id="ASC"
      {...activate(p, 'ASC')}
    >
      <circle r={fs * 2.4} className="obj-hit" />
      <circle r={fs * 2.5} className="obj-halo" />
      <rect x={-fs * 2.3} y={-fs * 0.85} width={fs * 4.6} height={fs * 1.7} rx={7} className="asc-pill" />
      <text fontSize={fs} textAnchor="middle" dominantBaseline="central" className="asc-text">
        {`${t('skyAsc')} ${signGlyph(sign)}`}
      </text>
    </g>
  );
}
