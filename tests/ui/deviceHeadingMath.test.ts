import { describe, expect, it } from 'vitest';
import { headingFromEvent } from '../../src/hooks/deviceHeadingMath';

describe('headingFromEvent', () => {
  it('uses webkitCompassHeading when present', () => {
    expect(headingFromEvent({ alpha: null, webkitCompassHeading: 123.4 }, 0)).toBeCloseTo(123.4, 3);
  });

  it('derives from alpha and screen angle', () => {
    const h = headingFromEvent({ alpha: 90, absolute: true }, 0);
    expect(h).toBeCloseTo(270, 3);
  });

  it('adjusts for screen orientation', () => {
    const h = headingFromEvent({ alpha: 90, absolute: true }, 90);
    expect(h).toBeCloseTo(180, 3);
  });

  it('returns null without data', () => {
    expect(headingFromEvent({ alpha: null }, 0)).toBeNull();
  });
});