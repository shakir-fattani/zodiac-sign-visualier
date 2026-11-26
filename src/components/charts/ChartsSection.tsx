import { useId, useState } from 'react';
import { degreeInSign, norm360, signIndex } from '../../astro/angles';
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
}

type VedicStyle = 'north' | 'south';

/** Western wheel and Vedic chart, following the systems toggle. */
export function ChartsSection({ chart, systemMode }: ChartsSectionProps) {
  const uid = useId();
  const [style, setStyle] = useState<VedicStyle>('north');
  const demo = demoTransits(chart);
  const showWestern = systemMode === 'western' || systemMode === 'both';
  const showVedic = systemMode === 'vedic' || systemMode === 'both';
  const sideBySide = showWestern && showVedic;

  return (
    <section className="space-y-3" aria-label={t('chartsHeading')}>
      <h3 className="font-[family-name:var(--font-display)] text-[length:var(--text-lg)]">{t('chartsHeading')}</h3>
      <div className={sideBySide ? 'grid min-w-0 items-start gap-8 lg:grid-cols-2' : 'grid min-w-0 gap-8'}>
        {showWestern ? <WesternWheel chart={chart.western} transits={demo.western} /> : null}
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
              <NorthIndianChart chart={chart.vedic} transits={demo.vedic} />
            ) : (
              <SouthIndianChart chart={chart.vedic} transits={demo.vedic} />
            )}
          </div>
        ) : null}
      </div>
    </section>
  );
}

function demoTransits(chart: NatalChart): { western?: WesternTransit[]; vedic?: VedicTransit[] } {
  if (!import.meta.env.DEV) return {};
  if (typeof window === 'undefined') return {};
  if (new URLSearchParams(window.location.search).get('demoTransits') !== '1') return {};
  return {
    western: chart.western.planets.map((planet) => ({
      id: planet.id,
      longitude: norm360(planet.longitude + 40),
      label: planet.id,
    })),
    vedic: chart.vedic.planets.map((planet) => {
      const longitude = norm360(planet.longitude + 40);
      return {
        id: planet.id,
        signIndex: signIndex(longitude),
        degree: degreeInSign(longitude),
        retrograde: planet.retrograde,
      };
    }),
  };
}
