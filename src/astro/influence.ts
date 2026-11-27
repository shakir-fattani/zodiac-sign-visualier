import { houseFromSign, signNameOf, type SignName } from './angles';

/** Bodies that can influence a sign. */
export type InfluenceBody = 'Sun' | 'Moon' | 'Mercury' | 'Venus' | 'Mars' | 'Jupiter' | 'Saturn' | 'Uranus' | 'Neptune' | 'Pluto' | 'Rahu' | 'Ketu';

/** Which tradition's aspect rules to apply. */
export type InfluenceSystem = 'vedic' | 'western';

/** Supportive / mixed / challenging. */
export type InfluenceTone = 'supportive' | 'mixed' | 'challenging';

/** Whole-sign Western aspect names. */
export type WesternAspect = 'sextile' | 'square' | 'trine' | 'opposition';

/** How one body touches the focused sign. */
export interface Influence {
  body: InfluenceBody;
  /** `occupies` = in the sign; `drishti` = Vedic aspect; `aspect` = Western whole-sign aspect. */
  kind: 'occupies' | 'drishti' | 'aspect';
  /** Western aspect name (kind `aspect` only). */
  aspect?: WesternAspect;
  /** Sign count from the body to the focused sign, inclusive (1 = same sign, 7 = opposite). */
  count: number;
  tone: InfluenceTone;
}

/** Summary of how a sign is affected at a moment. */
export interface SignInfluence {
  sign: SignName;
  signIndex: number;
  occupants: InfluenceBody[];
  influences: Influence[];
  score: number;
  tone: InfluenceTone;
}

/** Influence rules (loaded from `src/data/influence.rules.json`). */
export interface InfluenceRules {
  nature: Record<InfluenceBody, InfluenceTone>;
  drishti: Partial<Record<InfluenceBody, number[]>> & { default: number[] };
  vedicBodies: InfluenceBody[];
  westernBodies: InfluenceBody[];
  westernAspects: Record<string, WesternAspect>;
  soften: WesternAspect[];
  sharpen: WesternAspect[];
  weights: { occupies: number; aspect: number };
  thresholds: { supportive: number; challenging: number };
}

const BODIES: readonly InfluenceBody[] = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto', 'Rahu', 'Ketu'];
const TONES: readonly InfluenceTone[] = ['supportive', 'mixed', 'challenging'];
const ASPECTS: readonly WesternAspect[] = ['sextile', 'square', 'trine', 'opposition'];
const TONE_VALUE: Record<InfluenceTone, number> = { supportive: 1, mixed: 0, challenging: -1 };

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}
function isCountList(v: unknown): v is number[] {
  return Array.isArray(v) && v.every((n) => Number.isInteger(n) && n >= 1 && n <= 12);
}
function isBodyList(v: unknown): v is InfluenceBody[] {
  return Array.isArray(v) && v.every((b) => (BODIES as readonly unknown[]).includes(b));
}
function isAspectList(v: unknown): v is WesternAspect[] {
  return Array.isArray(v) && v.every((a) => (ASPECTS as readonly unknown[]).includes(a));
}
function finite(v: unknown, name: string): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) throw new TypeError(`influenceRules.${name} must be a number`);
  return v;
}

function parseNature(raw: unknown): Record<InfluenceBody, InfluenceTone> {
  if (!isRecord(raw)) throw new TypeError('influenceRules.nature must be an object');
  return Object.fromEntries(
    BODIES.map((b) => {
      const t = raw[b];
      if (!(TONES as readonly unknown[]).includes(t)) throw new TypeError(`influenceRules.nature.${b} is invalid`);
      return [b, t as InfluenceTone];
    }),
  ) as Record<InfluenceBody, InfluenceTone>;
}

function parseDrishti(raw: unknown): InfluenceRules['drishti'] {
  if (!isRecord(raw) || !isCountList(raw.default)) throw new TypeError('influenceRules.drishti.default is invalid');
  const out: InfluenceRules['drishti'] = { default: raw.default };
  for (const b of BODIES) {
    const v = raw[b];
    if (v === undefined) continue;
    if (!isCountList(v)) throw new TypeError(`influenceRules.drishti.${b} is invalid`);
    out[b] = v;
  }
  return out;
}

