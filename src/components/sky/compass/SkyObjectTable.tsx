import { t } from '../../../i18n/strings';
import { formatAzimuth } from '../../../lib/skyProjection';
import type { SkyFrame } from '../useSkyFrame';

/** Screen-reader table of every object on the sky compass (name, azimuth, altitude). */
export function SkyObjectTable({ frame }: { frame: SkyFrame }) {
  const rows = [
    ...frame.planets.map(({ id, position }) => ({ name: t(`planet${id}`), position })),
    ...frame.nodes.map(({ id, position }) => ({ name: t(`planet${id}`), position })),
    ...frame.stars.map(({ star, position }) => ({ name: star.name, position })),
  ];
  return (
    <table className="sr-only">
      <caption>{t('skyObjectTable')}</caption>
      <thead>
        <tr>
          <th scope="col">{t('skyTableName')}</th>
          <th scope="col">{t('skyTableAz')}</th>
          <th scope="col">{t('skyTableAlt')}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.name}>
            <td>{row.name}</td>
            <td>{formatAzimuth(row.position.azimuth)}</td>
            <td>{`${row.position.altitude.toFixed(1)}°`}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
