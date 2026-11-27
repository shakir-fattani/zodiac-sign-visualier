import type { VedicTransit } from '../../astro/moment';
import { t } from '../../i18n/strings';
import { formatDegreeInSign } from '../../lib/degrees';
import { signGlyph } from '../../lib/signs';

/** Props for {@link TransitTable}. */
export interface TransitTableProps {
  transits: readonly VedicTransit[];
  dateLabel: string;
}

/** Each body's sidereal sign and degree at the selected moment, with houses from the Lagna and from the Moon. */
export function TransitTable({ transits, dateLabel }: TransitTableProps) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[22rem] border-collapse text-sm tabular-nums">
        <caption className="mb-2 text-left">
          <span className="block font-[family-name:var(--font-display)] text-[length:var(--text-lg)]">{t('transitTableTitle')}</span>
          <span className="block text-[length:var(--text-xs)] text-[var(--text-muted)]">{t('transitTableCaption', { date: dateLabel })}</span>
        </caption>
        <thead>
          <tr className="border-b border-[var(--rule)] text-left text-[length:var(--text-xs)] uppercase tracking-wide text-[var(--text-muted)]">
            <th scope="col" className="py-1 pr-3 font-medium">{t('transitColBody')}</th>
            <th scope="col" className="py-1 pr-3 font-medium">{t('transitColSign')}</th>
            <th scope="col" className="py-1 pr-3 font-medium">{t('transitColDegree')}</th>
            <th scope="col" className="py-1 pr-3 font-medium">{t('transitColLagna')}</th>
            <th scope="col" className="py-1 font-medium">{t('transitColMoon')}</th>
          </tr>
        </thead>
        <tbody>
          {transits.map((tr) => (
            <tr key={tr.id} className="border-b border-[var(--rule)]">
              <th scope="row" className="py-1 pr-3 text-left font-medium">{t(`planet${tr.id}`)}</th>
              <td className="py-1 pr-3">
                <span className="glyph text-[var(--secondary)]" aria-hidden="true">
                  {signGlyph(tr.sign)}
                </span>{' '}
                {tr.sign}
              </td>
              <td className="py-1 pr-3">
                {formatDegreeInSign(tr.degree)}
                {tr.retrograde ? ` ${t('retrograde')}` : ''}
              </td>
              <td className="py-1 pr-3">{tr.houseFromLagna}</td>
              <td className="py-1">{tr.houseFromMoon}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
