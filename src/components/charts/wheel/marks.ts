import type { WesternChart } from '../../../astro/chart';
import { placeOnWheel, polarToCartesian } from '../../../lib/chartGeometry';
import { isPlanetId, planetGlyph } from '../../../lib/planets';
import { transitTip, westernTip } from '../labels';
import type { WesternTransit } from '../types';
import { WHEEL } from './constants';

export interface WheelMark {
  readonly id: string;
  readonly glyph: string;
  readonly tooltip: string;
  readonly radius: number;
  readonly tickInner: number;
  readonly tickOuter: number;
  readonly angle: number;
  readonly displayAngle: number;
  readonly fill: string;
  readonly dashed: boolean;
}

export function wheelMarks(chart: WesternChart, transits?: readonly WesternTransit[]): WheelMark[] {
  return [...natalMarks(chart), ...transitMarks(chart.ascendant.longitude, transits)];
}

export function markPercent(mark: WheelMark): { x: number; y: number } {
  const point = polarToCartesian(WHEEL.cx, WHEEL.cy, mark.radius, mark.displayAngle);
  return {
    x: Math.min(84, Math.max(16, (point.x / WHEEL.size) * 100)),
    y: Math.min(90, Math.max(10, (point.y / WHEEL.size) * 100)),
  };
}

function natalMarks(chart: WesternChart): WheelMark[] {
  const placed = placeOnWheel(
    chart.planets.map((planet) => ({ id: planet.id, longitude: planet.longitude })),
    chart.ascendant.longitude,
    WHEEL.sep,
  );
  return placed.flatMap((item) => {
    const planet = chart.planets.find((candidate) => candidate.id === item.id);
    if (!planet) return [];
    return [
      {
        id: `natal-${planet.id}`,
        glyph: planetGlyph(planet.id),
        tooltip: westernTip(planet),
        radius: WHEEL.planet,
        tickInner: WHEEL.zodiacInner,
        tickOuter: WHEEL.zodiacOuter,
        angle: item.angle,
        displayAngle: item.displayAngle,
        fill: 'var(--secondary)',
        dashed: false,
      },
    ];
  });
}

function transitMarks(ascendant: number, transits?: readonly WesternTransit[]): WheelMark[] {
  const placed = placeOnWheel(
    (transits ?? []).map((transit) => ({ id: transit.id, longitude: transit.longitude })),
    ascendant,
    WHEEL.sep,
  );
  return placed.flatMap((item) => {
    const transit = (transits ?? []).find((candidate) => candidate.id === item.id);
    if (!transit) return [];
    return [
      {
        id: `transit-${transit.id}`,
        glyph: isPlanetId(transit.label) ? planetGlyph(transit.label) : transit.label,
        tooltip: transitTip(transit.label, transit.longitude),
        radius: WHEEL.transit,
        tickInner: WHEEL.zodiacOuter,
        tickOuter: WHEEL.transit,
        angle: item.angle,
        displayAngle: item.displayAngle,
        fill: 'var(--transit)',
        dashed: true,
      },
    ];
  });
}
