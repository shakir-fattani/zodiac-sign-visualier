import { describe, expect, it } from 'vitest';
import rulesJson from '../../src/data/influence.rules.json';
import { parseInfluenceRules, signInfluence, type InfluenceBody } from '../../src/astro/influence';
import { transitsOverNatal } from '../../src/astro/moment';
import { computeNatalChart } from '../../src/astro/chart';
import { FIXTURE_A } from './fixtures';

const rules = parseInfluenceRules(rulesJson);
const PISCES = 11;
const LIBRA = 6;

describe('Vedic drishti (inclusive counting)', () => {
  it('every planet aspects the 7th; Mars 4/8, Jupiter 5/9, Saturn 3/10, nodes 5/9', () => {
    // Bodies placed so the focused sign (Pisces) is the given count from each.
    const at = (count: number) => (((PISCES - (count - 1)) % 12) + 12) % 12;
    const cases: [InfluenceBody, number, boolean][] = [
      ['Sun', 7, true], ['Sun', 5, false],
      ['Mars', 4, true], ['Mars', 8, true], ['Mars', 5, false],
      ['Jupiter', 5, true], ['Jupiter', 9, true], ['Jupiter', 4, false],
      ['Saturn', 3, true], ['Saturn', 10, true], ['Saturn', 5, false],
      ['Rahu', 9, true], ['Ketu', 5, true],
    ];
    for (const [body, count, expected] of cases) {
      const r = signInfluence([{ id: body, signIndex: at(count) }], PISCES, 'vedic', rules);
      expect(r.influences.some((i) => i.kind === 'drishti'), `${body} from ${count}`).toBe(expected);
    }
  });

  it('ignores the outer planets in the Vedic system', () => {
    expect(signInfluence([{ id: 'Neptune', signIndex: PISCES }], PISCES, 'vedic', rules).influences).toHaveLength(0);
  });
});

describe('Western whole-sign aspects', () => {
  it('maps counts to aspects and shifts tone: trine softens, square sharpens', () => {
    const r = signInfluence(
      [
        { id: 'Saturn', signIndex: (LIBRA + 4) % 12 }, // Saturn in Aquarius: Libra is 9th from it → trine
        { id: 'Venus', signIndex: (LIBRA + 3) % 12 }, // Venus in Capricorn: Libra is 10th → square
        { id: 'Moon', signIndex: (LIBRA + 6) % 12 }, // Moon in Aries: opposition
      ],
      LIBRA,
      'western',
      rules,
    );
    const by = (b: string) => r.influences.find((i) => i.body === b);
    expect(by('Saturn')).toMatchObject({ kind: 'aspect', aspect: 'trine', tone: 'mixed' });
    expect(by('Venus')).toMatchObject({ kind: 'aspect', aspect: 'square', tone: 'mixed' });
    expect(by('Moon')).toMatchObject({ kind: 'aspect', aspect: 'opposition', tone: 'challenging' });
  });
});

describe('Fixture A focus at 2026-11-27 (sidereal Pisces)', () => {
  const natal = computeNatalChart(FIXTURE_A);
  const tr = transitsOverNatal(new Date('2026-11-27T00:00:00Z'), natal, { includeSpeed: false });
  const r = signInfluence(tr.vedic.map((t) => ({ id: t.id as InfluenceBody, signIndex: t.signIndex })), PISCES, 'vedic', rules);

  it('has Saturn occupying Pisces and an overall challenging tone', () => {
    expect(r.sign).toBe('Pisces');
    expect(r.occupants).toContain('Saturn');
    expect(r.tone).toBe('challenging');
  });
});

it('validates rules', () => {
  expect(() => parseInfluenceRules({})).toThrow(TypeError);
  expect(() => parseInfluenceRules({ ...rulesJson, drishti: { default: [13] } })).toThrow(/drishti/);
  expect(() => parseInfluenceRules({ ...rulesJson, nature: { ...rulesJson.nature, Sun: 'great' } })).toThrow(/nature.Sun/);
});
