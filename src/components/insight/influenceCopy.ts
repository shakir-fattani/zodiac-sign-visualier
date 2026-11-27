import { signNameOf } from '../../astro/angles';
import type { Influence, InfluenceRules, InfluenceSystem, SignInfluence, WesternAspect } from '../../astro/influence';
import { bodyName } from '../../i18n/skyCopy';
import { t, type StringKey } from '../../i18n/strings';
import { ordinal } from '../../lib/momentCaption';

const ASPECT_SENTENCE: Readonly<Record<WesternAspect, StringKey>> = {
  sextile: 'infAspectSextile',
  square: 'infAspectSquare',
  trine: 'infAspectTrine',
  opposition: 'infAspectOpposition',
};
const ASPECT_WORD: Readonly<Record<WesternAspect, StringKey>> = { sextile: 'aspectSextile', square: 'aspectSquare', trine: 'aspectTrine', opposition: 'aspectOpposition' };
const MODERN = new Set(['Uranus', 'Neptune', 'Pluto']);

/** The sign a body sits in, counted back from the focused sign (count is inclusive, 1 = same sign). */
function fromSign(inf: Influence, focusIdx: number): string {
  return signNameOf(focusIdx - (inf.count - 1));
}

/** Plain sentence and detail line for one influence. */
export function influenceSentence(inf: Influence, focusIdx: number, system: InfluenceSystem, rules: InfluenceRules): { title: string; detail: string } {
  const body = bodyName(inf.body);
  const sign = signNameOf(focusIdx);
  const brings = t('detailBrings', { theme: t(`theme${inf.body}`) });
  if (inf.kind === 'occupies') {
    return {
      title: t(system === 'western' ? 'infOccupyWestern' : 'infOccupyVedic', { body, sign }),
      detail: MODERN.has(inf.body) ? `${brings} ${t('detailModern')}` : brings,
    };
  }
  const from = fromSign(inf, focusIdx);
  if (inf.kind === 'drishti') {
    const special = !rules.drishti.default.includes(inf.count);
    return {
      title: t('infDrishti', { body, from, nth: ordinal(inf.count), sign }),
      detail: `${special ? t('detailDrishtiSpecial', { body }) : t('detailDrishtiDefault')} ${brings}`,
    };
  }
  const aspect = inf.aspect ?? 'trine';
  const soft = rules.soften.includes(aspect);
  return {
    title: t(ASPECT_SENTENCE[aspect], { body, from, sign }),
    detail: `${brings} ${t(soft ? 'detailSoften' : 'detailSharpen', { aspect: t(ASPECT_WORD[aspect]) })}`,
  };
}

/** Overall summary sentence ("A good stretch for Libra: 3 supportive vs 1 challenging influences."). */
export function influenceSummary(si: SignInfluence): string {
  const sign = si.sign;
  if (si.influences.length === 0) return t('summaryQuiet', { sign });
  const sup = si.influences.filter((i) => i.tone === 'supportive').length;
  const ch = si.influences.filter((i) => i.tone === 'challenging').length;
  const mix = si.influences.length - sup - ch;
  if (si.tone === 'supportive') return t('summarySupportive', { sign, sup, ch });
  if (si.tone === 'challenging') return t('summaryChallenging', { sign, sup, ch });
  return t('summaryMixed', { sign, sup, ch, mix });
}
