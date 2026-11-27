import { useMemo } from 'react';
import type { NatalChart } from '../../astro/chart';
import type { ZodiacSystem } from '../../astro/sky';
import { useIngressSearch } from '../../hooks/useDeferredSearch';
import { t } from '../../i18n/strings';
import type { ScaleBounds } from '../../lib/timeScale';
import { ordinal } from '../../lib/momentCaption';
import type { Milestone } from '../timeline/MilestoneChips';
import { DateTime } from 'luxon';

/** Natal sign of a body in a zodiac. */
function natalSign(natal: NatalChart, id: 'Jupiter' | 'Saturn', zodiac: ZodiacSystem): number {
  const list = zodiac === 'sidereal' ? natal.vedic.planets : natal.western.planets;
  return list.find((p) => p.id === id)?.signIndex ?? 0;
}

/** Life milestones (birth, Saturn and Jupiter returns) and next ingresses of Jupiter and Saturn into the focused sign. */
export interface LifeMilestones {
  milestones: Milestone[];
  searching: boolean;
  /** Next ingress after the cursor (undefined while searching, null when none before 100). */
  nextJupiter: number | null | undefined;
  nextSaturn: number | null | undefined;
}

function ageAtMs(birthMs: number, ms: number, zone: string): number {
  return Math.floor(DateTime.fromMillis(ms, { zone }).diff(DateTime.fromMillis(birthMs, { zone }), 'years').years);
}

/** Deferred, memoised searches for returns and ingresses (never inside the frame loop). */
export function useLifeMilestones(natal: NatalChart, zodiac: ZodiacSystem, bounds: ScaleBounds, focusIdx: number, cursorMs: number): LifeMilestones {
  const birthMs = natal.time.utc.getTime();
  const zone = natal.input.zone;
  const nodeType = natal.vedic.nodeType;
  const base = { fromMs: bounds.minMs, untilMs: bounds.maxMs, system: zodiac, nodeType };
  const saturn = useIngressSearch({ ...base, body: 'Saturn', signIndex: natalSign(natal, 'Saturn', zodiac), returnsOnly: true });
  const jupiter = useIngressSearch({ ...base, body: 'Jupiter', signIndex: natalSign(natal, 'Jupiter', zodiac), returnsOnly: true });
  const jupIn = useIngressSearch({ ...base, body: 'Jupiter', signIndex: focusIdx });
  const satIn = useIngressSearch({ ...base, body: 'Saturn', signIndex: focusIdx });

  const milestones = useMemo(() => {
    const out: Milestone[] = [{ id: 'birth', ms: birthMs, glyph: '✦', label: t('milestoneBirth'), sub: DateTime.fromMillis(birthMs, { zone }).toFormat('yyyy') }];
    (saturn ?? []).forEach((ms, i) => out.push({ id: `sat${i}`, ms, glyph: '♄︎', label: t('milestoneSaturn', { n: ordinal(i + 1) }), sub: t('milestoneSub', { age: ageAtMs(birthMs, ms, zone) }) }));
    (jupiter ?? []).slice(0, 3).forEach((ms, i) => out.push({ id: `jup${i}`, ms, glyph: '♃︎', label: t('milestoneJupiter', { n: ordinal(i + 1) }), sub: t('milestoneSub', { age: ageAtMs(birthMs, ms, zone) }) }));
    return out.sort((a, b) => a.ms - b.ms);
  }, [saturn, jupiter, birthMs, zone]);

  const next = (list: number[] | null): number | null | undefined => (list === null ? undefined : (list.find((ms) => ms > cursorMs + 3_600_000) ?? null));
  return { milestones, searching: saturn === null || jupiter === null, nextJupiter: next(jupIn), nextSaturn: next(satIn) };
}