/** Validates untrusted JSON as InfluenceRules; throws a TypeError naming the first bad field. */
export function parseInfluenceRules(raw: unknown): InfluenceRules {
  if (!isRecord(raw)) throw new TypeError('influenceRules must be an object');
  const { westernAspects, weights, thresholds } = raw;
  if (!isBodyList(raw.vedicBodies) || !isBodyList(raw.westernBodies)) throw new TypeError('influenceRules body lists are invalid');
  if (!isAspectList(raw.soften) || !isAspectList(raw.sharpen)) throw new TypeError('influenceRules.soften/sharpen are invalid');
  if (!isRecord(westernAspects) || !Object.entries(westernAspects).every(([k, v]) => isCountList([Number(k)]) && (ASPECTS as readonly unknown[]).includes(v))) {
    throw new TypeError('influenceRules.westernAspects is invalid');
  }
  if (!isRecord(weights) || !isRecord(thresholds)) throw new TypeError('influenceRules.weights/thresholds must be objects');
  const t = { supportive: finite(thresholds.supportive, 'thresholds.supportive'), challenging: finite(thresholds.challenging, 'thresholds.challenging') };
  if (t.supportive <= t.challenging) throw new TypeError('influenceRules.thresholds.supportive must exceed challenging');
  return {
    nature: parseNature(raw.nature),
    drishti: parseDrishti(raw.drishti),
    vedicBodies: raw.vedicBodies,
    westernBodies: raw.westernBodies,
    westernAspects: westernAspects as Record<string, WesternAspect>,
    soften: raw.soften,
    sharpen: raw.sharpen,
    weights: { occupies: finite(weights.occupies, 'weights.occupies'), aspect: finite(weights.aspect, 'weights.aspect') },
    thresholds: t,
  };
}

function shiftTone(tone: InfluenceTone, by: -1 | 0 | 1): InfluenceTone {
  const idx = Math.min(2, Math.max(0, TONES.indexOf(tone) - by));
  return TONES[idx] ?? tone;
}

function influenceOf(body: InfluenceBody, count: number, system: InfluenceSystem, rules: InfluenceRules): Influence | null {
  const nature = rules.nature[body];
  if (count === 1) return { body, kind: 'occupies', count, tone: nature };
  if (system === 'vedic') {
    const counts = rules.drishti[body] ?? rules.drishti.default;
    return counts.includes(count) ? { body, kind: 'drishti', count, tone: nature } : null;
  }
  const aspect = rules.westernAspects[String(count)];
  if (!aspect) return null;
  const by = rules.soften.includes(aspect) ? 1 : rules.sharpen.includes(aspect) ? -1 : 0;
  return { body, kind: 'aspect', aspect, count, tone: shiftTone(nature, by) };
}

/**
 * How the sign at `focusSignIndex` is affected by bodies at the given sign indices: occupants, Vedic drishti (counted
 * inclusively from the body's sign) or Western whole-sign aspects, each with a tone, plus an overall tone.
 */
export function signInfluence(
  bodies: readonly { id: InfluenceBody; signIndex: number }[],
  focusSignIndex: number,
  system: InfluenceSystem,
  rules: InfluenceRules,
): SignInfluence {
  const allowed = system === 'vedic' ? rules.vedicBodies : rules.westernBodies;
  const influences = bodies
    .filter((b) => allowed.includes(b.id))
    .flatMap((b) => {
      const inf = influenceOf(b.id, houseFromSign(focusSignIndex, b.signIndex), system, rules);
      return inf ? [inf] : [];
    });
  const raw = influences.reduce((sum, i) => sum + TONE_VALUE[i.tone] * (i.kind === 'occupies' ? rules.weights.occupies : rules.weights.aspect), 0);
  const score = Math.round(raw * 100) / 100;
  const tone: InfluenceTone = score >= rules.thresholds.supportive ? 'supportive' : score <= rules.thresholds.challenging ? 'challenging' : 'mixed';
  const idx = ((focusSignIndex % 12) + 12) % 12;
  return { sign: signNameOf(idx), signIndex: idx, occupants: influences.filter((i) => i.kind === 'occupies').map((i) => i.body), influences, score, tone };
}
