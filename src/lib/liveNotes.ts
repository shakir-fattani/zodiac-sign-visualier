import { sadeSatiPhase, type SadeSatiPhase } from '../astro/transits';

/** Sign indices of the moment's bodies in each zodiac. */
export interface NoteBodies {
  sidereal: Readonly<Partial<Record<string, number>>>;
  tropical: Readonly<Partial<Record<string, number>>>;
}

/** Natal anchors the notes compare against. */
export interface NoteAnchors {
  /** Natal Moon sign (sidereal), the Rashi. */
  rashi: number;
  /** Natal Sun sign (tropical). */
  sunSign: number;
  /** Natal sidereal signs of Jupiter and Saturn. */
  jupiter: number;
  saturn: number;
}

/** One plain-language note about the moment. */
export type LiveNote =
  | { kind: 'moonInRashi'; sign: number }
  | { kind: 'sunInSunSign'; sign: number }
  | { kind: 'sadeSati'; phase: Exclude<SadeSatiPhase, null>; saturnSign: number }
  | { kind: 'jupiterReturn'; sign: number }
  | { kind: 'saturnReturn'; sign: number }
  | { kind: 'moonPhase'; phaseAngle: number; lit: number; tropicalSign: number; siderealSign: number };

/** Every note that applies, most personal first; the Moon phase is always last, so the list is never empty. */
export function liveNotes(bodies: NoteBodies, anchors: NoteAnchors, moon: { phaseAngle: number; lit: number }): LiveNote[] {
  const sid = (id: string): number | undefined => bodies.sidereal[id];
  const out: LiveNote[] = [];
  if (sid('Moon') === anchors.rashi) out.push({ kind: 'moonInRashi', sign: anchors.rashi });
  if (bodies.tropical.Sun === anchors.sunSign) out.push({ kind: 'sunInSunSign', sign: anchors.sunSign });
  const saturn = sid('Saturn');
  const phase = saturn === undefined ? null : sadeSatiPhase(saturn, anchors.rashi);
  if (phase && saturn !== undefined) out.push({ kind: 'sadeSati', phase, saturnSign: saturn });
  if (sid('Jupiter') === anchors.jupiter) out.push({ kind: 'jupiterReturn', sign: anchors.jupiter });
  if (saturn === anchors.saturn) out.push({ kind: 'saturnReturn', sign: anchors.saturn });
  out.push({ kind: 'moonPhase', phaseAngle: moon.phaseAngle, lit: moon.lit, tropicalSign: bodies.tropical.Moon ?? 0, siderealSign: sid('Moon') ?? 0 });
  return out;
}
