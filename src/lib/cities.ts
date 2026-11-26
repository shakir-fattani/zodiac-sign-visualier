export interface City {
  name: string;
  asciiName: string;
  countryCode: string;
  admin1?: string;
  lat: number;
  lon: number;
  population: number;
}

function normalizeForSearch(value: string): string {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

/** Decodes a compact cities.json row. */
export function decodeCityRow(row: unknown): City | null {
  if (!Array.isArray(row) || row.length < 6) return null;
  const population = row[row.length - 1];
  const lon = row[row.length - 2];
  const lat = row[row.length - 3];
  if (typeof population !== 'number' || typeof lon !== 'number' || typeof lat !== 'number') return null;
  const [name, asciiName, countryCode] = row;
  if (typeof name !== 'string' || typeof asciiName !== 'string' || typeof countryCode !== 'string') return null;
  const base: City = { name, asciiName, countryCode, lat, lon, population };
  if (row.length === 7) {
    const admin1 = row[3];
    if (typeof admin1 !== 'string') return null;
    return { ...base, admin1 };
  }
  return base;
}

export function cityLabel(city: City): string {
  const region = city.admin1 ? `, ${city.admin1}` : '';
  return `${city.name}${region}, ${city.countryCode}`;
}

/** Prefix search on name/asciiName, ranked by population. */
export function searchLocalCities(cities: readonly City[], query: string, limit = 8): City[] {
  const q = normalizeForSearch(query.trim());
  if (q.length < 1) return [];
  const matches = cities.filter(
    (c) => normalizeForSearch(c.name).startsWith(q) || normalizeForSearch(c.asciiName).startsWith(q),
  );
  matches.sort((a, b) => b.population - a.population);
  return matches.slice(0, limit);
}