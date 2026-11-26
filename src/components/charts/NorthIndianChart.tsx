import { useId } from 'react';
import { t } from '../../i18n/strings';
import { northIndianHouses, type NorthHouseGeometry } from '../../lib/chartGeometry';
import { DignityLegend } from './ChartLegend';
import { vedicRows } from './labels';
import { PlacementTable } from './PlacementTable';
import { StackedLabels } from './StackedLabels';
import type { NorthIndianChartProps, VedicTransit } from './types';
import { linesFor } from './vedicText';
import type { VedicChart } from '../../astro/chart';

export type { NorthIndianChartProps } from './types';

/** Diamond chart. House 1 is the top diamond; rashis are numbered, Aries = 1. */
export function NorthIndianChart({ chart, transits, title }: NorthIndianChartProps) {
  const uid = useId();
  const heading = title ?? t('vedicNorthTitle');
  return (
    <figure className="min-w-0">
      {title ? (
        <figcaption className="mb-2 font-[family-name:var(--font-display)] text-[length:var(--text-lg)]">{title}</figcaption>
      ) : null}
      <svg
        viewBox="0 0 400 400"
        role="img"
        aria-labelledby={`${uid}-title`}
        aria-describedby={`${uid}-desc`}
        className="mx-auto block h-auto w-full max-w-[560px]"
        style={{ fontFamily: 'var(--font-sans)' }}
      >
        <title id={`${uid}-title`}>{heading}</title>
        <desc id={`${uid}-desc`}>{t('vedicNorthDesc')}</desc>
        <rect width="400" height="400" fill="var(--surface)" />
        {northIndianHouses().map((house) => (
          <NorthHouse key={house.house} house={house} chart={chart} transits={transits} />
        ))}
        <NorthFrame />
      </svg>
      <DignityLegend showTransits={(transits?.length ?? 0) > 0} />
      <PlacementTable caption={t('placementTableCaption')} rows={vedicRows(chart, transits)} />
    </figure>
  );
}

function NorthHouse({
  house,
  chart,
  transits,
}: {
  house: NorthHouseGeometry;
  chart: VedicChart;
  transits?: readonly VedicTransit[];
}) {
  const signIdx = (chart.lagna.signIndex + house.house - 1) % 12;
  const lines = linesFor(chart, (planet) => planet.house === house.house, signIdx, transits);
  return (
    <g>
      <text
        x={house.rashiAnchor.x}
        y={house.rashiAnchor.y}
        textAnchor="middle"
        dominantBaseline="middle"
        fill="var(--text-muted)"
        fontSize={11}
      >
        {signIdx + 1}
      </text>
      <StackedLabels x={house.anchor.x} y={house.anchor.y} lines={lines} />
    </g>
  );
}

function NorthFrame() {
  return (
    <g fill="none" stroke="var(--rule)" strokeWidth={1} aria-hidden>
      <rect x={0.5} y={0.5} width={399} height={399} stroke="var(--text)" strokeWidth={1.25} />
      <line x1={0} y1={0} x2={400} y2={400} />
      <line x1={400} y1={0} x2={0} y2={400} />
      <polygon points="200,0 400,200 200,400 0,200" />
    </g>
  );
}
