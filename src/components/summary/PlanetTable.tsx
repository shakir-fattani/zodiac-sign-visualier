import type { VedicPlanet } from '../../astro/chart';
import type { WesternPlanet } from '../../astro/chart';
import { formatDegreeInSign } from '../../lib/degrees';
import { signGlyph } from '../../lib/signs';
import { t } from '../../i18n/strings';
import { DignityBadge } from './DignityBadge';

interface WesternPlanetTableProps {
  title: string;
  planets: WesternPlanet[];
}

export function WesternPlanetTable({ title, planets }: WesternPlanetTableProps) {
  return (
    <div className="overflow-x-auto">
      <h3 className="mb-2 font-[family-name:var(--font-display)] text-[length:var(--text-lg)]">{title}</h3>
      <table className="whitespace-nowrap w-full min-w-[20rem] border-collapse text-sm">
        <thead>
          <tr className="border-b border-[var(--rule)] text-left text-[length:var(--text-xs)] uppercase tracking-wide text-[var(--text-muted)]">
            <th className="py-2 pr-2">{t('planet')}</th>
            <th className="py-2 pr-2">{t('sign')}</th>
            <th className="py-2 pr-2">{t('degree')}</th>
            <th className="py-2 pr-2">{t('house')}</th>
            <th className="py-2">{t('retrograde')}</th>
          </tr>
        </thead>
        <tbody>
          {planets.map((p) => (
            <tr key={p.id} className="border-b border-[var(--rule)]">
              <td className="py-1.5 pr-2">{p.id}</td>
              <td className="py-1.5 pr-2">
                <span aria-hidden className="glyph text-[var(--secondary)]">
                  {signGlyph(p.sign)}
                </span>{' '}
                {p.sign}
              </td>
              <td className="py-1.5 pr-2 tabular-nums">{formatDegreeInSign(p.degree)}</td>
              <td className="py-1.5 pr-2 tabular-nums">{p.house}</td>
              <td className="py-1.5 tabular-nums">{p.retrograde ? t('retrograde') : '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

interface VedicPlanetTableProps {
  title: string;
  planets: VedicPlanet[];
}

export function VedicPlanetTable({ title, planets }: VedicPlanetTableProps) {
  return (
    <div className="overflow-x-auto">
      <h3 className="mb-2 font-[family-name:var(--font-display)] text-[length:var(--text-lg)]">{title}</h3>
      <table className="whitespace-nowrap w-full min-w-[28rem] border-collapse text-sm">
        <thead>
          <tr className="border-b border-[var(--rule)] text-left text-[length:var(--text-xs)] uppercase tracking-wide text-[var(--text-muted)]">
            <th className="py-2 pr-2">{t('planet')}</th>
            <th className="py-2 pr-2">{t('sign')}</th>
            <th className="py-2 pr-2">{t('degree')}</th>
            <th className="py-2 pr-2">{t('house')}</th>
            <th className="py-2 pr-2">{t('nakshatraCol')}</th>
            <th className="py-2 pr-2">{t('dignity')}</th>
            <th className="py-2">{t('retrograde')}</th>
          </tr>
        </thead>
        <tbody>
          {planets.map((p) => (
            <tr key={p.id} className="border-b border-[var(--rule)]">
              <td className="py-1.5 pr-2">{p.id}</td>
              <td className="py-1.5 pr-2">
                <span aria-hidden className="glyph text-[var(--secondary)]">
                  {signGlyph(p.sign)}
                </span>{' '}
                {p.sign}
              </td>
              <td className="py-1.5 pr-2 tabular-nums">{formatDegreeInSign(p.degree)}</td>
              <td className="py-1.5 pr-2 tabular-nums">{p.house}</td>
              <td className="py-1.5 pr-2">
                {p.nakshatra.name} p{p.nakshatra.pada}
              </td>
              <td className="py-1.5 pr-2">
                <DignityBadge dignity={p.dignity} />
              </td>
              <td className="py-1.5 tabular-nums">{p.retrograde ? t('retrograde') : '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}