import { useMemo } from 'react';
import type { NatalChart } from '../../astro/chart';
import { parseInfluenceRules, signInfluence, type InfluenceBody, type InfluenceSystem, type SignInfluence } from '../../astro/influence';
import type { ZodiacSystem } from '../../astro/sky';
import rulesJson from '../../data/influence.rules.json';
import { t } from '../../i18n/strings';
import { formatDegreeInSign } from '../../lib/degrees';
import { focusedSign, focusRole, personalSigns, type FocusPick, type FocusRole, type PersonalSignsByZodiac } from '../../lib/focusSign';
import { liveNotes, type LiveNote } from '../../lib/liveNotes';
import { signNameOf } from '../../astro/angles';
import type { BodySign } from './compass/CompassObjects';
import type { NatalLongitudes } from './objectCardModel';
import { frameSignIndices, type SkyFrame } from './useSkyFrame';

/** Influence rules, validated once at load. */
export const INFLUENCE_RULES = parseInfluenceRules(rulesJson);

/** Natal data the sky views need, derived once per chart. */
export interface NatalSkyData {
  signs: PersonalSignsByZodiac;
  /** Natal longitudes by body (+ ASC) in each zodiac. */
  longitudes: NatalLongitudes;
  /** Natal tropical Sun / Moon / ASC for the marks on tonight's ecliptic. */
  tropicalMarks: Readonly<Record<'Sun' | 'Moon' | 'ASC', number>>;
  natalSigns: Readonly<Record<ZodiacSystem, Readonly<Record<string, number>>>>;
}

/** Derives the natal data used by the compass, astrolabe, lanes and notes. */
export function useNatalSkyData(natal: NatalChart): NatalSkyData {
  return useMemo(() => {
    const tropical: Record<string, number> = Object.fromEntries(natal.western.planets.map((p) => [p.id, p.longitude]));
    const sidereal: Record<string, number> = Object.fromEntries(natal.vedic.planets.map((p) => [p.id, p.longitude]));
    const westernRahu = sidereal.Rahu === undefined ? undefined : (sidereal.Rahu + natal.vedic.ayanamsa) % 360;
    const tropicalAll = { ...tropical, ...(westernRahu === undefined ? {} : { Rahu: westernRahu, Ketu: (westernRahu + 180) % 360 }) };
    const longitudes = { tropical: { ...tropicalAll, ASC: natal.western.ascendant.longitude }, sidereal: { ...sidereal, ASC: natal.vedic.lagna.longitude } };
    const signOf = (m: Record<string, number>): Record<string, number> => Object.fromEntries(Object.entries(m).map(([k, v]) => [k, Math.floor(v / 30)]));
    return {
      signs: personalSigns(natal),
      longitudes,
      tropicalMarks: { Sun: tropical.Sun ?? 0, Moon: tropical.Moon ?? 0, ASC: natal.western.ascendant.longitude },
      natalSigns: { tropical: signOf(tropicalAll), sidereal: signOf(sidereal) },
    };
  }, [natal]);
}

/** Everything derived from one sky frame for the current focus. */
export interface SkyModel {
  focusIdx: number;
  risingIdx: number;
  role: FocusRole;
  system: InfluenceSystem;
  influence: SignInfluence;
  bodySigns: ReadonlyMap<string, BodySign>;
  notes: LiveNote[];
  natalTitles: Readonly<Record<'Sun' | 'Moon' | 'ASC', string>>;
}

/** Focus, influence, sign positions and live notes for a frame (cheap; recomputed per frame). */
export function useSkyModel(frame: SkyFrame, zodiac: ZodiacSystem, pick: FocusPick, method: InfluenceSystem | null, natal: NatalSkyData): SkyModel {
  const focusIdx = focusedSign(pick, natal.signs, zodiac);
  const system: InfluenceSystem = method ?? (zodiac === 'sidereal' ? 'vedic' : 'western');
  const influence = useMemo(
    () => signInfluence(frameSignIndices(frame, zodiac).map((b) => ({ id: b.id as InfluenceBody, signIndex: b.signIndex })), focusIdx, system, INFLUENCE_RULES),
    [frame, zodiac, focusIdx, system],
  );
  const bodySigns = useMemo(
    () => new Map(frame.bodyLongitudes.map((b) => {
      const lon = zodiac === 'sidereal' ? b.sidereal : b.tropical;
      return [b.id, { signIndex: Math.floor(lon / 30), degree: lon % 30 }] as const;
    })),
    [frame, zodiac],
  );
  const notes = useMemo(() => {
    const sid = Object.fromEntries(frameSignIndices(frame, 'sidereal').map((b) => [b.id, b.signIndex]));
    const trop = Object.fromEntries(frameSignIndices(frame, 'tropical').map((b) => [b.id, b.signIndex]));
    const n = natal.natalSigns;
    return liveNotes(
      { sidereal: sid, tropical: trop },
      { rashi: natal.signs.sidereal.mine, sunSign: natal.signs.tropical.mine, jupiter: n.sidereal.Jupiter ?? -1, saturn: n.sidereal.Saturn ?? -1 },
      { phaseAngle: frame.moonPhaseDeg, lit: frame.moonLit },
    );
  }, [frame, natal]);
  const natalTitles = useMemo(() => {
    const title = (id: 'Sun' | 'Moon' | 'ASC'): string => {
      const lon = natal.longitudes[zodiac][id] ?? 0;
      const params = { body: id === 'ASC' ? '' : t(`planet${id}`), sign: signNameOf(Math.floor(lon / 30)), deg: formatDegreeInSign(lon % 30), zodiac: t(zodiac === 'sidereal' ? 'zodiacLabelSidereal' : 'zodiacLabelTropical') };
      return t(id === 'ASC' ? 'natalAscTitle' : 'natalMarkTitle', params);
    };
    return { Sun: title('Sun'), Moon: title('Moon'), ASC: title('ASC') };
  }, [natal, zodiac]);
  return { focusIdx, risingIdx: natal.signs[zodiac].rising, role: focusRole(focusIdx, natal.signs, zodiac), system, influence, bodySigns, notes, natalTitles };
}
