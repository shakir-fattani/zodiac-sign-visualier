import { useMemo, useRef } from 'react';
import type { SignInfluence } from '../../astro/influence';
import type { ZodiacSystem } from '../../astro/sky';
import { t } from '../../i18n/strings';
import { useElementWidth } from '../../hooks/useElementWidth';
import { useRovingFocus } from '../../hooks/useRovingFocus';
import { ASTRO_R, astrolabeScene } from '../../lib/astrolabeScene';
import { skyGradient } from '../../lib/skyPalette';
import { AstrolabeBodies } from './astrolabe/AstrolabeBodies';
import { AstrolabeRing } from './astrolabe/AstrolabeRing';
import { InfluenceArrows, InfluenceMarkers, type InfluenceLine } from './InfluenceArrows';
import { pointerBindings, type RotateBindings } from './SkyCompass';
import { useNonPassiveWheel } from '../../hooks/useNonPassiveWheel';
import type { SkyFrame } from './useSkyFrame';

const HALF = ASTRO_R.rim + 30;
const ORDER = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto', 'Rahu', 'Ketu', 'ASC', 'MC'];

/** Props for {@link AstrolabeDial}. */
export interface AstrolabeDialProps {
  frame: SkyFrame;
  zodiac: ZodiacSystem;
  rotationDeg: number;
  focusIdx: number;
  risingIdx: number;
  influence: SignInfluence;
  /** Natal longitudes in the chosen zodiac (bodies) and the natal ASC. */
  natal: Readonly<Record<string, number>>;
  natalAsc: number;
  selectedId: string | null;
  highlight: readonly string[];
  onSelect: (id: string | null) => void;
  bindRotate: RotateBindings;
}

/** Zodiac ring turned so the ASC sits at 9 o'clock; today's planets ride it, your birth chart sits inside as ghosts. */
export function AstrolabeDial(props: AstrolabeDialProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  useNonPassiveWheel(svgRef, props.bindRotate.onWheel);
  const width = useElementWidth(svgRef);
  const k = Math.min(2.4, Math.max(0.9, (2 * HALF) / width));
  const discR = Math.min(22, Math.max(12, 11 * k));
  const scene = useMemo(
    () => astrolabeScene(props.frame, { zodiac: props.zodiac, rotationDeg: props.rotationDeg, natal: props.natal, natalAsc: props.natalAsc, discR }),
    [props.frame, props.zodiac, props.rotationDeg, props.natal, props.natalAsc, discR],
  );
  const roving = useRovingFocus<SVGGElement>(ORDER, (id) => props.onSelect(id), () => props.onSelect(null));
  const target = scene.signs[props.focusIdx]?.mid ?? { x: 0, y: 0 };
  const lines: InfluenceLine[] = props.influence.influences.flatMap((inf) => {
    const b = scene.bodies.find((x) => x.id === inf.body);
    return b ? [{ id: inf.body, x1: b.x, y1: b.y, x2: target.x, y2: target.y, kind: inf.kind, tone: inf.tone }] : [];
  });

  return (
    <div className="dial-svg-wrap">
      <svg ref={svgRef} viewBox={`${-HALF} ${-HALF} ${2 * HALF} ${2 * HALF}`} className="dial-svg astro" role="group" aria-label={t('skyAstrolabeTitle')} {...pointerBindings(props.bindRotate)}>
        <defs>
          <InfluenceMarkers prefix="astro" />
        </defs>
        <AstrolabeRing
          scene={scene}
          rotationDeg={props.rotationDeg}
          skyColor={skyGradient(props.frame.sunAltitude).zenith}
          focusIdx={props.focusIdx}
          risingIdx={props.risingIdx}
          k={k}
          zodiacWord={props.zodiac === 'sidereal' ? t('lagnaWord') : t('risingWord')}
        />
        <InfluenceArrows lines={lines} prefix="astro" k={k} />
        <g ref={roving.containerRef} role="group" aria-label={t('astrolabeObjectsLabel')} onKeyDown={roving.onKeyDown}>
          <AstrolabeBodies
            scene={scene}
            discR={discR}
            k={k}
            selectedId={props.selectedId}
            highlight={props.highlight}
            tabIndexFor={roving.tabIndexFor}
            focusedOn={roving.focusedOn}
            onSelect={(id) => props.onSelect(id)}
          />
        </g>
      </svg>
    </div>
  );
}
