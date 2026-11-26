import { describe, expect, it } from 'vitest';
import {
  altAzToXY,
  azimuth16,
  DEFAULT_SKY_R,
  formatAzimuth,
  nudgeLabels,
  rotatePoint,
  splitEclipticAtHorizon,
  type EclipticHorizonPoint,
} from '../../src/lib/skyProjection';
import { astrolabeAngle, pointAtAngle, stackLevels } from '../../src/lib/skyProjection';

describe('altAzToXY', () => {
  const R = DEFAULT_SKY_R;

  it('places zenith at centre', () => {
    const p = altAzToXY(0, 90, 0, R, true);
    expect(p?.x).toBeCloseTo(0, 5);
    expect(p?.y).toBeCloseTo(0, 5);
  });

  it('places horizon at radius R', () => {
    const p = altAzToXY(0, 0, 0, R, true);
    expect(p?.x).toBeCloseTo(0, 5);
    expect(p?.y).toBeCloseTo(-R, 5);
  });

  it('puts east on the left when north is up', () => {
    const p = altAzToXY(90, 45, 0, R, true);
    expect(p?.x).toBeLessThan(0);
    expect(Math.abs(p?.y ?? 0)).toBeLessThan(1);
  });

  it('maps below-horizon into annulus', () => {
    const p = altAzToXY(180, -45, 0, R, true);
    expect(p?.belowHorizon).toBe(true);
    const dist = Math.hypot(p?.x ?? 0, p?.y ?? 0);
    expect(dist).toBeGreaterThan(R);
    expect(dist).toBeLessThanOrEqual(R * 1.15);
  });

  it('hides below horizon when toggled off', () => {
    expect(altAzToXY(0, -10, 0, R, false)).toBeNull();
  });
});

describe('rotatePoint', () => {
  it('rotates by 90°', () => {
    const p = rotatePoint(1, 0, 90);
    expect(p.x).toBeCloseTo(0, 5);
    expect(p.y).toBeCloseTo(1, 5);
  });
});

describe('nudgeLabels', () => {
  it('removes overlaps deterministically', () => {
    const items = [
      { id: 'b', x: 10, y: 10, w: 20, h: 10 },
      { id: 'a', x: 12, y: 10, w: 20, h: 10 },
    ];
    const a = nudgeLabels(items);
    const b = nudgeLabels(items);
    expect(a.get('a')).toEqual(b.get('a'));
    const pa = a.get('a');
    const pb = a.get('b');
    if (!pa || !pb) throw new Error('missing');
    expect(Math.abs(pa.x - pb.x)).toBeGreaterThanOrEqual(10);
  });
});

describe('splitEclipticAtHorizon', () => {
  const pt = (alt: number): EclipticHorizonPoint => ({
    longitude: 0,
    position: { azimuth: 0, altitude: alt },
  });

  it('splits above and below segments', () => {
    const points = [pt(10), pt(5), pt(-5), pt(-20), pt(2)];
    const segs = splitEclipticAtHorizon(points, true);
    expect(segs.map((s) => s.kind)).toEqual(['above', 'below', 'above']);
  });

  it('drops below when hidden', () => {
    const segs = splitEclipticAtHorizon([pt(5), pt(-5), pt(5)], false);
    expect(segs.every((s) => s.kind === 'above')).toBe(true);
  });
});

describe('azimuth16', () => {
  it('labels cardinal directions', () => {
    expect(azimuth16(0)).toBe('N');
    expect(formatAzimuth(90)).toMatch(/90° E/);
    expect(azimuth16(225)).toBe('SW');
  });
});

describe('astrolabe geometry', () => {
  it('puts the ascendant at 9 o\'clock and runs the zodiac counter-clockwise like the chart wheel', () => {
    expect(astrolabeAngle(328, 328)).toBe(180);
    // 90° past the ASC (towards the IC, houses 2–4) lies below the centre: SVG angle 90 (y down).
    expect(astrolabeAngle(58, 328)).toBe(90);
    const below = pointAtAngle(0, 0, 10, astrolabeAngle(58, 328));
    expect(below.y).toBeCloseTo(10);
    // 90° before the ASC (towards the MC) lies above the centre.
    expect(pointAtAngle(0, 0, 10, astrolabeAngle(238, 328)).y).toBeCloseTo(-10);
  });

  it('adds manual view rotation', () => {
    expect(astrolabeAngle(328, 328, 30)).toBe(210);
  });
});

describe('stackLevels', () => {
  it('pushes close bodies inwards and leaves separated ones on the outer track', () => {
    expect(stackLevels([10, 12, 14, 100], 9, 4)).toEqual([0, 1, 2, 0]);
  });

  it('is deterministic and caps at the last level', () => {
    const lons = [5, 5, 5, 5, 5];
    expect(stackLevels(lons, 9, 3)).toEqual([0, 1, 2, 2, 2]);
    expect(stackLevels(lons, 9, 3)).toEqual(stackLevels(lons, 9, 3));
  });
});
