import { DateTime } from 'luxon';
import { ageAt } from '../../astro/moment';
import { t } from '../../i18n/strings';

export function formatSkyMomentReadout(birth: Date, moment: Date, zone: string): string {
  const local = DateTime.fromJSDate(moment, { zone }).toFormat('yyyy-MM-dd HH:mm ZZZZ');
  if (moment.getTime() < birth.getTime()) return `${local} · ${t('skyAgeUnavailable')}`;
  const age = ageAt(birth, moment, zone);
  const ageText = t('skyAge', {
    years: age.years,
    months: age.months,
    days: age.days,
    totalDays: age.totalDays.toLocaleString(),
  });
  return `${local} · ${ageText}`;
}