import { describe, expect, it } from 'vitest';
import { computeNatalChart } from '../../src/astro/chart';
import { buildFrame } from '../../src/components/sky/useSkyFrame';
import { astrolabeScene, ASTRO_R, signSectorPath } from '../../src/lib/astrolabeScene';
import { compassScene, cardinalPoints } from '../../src/lib/compassScene';

const natal = computeNatalChart({ date: { year: 1998, month: 10, day: 5 }, time: { hour: 16, minute: 0 }, latitude: 24.8607, longitude: 67.0011, zone: 'Asia/Karachi' });
const place = { latitude: 24.8607, longitude: 67.0011 };
const frame = buildFrame(natal.time.utc.getTime(), place, 'sidereal', 'mean', 5);
const base = { R: 220, rotationDeg: 0, showBelow: true, zodiac: 'sidereal' as const, focusIdx: 11, risingIdx: 10, natal: { Sun: 192, Moon: 6.6, ASC: 328 }, k: 1, selectedId: null };

describe('compassScene (Fixture A birth sky)', () => {
  const scene = compassScene(frame, base);

  it('places every planet and node, the Sun above the horizon at 4 pm', () => {
    expect(scene.bodies).toHaveLength(12);
    const sun = scene.bodies.find((b) => b.id === 'Sun');
    expect(sun?.below).toBe(false);
    expect(Math.hypot(sun?.trueX ?? 0, sun?.trueY ?? 0)).toBeLessThan(220);
  });

  it('puts east on the left when north is up', () => {
    const east = cardinalPoints(100, 0).find((c) => c.dir === 'east');
    expect(east?.x).toBeCloseTo(-100);
    expect(cardinalPoints(100, 90).find((c) => c.dir === 'east')?.y).toBeCloseTo(-100);
  });

  it('draws the focus arc and labels it, and puts the ASC on the horizon', () => {
    expect(scene.focusArc.above.length + scene.focusArc.below.length).toBeGreaterThan(0);
    expect(Math.hypot(scene.asc.x, scene.asc.y)).toBeCloseTo(220, -1);
    expect(scene.natalMarks.map((m) => m.id).sort()).toEqual(['ASC', 'Moon', 'Sun']);
  });

  it('hides below-horizon objects when asked, and pins a hidden focus sign to the horizon', () => {
    const above = compassScene(frame, { ...base, showBelow: false });
    expect(above.bodies.every((b) => !b.below)).toBe(true);
    expect(above.eclipticBelow).toEqual([]);
    if (above.focusArc.label.hidden) expect(Math.hypot(above.focusArc.target.x, above.focusArc.target.y)).toBeCloseTo(220, 0);
  });

  it('pushes crowded discs apart and draws leaders from their true positions', () => {
    for (const a of scene.bodies) {
      for (const b of scene.bodies) {
        if (a.id >= b.id) continue;
        expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(a.r + b.r - 1);
      }
    }
  });
});

describe('astrolabeScene', () => {
  const scene = astrolabeScene(frame, { zodiac: 'sidereal', rotationDeg: 0, natal: { Sun: 168, Moon: 342, ASC: 304 }, natalAsc: 304, discR: 12 });

  it('turns the ring so the ASC sits at 9 o’clock and the MC is up top', () => {
    expect(scene.ascPin.angle).toBeCloseTo(180);
    expect(scene.ascPin.x).toBeLessThan(0);
    expect(Math.abs(scene.ascPin.y)).toBeLessThan(1e-6);
    expect(scene.mcPin.y).toBeLessThan(0);
  });

  it('draws natal ghosts for bodies only (the natal ASC has its own mark)', () => {
    expect(scene.ghosts.map((g) => g.id).sort()).toEqual(['Moon', 'Sun']);
    expect(Math.hypot(scene.natalAsc.x, scene.natalAsc.y)).toBeCloseTo(ASTRO_R.natal);
  });

  it('places 12 bodies and 12 sign sectors', () => {
    expect(scene.bodies).toHaveLength(12);
    expect(scene.signs).toHaveLength(12);
    expect(signSectorPath(0, ASTRO_R.band, ASTRO_R.out)).toMatch(/^M-286\.00,0\.00A286,286 0 0 0/);
  });
});
