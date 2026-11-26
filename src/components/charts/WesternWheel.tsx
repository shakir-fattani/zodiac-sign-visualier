import { useId, useState } from 'react';
import { t } from '../../i18n/strings';
import { ChartTooltip } from './ChartTooltip';
import { TransitLegend } from './ChartLegend';
import { westernRows } from './labels';
import { PlacementTable } from './PlacementTable';
import type { WesternWheelProps } from './types';
import { BodyMarks } from './wheel/BodyMarks';
import { CuspLayer } from './wheel/CuspLayer';
import { WHEEL } from './wheel/constants';
import { markPercent, wheelMarks } from './wheel/marks';
import { ZodiacBand } from './wheel/ZodiacBand';

export type { WesternWheelProps } from './types';

/** Tropical wheel with the ascendant fixed at 9 o’clock. */
export function WesternWheel({ chart, transits, title }: WesternWheelProps) {
  const uid = useId();
  const [activeId, setActiveId] = useState<string | null>(null);
  const marks = wheelMarks(chart, transits);
  const active = marks.find((mark) => mark.id === activeId);
  const heading = title ?? t('westernWheelTitle');
  const tip = active ? markPercent(active) : null;
  const showTransits = (transits?.length ?? 0) > 0;

  return (
    <figure className="min-w-0">
      {title ? (
        <figcaption className="mb-2 font-[family-name:var(--font-display)] text-[length:var(--text-lg)]">{title}</figcaption>
      ) : null}
      <div className="relative mx-auto w-full max-w-[560px]" onKeyDown={closeOnEscape(setActiveId)}>
        <svg
          viewBox={`0 0 ${WHEEL.size} ${WHEEL.size}`}
          role="img"
          aria-labelledby={`${uid}-title`}
          aria-describedby={`${uid}-desc`}
          className="block h-auto w-full"
          style={{ fontFamily: 'var(--font-sans)' }}
        >
          <title id={`${uid}-title`}>{heading}</title>
          <desc id={`${uid}-desc`}>{t('westernWheelDesc')}</desc>
          <ZodiacBand ascendant={chart.ascendant.longitude} />
          <CuspLayer cusps={chart.cusps} ascendant={chart.ascendant.longitude} midheaven={chart.midheaven.longitude} />
          {showTransits ? <TransitOrbit /> : null}
          <BodyMarks marks={marks} onActive={setActiveId} />
        </svg>
        {active && tip ? <ChartTooltip id={`${uid}-tip`} text={active.tooltip} x={tip.x} y={tip.y} /> : null}
      </div>
      {chart.fellBackToWholeSign ? <p className="mt-2 text-sm text-[var(--text-muted)]">{t('wholeSignFallback')}</p> : null}
      {showTransits ? <TransitLegend /> : null}
      <PlacementTable caption={t('placementTableCaption')} rows={westernRows(chart, transits)} />
    </figure>
  );
}

function TransitOrbit() {
  return (
    <circle
      cx={WHEEL.cx}
      cy={WHEEL.cy}
      r={WHEEL.transit}
      fill="none"
      stroke="var(--transit)"
      strokeWidth={0.8}
      strokeDasharray="3 2"
      aria-hidden
    />
  );
}

function closeOnEscape(setActiveId: (id: string | null) => void) {
  return (event: { key: string }) => {
    if (event.key === 'Escape') setActiveId(null);
  };
}
