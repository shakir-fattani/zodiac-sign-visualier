import { useDeferredValue, useMemo } from 'react';
import type { NatalChart } from '../../astro/chart';
import { transitsOverNatal } from '../../astro/moment';
import { zonedDateTime } from '../../i18n/skyCopy';
import { t } from '../../i18n/strings';
import type { SystemMode } from '../../lib/birthInput';
import { useMoment } from '../../state/MomentProvider';
import { ChartsSection } from '../charts/ChartsSection';
import { TransitTable } from '../charts/TransitTable';

/** Props for {@link ChartsAtMoment}. */
export interface ChartsAtMomentProps {
  chart: NatalChart;
  systemMode: SystemMode;
}

/**
 * The natal charts with transits for the selected moment. Uses a deferred cursor so scrubbing and playback stay
 * smooth, and skips retrograde speeds while playing.
 */
export function ChartsAtMoment({ chart, systemMode }: ChartsAtMomentProps) {
  const { state } = useMoment();
  const cursorMs = useDeferredValue(state.cursorMs);
  const includeSpeed = !state.playing;
  const transits = useMemo(() => transitsOverNatal(new Date(cursorMs), chart, { includeSpeed }), [cursorMs, chart, includeSpeed]);
  const mapped = useMemo(
    () => ({
      western: transits.western.map((w) => ({ id: w.id, longitude: w.longitude, label: t(`planet${w.id}`) })),
      vedic: transits.vedic.map((v) => ({ id: v.id, signIndex: v.signIndex, degree: v.degree, retrograde: v.retrograde ?? false })),
    }),
    [transits],
  );
  const when = zonedDateTime(cursorMs, state.zone);
  const dateLabel = `${when.longDate}, ${when.time}`;
  return (
    <div className="space-y-6">
      <ChartsSection chart={chart} systemMode={systemMode} transits={mapped} note={t('chartsAtMoment', { date: dateLabel })} />
      <TransitTable transits={transits.vedic} dateLabel={dateLabel} />
    </div>
  );
}
