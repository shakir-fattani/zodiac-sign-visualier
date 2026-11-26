import { t } from '../../i18n/strings';

interface DignityLegendProps {
  showTransits: boolean;
}

/** Arrow and transit keys. Meaning does not depend on colour alone. */
export function DignityLegend({ showTransits }: DignityLegendProps) {
  return (
    <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[length:var(--text-xs)] text-[var(--text-muted)]">
      <li>
        <span aria-hidden>↑</span> {t('exalted')}
      </li>
      <li>
        <span aria-hidden>↓</span> {t('debilitated')}
      </li>
      {showTransits ? (
        <li>
          <span aria-hidden className="italic underline" style={{ color: 'var(--transit)' }}>
            {t('transitSample')}
          </span>{' '}
          {t('transitsLegend')}
        </li>
      ) : null}
    </ul>
  );
}

export function TransitLegend() {
  return (
    <p className="mt-2 flex items-center gap-2 text-[length:var(--text-xs)] uppercase tracking-wide text-[var(--text-muted)]">
      <svg width="36" height="8" aria-hidden className="shrink-0">
        <line x1="0" y1="4" x2="36" y2="4" stroke="var(--transit)" strokeDasharray="4 2" strokeWidth="1.5" />
      </svg>
      {t('transitsLegend')}
    </p>
  );
}
