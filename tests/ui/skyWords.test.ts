import { describe, expect, it } from 'vitest';
import { altitudeBand, brightnessBand, describePosition, dir8, moonLitPath, moonPhaseName, motionState } from '../../src/lib/skyWords';

describe('dir8', () => {
  it('maps azimuths to the nearest of eight winds', () => {
    expect(dir8(0)).toBe('north');
    expect(dir8(359)).toBe('north');
    expect(dir8(44)).toBe('northEast');
    expect(dir8(90)).toBe('east');
    expect(dir8(225)).toBe('southWest');
    expect(dir8(-45)).toBe('northWest');
  });
});

describe('describePosition', () => {
  it('reads "low in the south-west, 29° up" style positions', () => {
    expect(describePosition(230, 12.4)).toEqual({ band: 'low', dir: 'southWest', degrees: 12 });
    expect(describePosition(120, 62)).toEqual({ band: 'high', dir: 'southEast', degrees: 62 });
    expect(describePosition(10, -20.6)).toEqual({ band: 'below', dir: 'north', degrees: 21 });
  });

  it('bands altitude', () => {
    expect(altitudeBand(-0.1)).toBe('below');
    expect(altitudeBand(14.9)).toBe('low');
    expect(altitudeBand(30)).toBe('partway');
    expect(altitudeBand(79)).toBe('high');
    expect(altitudeBand(85)).toBe('overhead');
  });
});

describe('motionState', () => {
  it('climbs in the east, sinks in the west, is high near the meridian', () => {
    expect(motionState(100, 20)).toBe('rising');
    expect(motionState(260, 20)).toBe('setting');
    expect(motionState(182, 40)).toBe('high');
    expect(motionState(250, 65)).toBe('high');
  });

  it('below the horizon: about to rise in the east, already set in the west', () => {
    expect(motionState(80, -10)).toBe('belowRising');
    expect(motionState(280, -10)).toBe('belowSet');
  });
});

describe('moon', () => {
  it('names the phases', () => {
    expect(moonPhaseName(2)).toBe('new');
    expect(moonPhaseName(45)).toBe('waxingCrescent');
    expect(moonPhaseName(90)).toBe('firstQuarter');
    expect(moonPhaseName(174.5)).toBe('full');
    expect(moonPhaseName(230)).toBe('waningGibbous');
    expect(moonPhaseName(300)).toBe('waningCrescent');
  });

  it('draws the lit limb on the right while waxing and on the left while waning', () => {
    expect(moonLitPath(0, 0, 10, 45)).toContain('0 0 1 0,10');
    expect(moonLitPath(0, 0, 10, 300)).toContain('0 0 0 0,10');
  });

  it('bands star brightness', () => {
    expect(brightnessBand(-1.44)).toBe('brightest');
    expect(brightnessBand(1.2)).toBe('bright');
    expect(brightnessBand(2)).toBe('dark');
    expect(brightnessBand(3.6)).toBe('faint');
  });
});
