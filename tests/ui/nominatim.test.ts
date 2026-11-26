import { describe, expect, it } from 'vitest';
import { mergeCitySuggestions, parseNominatimResponse } from '../../src/lib/nominatim';

describe('nominatim', () => {
  it('parses valid items only', () => {
    const list = parseNominatimResponse([
      { display_name: 'Karachi, Pakistan', lat: '24.8607', lon: '67.0011' },
      { lat: 'x', lon: '1' },
    ]);
    expect(list).toHaveLength(1);
    expect(list[0]?.lat).toBe(24.8607);
  });

  it('takes the ISO country code from addressdetails, not the country name', () => {
    const [pk, unknown] = parseNominatimResponse([
      { display_name: 'Karachi, Sindh, Pakistan', lat: '24.86', lon: '67.00', address: { country_code: 'pk' } },
      { display_name: 'Somewhere, Pakistan', lat: '1', lon: '2' },
    ]);
    expect(pk?.countryCode).toBe('PK');
    expect(unknown?.countryCode).toBe('??');
  });

  it('merges without duplicates', () => {
    const a = { name: 'A', asciiName: 'A', countryCode: 'PK', lat: 1, lon: 2, population: 1 };
    const merged = mergeCitySuggestions([a], [a, { ...a, name: 'B', lon: 3 }], 3);
    expect(merged).toHaveLength(2);
  });
});