import { zoneForLocation } from '../astro/zone';
import type { BirthFormFields } from './birthInput';

/** A sample place for the "Load example" button. */
interface ExamplePlace {
  label: string;
  latitude: number;
  longitude: number;
}

const LONDON: ExamplePlace = { label: 'London, England, GB', latitude: 51.5072, longitude: -0.1276 };

/** Well-known cities spread across hemispheres and time zones (none tied to a real person). */
export const EXAMPLE_PLACES: readonly ExamplePlace[] = [
  LONDON,
  { label: 'New York, New York, US', latitude: 40.7128, longitude: -74.006 },
  { label: 'Tokyo, Tokyo, JP', latitude: 35.6762, longitude: 139.6503 },
  { label: 'Sydney, New South Wales, AU', latitude: -33.8688, longitude: 151.2093 },
  { label: 'Cairo, Cairo, EG', latitude: 30.0444, longitude: 31.2357 },
  { label: 'São Paulo, São Paulo, BR', latitude: -23.5505, longitude: -46.6333 },
  { label: 'Mumbai, Maharashtra, IN', latitude: 19.076, longitude: 72.8777 },
  { label: 'Istanbul, Istanbul, TR', latitude: 41.0082, longitude: 28.9784 },
  { label: 'Mexico City, CDMX, MX', latitude: 19.4326, longitude: -99.1332 },
  { label: 'Nairobi, Nairobi, KE', latitude: -1.2921, longitude: 36.8219 },
  { label: 'Berlin, Berlin, DE', latitude: 52.52, longitude: 13.405 },
  { label: 'Dubai, Dubai, AE', latitude: 25.2048, longitude: 55.2708 },
];

const FIRST_YEAR = 1950;
const LAST_YEAR = 2010;
const DAY_MS = 86_400_000;

/** A source of uniform numbers in [0, 1); injectable so tests are deterministic. */
export type RandomSource = () => number;

function pick(n: number, random: RandomSource): number {
  return Math.min(n - 1, Math.floor(random() * n));
}

const pad = (n: number): string => String(n).padStart(2, '0');

/** A random birth date (1950–2010), time of day and city for the "Load example" button. */
export function randomExampleFields(random: RandomSource = Math.random): BirthFormFields {
  const start = Date.UTC(FIRST_YEAR, 0, 1);
  const days = Math.round((Date.UTC(LAST_YEAR, 11, 31) - start) / DAY_MS);
  const date = new Date(start + pick(days + 1, random) * DAY_MS).toISOString().slice(0, 10);
  const time = `${pad(pick(24, random))}:${pad(pick(60, random))}`;
  const place = EXAMPLE_PLACES[pick(EXAMPLE_PLACES.length, random)] ?? LONDON;
  return {
    date,
    timeMode: 'exact',
    time,
    timeFrom: '10:00',
    timeTo: '13:00',
    latitude: String(place.latitude),
    longitude: String(place.longitude),
    zone: zoneForLocation(place.latitude, place.longitude),
    placeLabel: place.label,
    forecastMonths: 4,
    systemMode: 'both',
    nodeType: 'mean',
  };
}
