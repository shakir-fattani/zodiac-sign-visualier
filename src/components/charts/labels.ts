import { degreeInSign, signName } from '../../astro/angles';
import type { VedicBodyId, VedicChart, WesternChart, WesternPlanet } from '../../astro/chart';
import { t, type StringKey } from '../../i18n/strings';
import { formatDegreeInSign } from '../../lib/degrees';
import type { VedicTransit, WesternTransit } from './types';

const BODY_KEYS = {
  Sun: 'planetSun',
  Moon: 'planetMoon',
  Mercury: 'planetMercury',
  Venus: 'planetVenus',
  Mars: 'planetMars',
  Jupiter: 'planetJupiter',
  Saturn: 'planetSaturn',
  Uranus: 'planetUranus',
  Neptune: 'planetNeptune',
  Pluto: 'planetPluto',
  Rahu: 'planetRahu',
  Ketu: 'planetKetu',
} as const satisfies Record<VedicBodyId | 'Uranus' | 'Neptune' | 'Pluto', StringKey>;

export function bodyName(id: keyof typeof BODY_KEYS): string {
  return t(BODY_KEYS[id]);
}

export function westernTip(planet: WesternPlanet): string {
  return t(planet.retrograde ? 'planetTipRetro' : 'planetTip', {
    planet: bodyName(planet.id),
    sign: planet.sign,
    degree: formatDegreeInSign(planet.degree),
    house: planet.house,
  });
}

export function transitTip(label: string, longitude: number): string {
  return t('transitTip', {
    label,
    sign: signName(longitude),
    degree: formatDegreeInSign(degreeInSign(longitude)),
  });
}

export interface PlacementRow {
  readonly key: string;
  readonly planet: string;
  readonly sign: string;
  readonly degree: string;
  readonly house: string;
  readonly retrograde: string;
}

export function westernRows(chart: WesternChart, transits?: readonly WesternTransit[]): PlacementRow[] {
  const natal = chart.planets.map((planet) => ({
    key: planet.id,
    planet: bodyName(planet.id),
    sign: planet.sign,
    degree: formatDegreeInSign(planet.degree),
    house: String(planet.house),
    retrograde: planet.retrograde ? t('retrograde') : '—',
  }));
  return [...natal, ...transitRows(transits)];
}

export function vedicRows(chart: VedicChart, transits?: readonly VedicTransit[]): PlacementRow[] {
  const natal = chart.planets.map((planet) => ({
    key: planet.id,
    planet: bodyName(planet.id),
    sign: planet.sign,
    degree: formatDegreeInSign(planet.degree),
    house: String(planet.house),
    retrograde: planet.retrograde ? t('retrograde') : '—',
  }));
  const extra = (transits ?? []).map((transit) => ({
    key: `t-${transit.id}-${transit.signIndex}`,
    planet: `${t('transitMark')}${bodyName(transit.id)}`,
    sign: signName(transit.signIndex * 30 + transit.degree),
    degree: formatDegreeInSign(transit.degree),
    house: '—',
    retrograde: transit.retrograde ? t('retrograde') : '—',
  }));
  return [...natal, ...extra];
}

function transitRows(transits?: readonly WesternTransit[]): PlacementRow[] {
  return (transits ?? []).map((transit) => ({
    key: `t-${transit.id}`,
    planet: `${t('transitMark')}${transit.label}`,
    sign: signName(transit.longitude),
    degree: formatDegreeInSign(degreeInSign(transit.longitude)),
    house: '—',
    retrograde: '—',
  }));
}
