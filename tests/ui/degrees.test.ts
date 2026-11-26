import { describe, expect, it } from 'vitest';
import { formatDegreeInSign } from '../../src/lib/degrees';

describe('formatDegreeInSign', () => {
  it('formats whole degrees with zero minutes', () => {
    expect(formatDegreeInSign(12)).toBe('12°00′');
  });

  it('rounds arcminutes', () => {
    expect(formatDegreeInSign(12.5)).toBe('12°30′');
  });
});