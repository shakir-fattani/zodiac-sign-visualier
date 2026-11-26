import { describe, expect, it } from 'vitest';
import { decodeCityRow, searchLocalCities, type City } from '../../src/lib/cities';

const SAMPLE: City[] = [
  { name: 'Karachi', asciiName: 'Karachi', countryCode: 'PK', lat: 24.86, lon: 67.0, population: 10_000_000 },
  { name: 'Karlsruhe', asciiName: 'Karlsruhe', countryCode: 'DE', lat: 49.0, lon: 8.4, population: 300_000 },
  { name: 'Kabul', asciiName: 'Kabul', countryCode: 'AF', lat: 34.5, lon: 69.2, population: 4_000_000 },
];

describe('cities', () => {
  it('decodes compact rows', () => {
    const c = decodeCityRow(['Karachi', 'Karachi', 'PK', 24.8607, 67.0011, 1_000_000]);
    expect(c?.name).toBe('Karachi');
    expect(c?.lat).toBe(24.8607);
  });

  it('ranks by population', () => {
    const hits = searchLocalCities(SAMPLE, 'kar', 5);
    expect(hits[0]?.name).toBe('Karachi');
  });
});