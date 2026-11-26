import { useId } from 'react';
import type { VedicChart } from '../../astro/chart';
import { t } from '../../i18n/strings';
import { southIndianCell } from '../../lib/chartGeometry';
import { DignityLegend } from './ChartLegend';
import { vedicRows } from './labels';
import { PlacementTable } from './PlacementTable';
import { StackedLabels } from './StackedLabels';
import type { SouthIndianChartProps, VedicTransit } from './types';
import { linesFor } from './vedicText';

export type { SouthIndianChartProps } from './types';

const CELL = 100;

/** Fixed-sign grid. Pisces is top-left; the lagna cell carries a diagonal and “Asc”. */
export function SouthIndianChart({ chart, transits, title }: SouthIndianChartProps) {
  const uid = useId();
  const heading = title ?? t('vedicSouthTitle');
  const cells = Array.from({ length: 12 }, (_, signIndex) => {
    const cell = southIndianCell(signIndex);
    return { signIndex, x: cell.col * CELL, y: cell.row * CELL };
  });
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
        <desc id={`${uid}-desc`}>{t('vedicSouthDesc')}</desc>
        <rect width="400" height="400" fill="var(--surface)" />
        {cells.map((cell) => (
          <SouthCell key={cell.signIndex} cell={cell} chart={chart} transits={transits} />
        ))}
      </svg>
      <DignityLegend showTransits={(transits?.length ?? 0) > 0} />
      <PlacementTable caption={t('placementTableCaption')} rows={vedicRows(chart, transits)} />
    </figure>
  );
}

function SouthCell({
  cell,
  chart,
  transits,
}: {
  cell: { signIndex: number; x: number; y: number };
  chart: VedicChart;
  transits?: readonly VedicTransit[];
}) {
  const lines = linesFor(chart, (planet) => planet.signIndex === cell.signIndex, cell.signIndex, transits);
  const lagna = cell.signIndex === chart.lagna.signIndex;
  return (
    <g>
      <rect x={cell.x} y={cell.y} width={CELL} height={CELL} fill="var(--surface)" stroke="var(--rule)" strokeWidth={1} />
      {lagna ? <LagnaMark x={cell.x} y={cell.y} /> : null}
      <text x={cell.x + 8} y={cell.y + 14} fill="var(--text-muted)" fontSize={10}>
        {cell.signIndex + 1}
      </text>
      <StackedLabels x={cell.x + CELL / 2} y={cell.y + 58} lines={lines} />
    </g>
  );
}

function LagnaMark({ x, y }: { x: number; y: number }) {
  return (
    <g aria-hidden>
      <line x1={x} y1={y} x2={x + CELL} y2={y + CELL} stroke="var(--accent)" strokeWidth={1.25} />
      <text x={x + CELL - 8} y={y + 16} textAnchor="end" fill="var(--accent)" fontSize={11}>
        {t('angleAsc')}
      </text>
    </g>
  );
}
