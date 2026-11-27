import { useNonPassiveWheel } from '../../hooks/useNonPassiveWheel';
import { useMemo, useRef, type PointerEvent } from 'react';
import type { SignInfluence } from '../../astro/influence';
import type { ZodiacSystem } from '../../astro/sky';
import { t } from '../../i18n/strings';
import { useElementWidth } from '../../hooks/useElementWidth';
import { useRovingFocus } from '../../hooks/useRovingFocus';
import { compassScene, RIM_FACTOR } from '../../lib/compassScene';
import { skyGradient } from '../../lib/skyPalette';
import { CompassBackdrop } from './compass/CompassBackdrop';
import { CompassEcliptic } from './compass/CompassEcliptic';
import { CompassObjects, type BodySign } from './compass/CompassObjects';
import { SkyObjectTable } from './compass/SkyObjectTable';
import { InfluenceArrows, InfluenceMarkers, type InfluenceLine } from './InfluenceArrows';
import type { SkyFrame } from './useSkyFrame';

/** Horizon radius in user units. */
const R = 220;
const HALF = Math.ceil(R * RIM_FACTOR) + 8;

/** Pointer handlers from {@link useDragRotate}. */
export interface RotateBindings {
  onPointerDown: (e: PointerEvent) => void;
  onPointerMove: (e: PointerEvent) => void;
  onPointerUp: (e: PointerEvent) => void;
  onPointerCancel: (e: PointerEvent) => void;
  /** Native wheel handler, attached non-passively by the dial (see useNonPassiveWheel). */
  onWheel: (e: WheelEvent) => void;
}

/** The pointer handlers only: the wheel is attached natively (React's onWheel is passive and cannot preventDefault). */
export function pointerBindings({ onWheel: _wheel, ...pointer }: RotateBindings): Omit<RotateBindings, 'onWheel'> {
  return pointer;
}

/** Props for {@link SkyCompass}. */
export interface SkyCompassProps {
  frame: SkyFrame;
  zodiac: ZodiacSystem;
  rotationDeg: number;
  showBelow: boolean;
  focusIdx: number;
  risingIdx: number;
  influence: SignInfluence;
  natalTropical: Readonly<Record<'Sun' | 'Moon' | 'ASC', number>>;
  natalTitles: Readonly<Record<'Sun' | 'Moon' | 'ASC', string>>;
  bodySigns: ReadonlyMap<string, BodySign>;
  ascSignIndex: number;
  selectedId: string | null;
  highlight: readonly string[];
  onSelect: (id: string | null) => void;
  bindRotate: RotateBindings;
}

/** Scene layout, influence lines and the keyboard order for the compass (memoised per frame and view). */
function useCompassScene(props: SkyCompassProps, k: number) {
  const { frame, influence } = props;
  const scene = useMemo(
    () => compassScene(frame, { R, rotationDeg: props.rotationDeg, showBelow: props.showBelow, zodiac: props.zodiac, focusIdx: props.focusIdx, risingIdx: props.risingIdx, natal: props.natalTropical, k, selectedId: props.selectedId }),
    [frame, props.rotationDeg, props.showBelow, props.zodiac, props.focusIdx, props.risingIdx, props.natalTropical, k, props.selectedId],
  );
  const order = useMemo(() => [...scene.bodies.map((b) => b.id), 'ASC', ...[...scene.stars].sort((a, b) => b.r - a.r).map((s) => s.id)], [scene]);
  const target = scene.focusArc.target;
  const lines: InfluenceLine[] = influence.influences.flatMap((inf) => {
    const b = scene.bodies.find((x) => x.id === inf.body);
    return b ? [{ id: inf.body, x1: b.x, y1: b.y, x2: target.x, y2: target.y, kind: inf.kind, tone: inf.tone }] : [];
  });
  return { scene, lines, order };
}

/** The horizon view at the birth place: zenith in the centre, east on the left when north is up. */
export function SkyCompass(props: SkyCompassProps) {
  const { frame } = props;
  const svgRef = useRef<SVGSVGElement | null>(null);
  const width = useElementWidth(svgRef);
  useNonPassiveWheel(svgRef, props.bindRotate.onWheel);
  const k = Math.min(2.4, Math.max(0.9, (2 * HALF) / width));
  const { scene, lines, order } = useCompassScene(props, k);
  const sky = skyGradient(frame.sunAltitude);
  const roving = useRovingFocus<SVGGElement>(order, (id) => props.onSelect(id), () => props.onSelect(null));

  return (
    <div className="dial-svg-wrap">
      <svg ref={svgRef} viewBox={`${-HALF} ${-HALF} ${2 * HALF} ${2 * HALF}`} className="dial-svg" role="group" aria-label={t('skyCompassTitle')} {...pointerBindings(props.bindRotate)}>
        <defs>
          <InfluenceMarkers prefix="sky" />
        </defs>
        <CompassBackdrop R={R} rotationDeg={props.rotationDeg} zenith={sky.zenith} horizon={sky.horizon} sunGlow={scene.sunGlow} showBelow={props.showBelow} k={k} />
        <CompassEcliptic scene={scene} focusIdx={props.focusIdx} risingIdx={props.risingIdx} natalTitles={props.natalTitles} k={k} />
        <InfluenceArrows lines={lines} prefix="sky" k={k} />
        <g ref={roving.containerRef} role="group" aria-label={t('skyObjectsLabel')} onKeyDown={roving.onKeyDown}>
          <CompassObjects
            scene={scene}
            moonPhaseDeg={frame.moonPhaseDeg}
            ascSignIndex={props.ascSignIndex}
            ascAzimuth={frame.ascendantPosition.azimuth}
            bodySigns={props.bodySigns}
            k={k}
            selectedId={props.selectedId}
            highlight={props.highlight}
            tabIndexFor={roving.tabIndexFor}
            focusedOn={roving.focusedOn}
            onSelect={(id) => props.onSelect(id)}
          />
        </g>
      </svg>
      <SkyObjectTable frame={frame} />
    </div>
  );
}
