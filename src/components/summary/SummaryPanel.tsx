import type { NatalChart } from '../../astro/chart';
import type { BoundaryNote, LagnaChange, RangeRow } from '../../astro/sensitivity';
import { t } from '../../i18n/strings';
import { formatAyanamsa } from '../../lib/degrees';
import { formatBoundaryNote } from '../../lib/boundaryText';
import type { SystemMode } from '../../lib/birthInput';
import { PlacementCard } from './PlacementCard';
import { WesternPlanetTable, VedicPlanetTable } from './PlanetTable';
import { RangeTable } from './RangeTable';

interface SummaryPanelProps {
  chart: NatalChart;
  systemMode: SystemMode;
  boundaryNotes: BoundaryNote[];
  rangeRows: RangeRow[];
  lagnaChanges: LagnaChange[];
  usedRangeMidpoint: boolean;
}

function lagnaRowHighlight(rows: RangeRow[], index: number): boolean {
  if (index === 0) return false;
  const prev = rows[index - 1];
  const cur = rows[index];
  if (!prev || !cur) return false;
  return prev.vedicLagna.signIndex !== cur.vedicLagna.signIndex;
}

export function SummaryPanel({
  chart,
  systemMode,
  boundaryNotes,
  rangeRows,
  lagnaChanges,
  usedRangeMidpoint,
}: SummaryPanelProps) {
  const showWestern = systemMode === 'western' || systemMode === 'both';
  const showVedic = systemMode === 'vedic' || systemMode === 'both';
  const westernSun = chart.western.planets.find((p) => p.id === 'Sun');
  const westernMoon = chart.western.planets.find((p) => p.id === 'Moon');
  const moon = chart.vedic.planets.find((p) => p.id === 'Moon');
  const rahu = chart.vedic.planets.find((p) => p.id === 'Rahu');
  const ketu = chart.vedic.planets.find((p) => p.id === 'Ketu');
  if (!westernSun || !westernMoon || !moon || !rahu || !ketu) return null;
  const nodeWord = chart.vedic.nodeType === 'mean' ? t('nodeLabelMean') : t('nodeLabelTrue');

  return (
    <div className="space-y-8">
      <header>
        <h2 className="font-[family-name:var(--font-display)] text-[length:var(--text-2xl)] text-[var(--text)]">{t('results')}</h2>
        {chart.timeUnknown ? (
          <p className="mt-2 text-sm text-[var(--text-muted)]" role="status">
            {t('unknownTimeWarning')}
          </p>
        ) : null}
        {usedRangeMidpoint ? (
          <p className="mt-1 text-sm text-[var(--text-muted)]" role="status">
            {t('rangeMidpointNote')}
          </p>
        ) : null}
      </header>

      {showWestern ? (
        <section className="space-y-3">
          <h3 className="text-[length:var(--text-xs)] uppercase tracking-wide text-[var(--text-muted)]">{t('westernBigThree')}</h3>
          <div className="grid gap-3 sm:grid-cols-3">
            <PlacementCard label={t('sun')} sign={westernSun.sign} degree={westernSun.degree} house={westernSun.house} large />
            <PlacementCard label={t('moon')} sign={westernMoon.sign} degree={westernMoon.degree} house={westernMoon.house} large />
            <PlacementCard
              label={t('rising')}
              sign={chart.western.ascendant.sign}
              degree={chart.western.ascendant.degree}
              large
            />
          </div>
          {chart.western.fellBackToWholeSign ? (
            <p className="text-sm text-[var(--text-muted)]">{t('wholeSignFallback')}</p>
          ) : null}
          <WesternPlanetTable title={t('planetTableWestern')} planets={chart.western.planets} />
        </section>
      ) : null}

      {showVedic ? (
        <section className="space-y-3">
          <h3 className="text-[length:var(--text-xs)] uppercase tracking-wide text-[var(--text-muted)]">{t('vedicHighlights')}</h3>
          <p className="text-sm tabular-nums text-[var(--text-muted)]">
            {t('ayanamsa')}: {formatAyanamsa(chart.vedic.ayanamsa)}
          </p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <PlacementCard label={t('lagna')} sign={chart.vedic.lagna.sign} degree={chart.vedic.lagna.degree} large />
            <PlacementCard
              label={t('rashi')}
              sign={moon.sign}
              degree={moon.degree}
              house={moon.house}
              extra={`${moon.nakshatra.name} · ${t('pada')} ${moon.nakshatra.pada}`}
              large
            />
            <PlacementCard
              label={t('rahuKetu')}
              sign={rahu.sign}
              degree={rahu.degree}
              extra={`Rahu ${rahu.sign} · Ketu ${ketu.sign} (${nodeWord})`}
            />
          </div>
          <VedicPlanetTable title={t('planetTableVedic')} planets={chart.vedic.planets} />
        </section>
      ) : null}

      {rangeRows.length > 0 ? (
        <RangeTable rows={rangeRows} changes={lagnaChanges} lagnaHighlight={(_row, i) => lagnaRowHighlight(rangeRows, i)} />
      ) : null}

      {boundaryNotes.length > 0 ? (
        <section className="space-y-2 border-t border-[var(--rule)] pt-4">
          <h3 className="font-[family-name:var(--font-display)] text-[length:var(--text-lg)]">{t('boundaryNotes')}</h3>
          <ul className="list-disc space-y-2 pl-5 text-sm text-[var(--text-muted)]">
            {boundaryNotes.map((note) => (
              <li key={note.point}>{formatBoundaryNote(note)}</li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}