import { describe, expect, it } from 'vitest';
import {
  FIXTURE_A,
  formToBirthInput,
  midpointTime,
  validateBirthForm,
  hasErrors,
} from '../../src/lib/birthInput';

describe('birthInput', () => {
  it('maps a valid form to BirthInput', () => {
    const input = formToBirthInput(FIXTURE_A);
    expect(input.date).toEqual({ year: 1998, month: 10, day: 5 });
    expect(input.time).toEqual({ hour: 16, minute: 0 });
    expect(input.zone).toBe('Asia/Karachi');
  });

  it('validates range end after start', () => {
    const errors = validateBirthForm({
      ...FIXTURE_A,
      timeMode: 'range',
      timeFrom: '14:00',
      timeTo: '10:00',
    });
    expect(errors.timeTo).toBe('before');
    expect(hasErrors(errors)).toBe(true);
  });

  it('computes midpoint', () => {
    expect(midpointTime({ hour: 10, minute: 0 }, { hour: 12, minute: 0 })).toEqual({ hour: 11, minute: 0 });
  });
});