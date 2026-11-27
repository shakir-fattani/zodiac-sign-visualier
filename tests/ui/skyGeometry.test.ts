import { describe, expect, it } from 'vitest';
import { computeNatalChart } from '../../src/astro/chart';
import { arcRuns, eclipticPositionAt, signArc, signStartTropical } from '../../src/lib/eclipticArc';
import { focusedSign, focusRole, NO_FOCUS_PICK, personalSigns, withFocusPick } from '../../src/lib/focusSign';
import { liveNotes } from '../../src/lib/liveNotes';
import { inkFor, signColor, skyGradient, starVisibility, sunGlowStrength } from '../../src/lib/skyPalette';
import { placeLabels, separateDiscs, trimSegment } from '../../src/lib/skyLayout';

const points = Array.from({ length: 73 }, (_, i) => ({ longitude: (i * 5) % 360, position: { azimuth: (i * 5) % 360, altitude: i * 5 < 180 ? 10 : -10 } }));

describe('eclipticArc', () => {
  it('interpolates between samples, wrapping azimuth the short way', () => {
    expect(eclipticPositionAt(points, 12.5)).toEqual({ azimuth: 12.5, altitude: 10 });
    const wrap = [
      { longitude: 0, position: { azimuth: 350, altitude: 0 } },
      { longitude: 180, position: { azimuth: 10, altitude: 20 } },
      { longitude: 360, position: { azimuth: 350, altitude: 0 } },
    ];
    expect(eclipticPositionAt(wrap, 90).azimuth).toBeCloseTo(0);
  });

  it('samples a sign and splits it at the horizon', () => {
    const arc = signArc(points, 165, 1.5);
    expect(arc).toHaveLength(21);
    const runs = arcRuns(arc);
    expect(runs.map((r) => r.below)).toEqual([false, true]);
    expect(runs[1]?.positions[0]).toEqual(runs[0]?.positions[runs[0].positions.length - 1]);
  });

  it('shifts sidereal signs by the ayanamsa', () => {
    expect(signStartTropical(11, 'sidereal', 24)).toBe(354);
    expect(signStartTropical(6, 'tropical', 24)).toBe(180);
  });
});

describe('focusSign (Fixture A)', () => {
  const natal = computeNatalChart({ date: { year: 1998, month: 10, day: 5 }, time: { hour: 16, minute: 0 }, latitude: 24.8607, longitude: 67.0011, zone: 'Asia/Karachi' });
  const signs = personalSigns(natal);

  it('defaults to Libra (tropical Sun) and Pisces (Rashi), with Aquarius rising in both', () => {
    expect(signs).toEqual({ tropical: { mine: 6, rising: 10 }, sidereal: { mine: 11, rising: 10 } });
    expect(focusedSign(NO_FOCUS_PICK, signs, 'tropical')).toBe(6);
    expect(focusedSign(NO_FOCUS_PICK, signs, 'sidereal')).toBe(11);
  });

  it('records picks per zodiac and clears them when you pick your own sign', () => {
    const p = withFocusPick(NO_FOCUS_PICK, signs, 'tropical', 4);
    expect(focusedSign(p, signs, 'tropical')).toBe(4);
    expect(focusedSign(p, signs, 'sidereal')).toBe(11);
    expect(withFocusPick(p, signs, 'tropical', 6)).toEqual(NO_FOCUS_PICK);
    expect(focusRole(6, signs, 'tropical')).toBe('mine');
    expect(focusRole(10, signs, 'sidereal')).toBe('rising');
    expect(focusRole(3, signs, 'sidereal')).toBe('picked');
  });
});

describe('liveNotes', () => {
  const anchors = { rashi: 11, sunSign: 6, jupiter: 4, saturn: 0 };
  const moon = { phaseAngle: 120, lit: 0.75 };

  it('puts personal notes first and always ends with the Moon phase', () => {
    const notes = liveNotes({ sidereal: { Moon: 11, Saturn: 11, Jupiter: 2 }, tropical: { Sun: 6, Moon: 0 } }, anchors, moon);
    expect(notes.map((n) => n.kind)).toEqual(['moonInRashi', 'sunInSunSign', 'sadeSati', 'moonPhase']);
    expect(notes[2]).toMatchObject({ kind: 'sadeSati', phase: 'peak' });
  });

  it('spots Sade Sati rising / setting and Jupiter and Saturn returns', () => {
    expect(liveNotes({ sidereal: { Saturn: 10 }, tropical: {} }, anchors, moon)[0]).toMatchObject({ kind: 'sadeSati', phase: 'rising' });
    expect(liveNotes({ sidereal: { Saturn: 0 }, tropical: {} }, anchors, moon).map((n) => n.kind)).toEqual(['sadeSati', 'saturnReturn', 'moonPhase']);
    expect(liveNotes({ sidereal: { Jupiter: 4 }, tropical: {} }, anchors, moon)[0]?.kind).toBe('jupiterReturn');
  });
});

describe('skyPalette', () => {
  it('darkens the sky as the Sun sets and fades stars by day', () => {
    expect(skyGradient(-30).zenith).toBe('#050817');
    expect(skyGradient(60).zenith).toBe('#3a7fd6');
    expect(skyGradient(1.5).horizon).not.toBe(skyGradient(-8).horizon);
    expect(starVisibility(30)).toBe(0.14);
    expect(starVisibility(-20)).toBe(1);
    expect(sunGlowStrength(-20)).toBe(0);
    expect(sunGlowStrength(2)).toBe(1);
  });

  it('picks readable ink and wraps sign colours', () => {
    expect(inkFor('#f4b63c')).toBe('#14172a');
    expect(inkFor('#5d50b5')).toBe('#ffffff');
    expect(signColor(12)).toBe(signColor(0));
  });
});

describe('skyLayout', () => {
  it('pushes overlapping discs apart and leaves lone discs alone', () => {
    const pos = separateDiscs([
      { id: 'a', x: 0, y: 0, r: 10 },
      { id: 'b', x: 5, y: 0, r: 10 },
      { id: 'c', x: 100, y: 100, r: 10 },
    ]);
    const a = pos.get('a');
    const b = pos.get('b');
    expect(Math.hypot((b?.x ?? 0) - (a?.x ?? 0), (b?.y ?? 0) - (a?.y ?? 0))).toBeGreaterThanOrEqual(21.9);
    expect(pos.get('c')).toEqual({ x: 100, y: 100 });
  });

  it('places labels on a free side and drops unforced labels with no room', () => {
    const placed = placeLabels(
      [
        { id: 'free', x: 0, y: 0, r: 5, width: 30, height: 10 },
        { id: 'boxed', x: 200, y: 0, r: 5, width: 30, height: 10 },
      ],
      [{ x0: 150, y0: -60, x1: 260, y1: 60 }],
    );
    expect(placed.get('free')?.anchor).toBe('start');
    expect(placed.has('boxed')).toBe(false);
  });

  it('trims an arrow end without overshooting', () => {
    const s = trimSegment(0, 0, 100, 0, 10);
    expect(s.x2).toBe(90);
    expect(trimSegment(0, 0, 10, 0, 10).x2).toBe(7);
  });
});
