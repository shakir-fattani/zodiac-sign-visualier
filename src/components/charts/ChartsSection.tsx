import { useId, useState } from 'react';
import type { NatalChart } from '../../astro/chart';
import { t } from '../../i18n/strings';
import type { SystemMode } from '../../lib/birthInput';
import { NorthIndianChart } from './NorthIndianChart';
import { SouthIndianChart } from './SouthIndianChart';
import type { VedicTransit, WesternTransit } from './types';
import { SegmentedControl } from '../ui/SegmentedControl';
import { WesternWheel } from './WesternWheel';

interface ChartsSectionProps {
  chart: NatalChart;
  systemMode: SystemMode;
  /** Transits at the selected moment (outer ring on the wheel, t· marks on the Vedic charts). */
  transits?: { western: readonly WesternTransit[]; vedic: readonly VedicTransit[] };
  /** Shown under the heading, e.g. "The outer ring and t· marks show transits for …". */
  note?: string;
}

type VedicStyle = 'north' | 'south';

/** Western wheel and Vedic chart, following the systems toggle. */
export function ChartsSection({ chart, systemMode, transits, note }: ChartsSectionProps) {
  const uid = useId();
  const [style, setStyle] = useState<VedicStyle>('north');
  const showWestern = systemMode === 'western' || systemMode === 'both';
  const showVedic = systemMode === 'vedic' || systemMode === 'both';
  const sideBySide = showWestern && showVedic;

  return (
    <section className="space-y-3" aria-label={t('chartsHeading')}>
      <h3 className="font-[family-name:var(--font-display)] text-[length:var(--text-lg)]">{t('chartsHeading')}</h3>
      {note ? <p className="text-sm text-[var(--text-muted)]">{note}</p> : null}
      <div className={sideBySide ? 'grid min-w-0 items-start gap-8 lg:grid-cols-2' : 'grid min-w-0 gap-8'}>
        {showWestern ? <WesternWheel chart={chart.western} transits={transits?.western} /> : null}
        {showVedic ? (
          <div className="min-w-0 space-y-3">
            <SegmentedControl
              name={`vedic-style-${uid}`}
              legend={t('chartStyle')}
              value={style}
              onChange={setStyle}
              options={[
                { value: 'north', label: t('chartNorth') },
                { value: 'south', label: t('chartSouth') },
              ]}
            />
            {style === 'north' ? (
              <NorthIndianChart chart={chart.vedic} transits={transits?.vedic} />
            ) : (
              <SouthIndianChart chart={chart.vedic} transits={transits?.vedic} />
            )}
          </div>
        ) : null}
      </div>
    </section>
  );
}
