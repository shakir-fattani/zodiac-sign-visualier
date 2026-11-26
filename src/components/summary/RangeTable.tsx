import type { LagnaChange, RangeRow } from '../../astro/sensitivity';
import { signGlyph } from '../../lib/signs';
import { t } from '../../i18n/strings';

interface RangeTableProps {
  rows: RangeRow[];
  changes: LagnaChange[];
  lagnaHighlight: (row: RangeRow, index: number) => boolean;
}

export function RangeTable({ rows, changes, lagnaHighlight }: RangeTableProps) {
  return (
    <section className="space-y-3">
      <h3 className="font-[family-name:var(--font-display)] text-[length:var(--text-lg)]">{t('rangeTableTitle')}</h3>
      {changes.length > 0 ? (
        <ul className="space-y-1 text-sm text-[var(--text-muted)]">
          <li className="text-xs uppercase tracking-wide text-[var(--text-muted)]">{t('lagnaChanges')}</li>
          {changes.map((c) => (
            <li key={`${c.at.getTime()}-${c.to}`}>
              {t('lagnaChangeAt', { from: c.from, to: c.to, at: c.atLocal })}
            </li>
          ))}
        </ul>
      ) : null}
      <div className="overflow-x-auto">
        <table className="whitespace-nowrap w-full min-w-[32rem] border-collapse text-sm">
          <thead>
            <tr className="border-b border-[var(--rule)] text-left text-[length:var(--text-xs)] uppercase tracking-wide text-[var(--text-muted)]">
              <th className="py-2 pr-2">{t('rangeColTime')}</th>
              <th className="py-2 pr-2">{t('rangeColWestern')}</th>
              <th className="py-2 pr-2">{t('rangeColLagna')}</th>
              <th className="py-2 pr-2">{t('rangeColMoon')}</th>
              <th className="py-2">{t('rangeColNakshatra')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => {
              const highlight = lagnaHighlight(row, index);
              return (
                <tr
                  key={`${row.localTime}-${index}`}
                  className={`border-b border-[var(--rule)] ${highlight ? 'bg-[color-mix(in_oklch,var(--secondary)_15%,transparent)]' : ''}`}
                >
                  <td className="py-1.5 pr-2 tabular-nums">{row.localTime}</td>
                  <td className="py-1.5 pr-2">
                    <span aria-hidden className="glyph text-[var(--secondary)]">{signGlyph(row.westernAscendant.sign)}</span> {row.westernAscendant.sign}
                  </td>
                  <td className="py-1.5 pr-2">
                    <span aria-hidden className="glyph text-[var(--secondary)]">{signGlyph(row.vedicLagna.sign)}</span> {row.vedicLagna.sign}
                  </td>
                  <td className="py-1.5 pr-2">{row.moonSiderealSign}</td>
                  <td className="py-1.5">{row.moonNakshatra}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}