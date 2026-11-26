import { describe, expect, it } from 'vitest';
import { norm360 } from '../../src/astro/angles';
import {
  longitudeToWheelAngle,
  northIndianHouses,
  polarToCartesian,
  southIndianCell,
  spreadLongitudes,
} from '../../src/lib/chartGeometry';
import { placeOnWheel as placeWrap } from '../../src/lib/chartGeometry';

function forwardGaps(values: readonly number[]): number[] {
  return values.map((value, index) => norm360((values[(index + 1) % values.length] ?? 0) - value));
}

function expectSeparated(values: readonly number[], minSep: number): void {
  const gaps = forwardGaps(values);
  for (const gap of gaps) expect(gap).toBeGreaterThanOrEqual(minSep - 1e-6);
  expect(gaps.reduce((sum, gap) => sum + gap, 0)).toBeCloseTo(360, 4);
}

describe('longitudeToWheelAngle', () => {
  it('maps the ascendant to 180° (9 o’clock)', () => {
    expect(longitudeToWheelAngle(132.5, 132.5)).toBeCloseTo(180);
    const point = polarToCartesian(0, 0, 10, longitudeToWheelAngle(20, 20));
    expect(point.x).toBeCloseTo(-10);
    expect(point.y).toBeCloseTo(0);
  });

  it('orders increasing longitude counter-clockwise', () => {
    const asc = polarToCartesian(0, 0, 10, longitudeToWheelAngle(0, 0));
    const later = polarToCartesian(0, 0, 10, longitudeToWheelAngle(30, 0));
    expect(asc.x).toBeLessThan(0);
    // From 9 o’clock, counter-clockwise is downward (positive y).
    expect(later.y).toBeGreaterThan(asc.y);
    expect(longitudeToWheelAngle(90, 0)).toBeCloseTo(270);
    const ic = polarToCartesian(0, 0, 10, longitudeToWheelAngle(90, 0));
    expect(ic.x).toBeCloseTo(0);
    expect(ic.y).toBeGreaterThan(0);
    expect(longitudeToWheelAngle(270, 0)).toBeCloseTo(90);
  });
});

describe('spreadLongitudes', () => {
  it('leaves separated bodies in place', () => {
    expect(spreadLongitudes([0, 45, 90, 180], 6)).toEqual([0, 45, 90, 180]);
  });

  it('never leaves two glyphs closer than the minimum and keeps the order', () => {
    const input = [10, 12, 13, 80, 200, 350, 352, 354, 356];
    const out = spreadLongitudes(input, 8);
    expect(out).toHaveLength(input.length);
    expectSeparated(out, 8);
  });

  it('is stable and does not mutate the input', () => {
    const input = [1, 1, 2, 200, 359];
    expect(spreadLongitudes(input, 5)).toEqual(spreadLongitudes([...input], 5));
    expect(input).toEqual([1, 1, 2, 200, 359]);
  });
});

describe('northIndianHouses', () => {
  it('places house 1 as the top diamond and continues counter-clockwise', () => {
    const houses = northIndianHouses();
    const house1 = houses.find((house) => house.house === 1);
    const house2 = houses.find((house) => house.house === 2);
    expect(house1?.points).toHaveLength(4);
    expect(Math.min(...(house1?.points.map((point) => point.y) ?? []))).toBe(0);
    expect(house1?.anchor.x).toBe(200);
    expect(house1?.anchor.y).toBeLessThan(200);
    expect(house2?.anchor.x).toBeLessThan(house1?.anchor.x ?? 0);
  });
});

describe('southIndianCell', () => {
  it('puts Pisces at the top left and Aries next to it', () => {
    expect(southIndianCell(11)).toEqual({ col: 0, row: 0 });
    expect(southIndianCell(0)).toEqual({ col: 1, row: 0 });
  });
});


describe('placeOnWheel across 0°', () => {
  it('treats 359° and 1° as neighbours and separates them', () => {
    const placed = placeWrap([{ id: 'a', longitude: 359 }, { id: 'b', longitude: 1 }, { id: 'c', longitude: 180 }], 0, 8);
    const a = placed.find((p) => p.id === 'a')?.displayLongitude ?? 0;
    const b = placed.find((p) => p.id === 'b')?.displayLongitude ?? 0;
    const sep = Math.abs(((b - a + 540) % 360) - 180);
    expect(sep).toBeGreaterThanOrEqual(8 - 1e-9);
  });
});
