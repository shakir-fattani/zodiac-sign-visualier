import { t } from '../../i18n/strings';
import type { PlacementRow } from './labels';

interface PlacementTableProps {
  caption: string;
  rows: readonly PlacementRow[];
}

/** Visually hidden table so the SVG charts have a text alternative. */
export function PlacementTable({ caption, rows }: PlacementTableProps) {
  return (
    <table className="sr-only">
      <caption>{caption}</caption>
      <thead>
        <tr>
          <th>{t('planet')}</th>
          <th>{t('sign')}</th>
          <th>{t('degree')}</th>
          <th>{t('house')}</th>
          <th>{t('retrograde')}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.key}>
            <td>{row.planet}</td>
            <td>{row.sign}</td>
            <td>{row.degree}</td>
            <td>{row.house}</td>
            <td>{row.retrograde}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
