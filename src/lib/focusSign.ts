import type { NatalChart } from '../astro/chart';
import type { ZodiacSystem } from '../astro/sky';

/** The person's own sign and rising sign in one zodiac. */
export interface PersonalSigns {
  /** Sun sign (tropical) or Rashi / Moon sign (sidereal). */
  mine: number;
  /** Rising sign (tropical ASC) or Lagna (sidereal). */
  rising: number;
}

/** Personal signs for both zodiacs. */
export type PersonalSignsByZodiac = Readonly<Record<ZodiacSystem, PersonalSigns>>;

/** Personal signs from a natal chart: Sun + ASC (tropical), Moon + Lagna (sidereal). */
export function personalSigns(natal: NatalChart): PersonalSignsByZodiac {
  const sun = natal.western.planets.find((p) => p.id === 'Sun');
  const moon = natal.vedic.planets.find((p) => p.id === 'Moon');
  return {
    tropical: { mine: sun?.signIndex ?? 0, rising: natal.western.ascendant.signIndex },
    sidereal: { mine: moon?.signIndex ?? 0, rising: natal.vedic.lagna.signIndex },
  };
}

/** A user-picked focus per zodiac; null means "my own sign". */
export type FocusPick = Readonly<Record<ZodiacSystem, number | null>>;

/** No pick: both zodiacs focus the person's own sign. */
export const NO_FOCUS_PICK: FocusPick = { tropical: null, sidereal: null };

/** The focused sign index in a zodiac. */
export function focusedSign(pick: FocusPick, signs: PersonalSignsByZodiac, zodiac: ZodiacSystem): number {
  return pick[zodiac] ?? signs[zodiac].mine;
}

/** Records a pick; picking your own sign clears the pick so it follows the default again. */
export function withFocusPick(pick: FocusPick, signs: PersonalSignsByZodiac, zodiac: ZodiacSystem, signIndex: number): FocusPick {
  return { ...pick, [zodiac]: signIndex === signs[zodiac].mine ? null : signIndex };
}

/** What the focused sign is to the person. */
export type FocusRole = 'mine' | 'rising' | 'picked';

/** Role of a sign for the person in a zodiac ("mine" wins when the sign is both). */
export function focusRole(signIndex: number, signs: PersonalSignsByZodiac, zodiac: ZodiacSystem): FocusRole {
  if (signIndex === signs[zodiac].mine) return 'mine';
  if (signIndex === signs[zodiac].rising) return 'rising';
  return 'picked';
}
