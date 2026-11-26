import type { VedicChart, VedicPlanet } from '../../astro/chart';
import type { Dignity } from '../../astro/vedic';
import { t } from '../../i18n/strings';
import { vedicAbbr } from '../../lib/planets';
import type { VedicTransit } from './types';

export interface VedicLine {
  readonly key: string;
  readonly text: string;
  readonly transit: boolean;
}

export function formatVedicPlacement(
  id: VedicPlanet['id'],
  degree: number,
  retrograde: boolean,
  dignity: Dignity | null,
  transit: boolean,
): string {
  const dignityMark = dignity === 'exalted' ? ' ↑' : dignity === 'debilitated' ? ' ↓' : '';
  const retro = retrograde ? ' (R)' : '';
  const prefix = transit ? t('transitMark') : '';
  return `${prefix}${vedicAbbr(id)} ${Math.round(degree)}°${dignityMark}${retro}`;
}

export function linesFor(
  chart: VedicChart,
  natal: (planet: VedicPlanet) => boolean,
  signIndex: number,
  transits?: readonly VedicTransit[],
): VedicLine[] {
  const bodies = chart.planets.filter(natal).map((planet) => ({
    key: planet.id,
    text: formatVedicPlacement(planet.id, planet.degree, planet.retrograde, planet.dignity, false),
    transit: false,
  }));
  const marks = (transits ?? [])
    .filter((transit) => transit.signIndex === signIndex)
    .map((transit) => ({
      key: `t-${transit.id}`,
      text: formatVedicPlacement(transit.id, transit.degree, transit.retrograde, null, true),
      transit: true,
    }));
  return [...bodies, ...marks];
}
