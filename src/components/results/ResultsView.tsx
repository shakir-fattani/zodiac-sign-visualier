import type { NatalChart } from '../../astro/chart';
import type { BoundaryNote, LagnaChange, RangeRow } from '../../astro/sensitivity';
import { zonedDateTime } from '../../i18n/skyCopy';
import { t } from '../../i18n/strings';
import type { SystemMode } from '../../lib/birthInput';
import { MomentProvider } from '../../state/MomentProvider';
import { HundredYearSky } from '../sky/HundredYearSky';
import { SummaryPanel } from '../summary/SummaryPanel';
import { ChartsAtMoment } from './ChartsAtMoment';

/** Props for {@link ResultsView}. */
export interface ResultsViewProps {
  chart: NatalChart;
  placeLabel: string;
  systemMode: SystemMode;
  boundaryNotes: BoundaryNote[];
  rangeRows: RangeRow[];
  lagnaChanges: LagnaChange[];
  usedRangeMidpoint: boolean;
}

/** Everything after Calculate (lazy-loaded): the Hundred-Year Sky hero, the summary cards and the charts at the moment. */
export default function ResultsView(p: ResultsViewProps) {
  const birthMs = p.chart.time.utc.getTime();
  const zone = p.chart.input.zone;
  const born = zonedDateTime(birthMs, zone);
  return (
    <MomentProvider birthMs={birthMs} zone={zone}>
      <section className="hero" aria-labelledby="hero-title">
        <p className="eyebrow">{t('heroEyebrow')}</p>
        <div className="hero-head">
          <h2 className="hero-title" id="hero-title">
            {t('heroTitle')} <em>{t('heroTitleAccent')}</em>
          </h2>
          <p className="hero-lede">
            {t('bornLine', { date: born.longDate, time: born.time, place: p.placeLabel || t('bornPlaceFallback') })} {t('bornLineTail')}
          </p>
        </div>
      </section>
      <HundredYearSky natal={p.chart} />
      <div className="results-below">
        <SummaryPanel
          chart={p.chart}
          systemMode={p.systemMode}
          boundaryNotes={p.boundaryNotes}
          rangeRows={p.rangeRows}
          lagnaChanges={p.lagnaChanges}
          usedRangeMidpoint={p.usedRangeMidpoint}
        />
        <ChartsAtMoment chart={p.chart} systemMode={p.systemMode} />
      </div>
    </MomentProvider>
  );
}
