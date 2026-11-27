import type { Age } from '../../astro/moment';
import { relativeLong, zonedDateTime } from '../../i18n/skyCopy';
import { t } from '../../i18n/strings';
import { ordinal, type MomentCaption } from '../../lib/momentCaption';

/** Props for {@link MomentReadout}. */
export interface MomentReadoutProps {
  ms: number;
  nowMs: number;
  zone: string;
  age: Age;
  caption: MomentCaption;
  /** Label of a milestone caption (e.g. "1st Saturn return"). */
  milestoneLabel: (id: string) => string;
}

function captionText(c: MomentCaption, milestoneLabel: (id: string) => string): string {
  switch (c.kind) {
    case 'birth':
      return t('captionBirth');
    case 'today':
      return t('captionToday');
    case 'milestone':
      return milestoneLabel(c.id);
    case 'birthday':
      return t('captionBirthday', { n: ordinal(c.age) });
    case 'firstDay':
      return t('captionFirstDay');
    case 'future':
      return t('captionFuture', { n: ordinal(c.yearOfLife) });
    default:
      return t('captionPast', { n: ordinal(c.yearOfLife) });
  }
}

/** "Today · you are here", the big date and time, how far from now, and the age then with the day count. */
export function MomentReadout({ ms, nowMs, zone, age, caption, milestoneLabel }: MomentReadoutProps) {
  const when = zonedDateTime(ms, zone);
  const future = ms > nowMs;
  return (
    <div className="readout">
      <p className="readout-caption">{captionText(caption, milestoneLabel)}</p>
      <p className="readout-date">
        {when.weekdayDate} <span className="readout-time">{when.time}</span>
      </p>
      <p className={`readout-rel${future ? ' is-future' : ''}`}>{relativeLong(ms, nowMs, zone)}</p>
      <p className="readout-age">
        <span className="readout-age-k">{t('ageLabel')}</span>
        <span className="age-num">{age.years}</span>
        <span className="age-u">{t('ageYears')}</span>
        <span className="age-num">{age.months}</span>
        <span className="age-u">{t('ageMonths')}</span>
        <span className="age-num">{age.days}</span>
        <span className="age-u">{t('ageDays')}</span>
        <span className="readout-total">{t('dayOfLife', { n: age.totalDays.toLocaleString('en-GB') })}</span>
      </p>
    </div>
  );
}
