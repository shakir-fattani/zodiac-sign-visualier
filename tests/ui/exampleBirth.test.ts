import { describe, expect, it } from 'vitest';
import { formToBirthInput, hasErrors, validateBirthForm } from '../../src/lib/birthInput';
import { EXAMPLE_PLACES, randomExampleFields } from '../../src/lib/exampleBirth';

const seq = (...values: number[]) => {
  let i = 0;
  return () => values[i++ % values.length] ?? 0;
};

describe('randomExampleFields', () => {
  it('produces valid form fields for the lowest and highest random draws', () => {
    [seq(0), seq(0.999999)].forEach((random) => {
      const fields = randomExampleFields(random);
      expect(hasErrors(validateBirthForm(fields))).toBe(false);
      expect(() => formToBirthInput(fields)).not.toThrow();
    });
  });

  it('spans 1950-01-01 00:00 to 2010-12-31 23:59 and every example place', () => {
    expect(randomExampleFields(seq(0))).toMatchObject({ date: '1950-01-01', time: '00:00', placeLabel: EXAMPLE_PLACES[0]?.label });
    expect(randomExampleFields(seq(0.999999))).toMatchObject({ date: '2010-12-31', time: '23:59', placeLabel: EXAMPLE_PLACES.at(-1)?.label });
  });

  it('gives each place its own IANA zone', () => {
    const tokyo = EXAMPLE_PLACES.findIndex((p) => p.label.startsWith('Tokyo'));
    const fields = randomExampleFields(seq(0.5, 0.5, 0.5, (tokyo + 0.5) / EXAMPLE_PLACES.length));
    expect(fields.zone).toBe('Asia/Tokyo');
  });

  it('varies between calls with Math.random', () => {
    const seen = new Set(Array.from({ length: 10 }, () => JSON.stringify(randomExampleFields())));
    expect(seen.size).toBeGreaterThan(1);
  });
});
