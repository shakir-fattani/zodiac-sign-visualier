import type { City } from './cities';

interface NominatimItem {
  display_name?: string;
  lat?: string;
  lon?: string;
  address?: { country_code?: unknown };
}

const UNKNOWN_COUNTRY = '??';

function countryCodeOf(item: NominatimItem): string {
  const code = item.address?.country_code;
  return typeof code === 'string' && /^[a-z]{2}$/i.test(code) ? code.toUpperCase() : UNKNOWN_COUNTRY;
}

function isNominatimItem(value: unknown): value is NominatimItem {
  if (!value || typeof value !== 'object') return false;
  const o = value as NominatimItem;
  return typeof o.lat === 'string' && typeof o.lon === 'string' && typeof o.display_name === 'string';
}

/** Parses and narrows a Nominatim JSON response (request it with `addressdetails=1` for country codes). */
export function parseNominatimResponse(raw: unknown): City[] {
  if (!Array.isArray(raw)) return [];
  const out: City[] = [];
  for (const item of raw) {
    if (!isNominatimItem(item)) continue;
    const lat = Math.round(Number(item.lat) * 10000) / 10000;
    const lon = Math.round(Number(item.lon) * 10000) / 10000;
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
    const display = item.display_name;
    if (!display) continue;
    const parts = display.split(',').map((s) => s.trim());
    const name = parts[0] ?? display;
    out.push({
      name,
      asciiName: name,
      countryCode: countryCodeOf(item),
      lat,
      lon,
      population: 0,
    });
  }
  return out;
}

/** Merges local and remote suggestions, de-duplicating by rounded coordinates. */
export function mergeCitySuggestions(local: City[], remote: City[], limit = 8): City[] {
  const seen = new Set<string>();
  const merged: City[] = [];
  for (const c of [...local, ...remote]) {
    const key = `${c.lat.toFixed(4)},${c.lon.toFixed(4)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push(c);
    if (merged.length >= limit) break;
  }
  return merged;
}