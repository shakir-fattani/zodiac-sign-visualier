import { zonedDateTime } from '../../i18n/skyCopy';
import { t } from '../../i18n/strings';

/** A life milestone (birth, a Saturn or Jupiter return). */
export interface Milestone {
  id: string;
  ms: number;
  glyph: string;
  label: string;
  sub: string;
}

/** Props for {@link MilestoneChips}. */
export interface MilestoneChipsProps {
  milestones: readonly Milestone[];
  searching: boolean;
  zone: string;
  onJump: (ms: number, label: string) => void;
}

/** "Milestones in your sky": birth, Saturn returns and the first Jupiter returns. */
export function MilestoneChips({ milestones, searching, zone, onJump }: MilestoneChipsProps) {
  return (
    <div className="more-moments">
      <p className="jump-k" id="more-k">
        {t('milestonesTitle')}
      </p>
      <div className="moments-row moments-row--more" role="group" aria-labelledby="more-k">
        {milestones.map((m) => (
          <button key={m.id} type="button" className="moment moment--milestone" aria-label={`${m.label}: ${zonedDateTime(m.ms, zone).longDate}`} onClick={() => onJump(m.ms, m.label)}>
            <span className="moment-glyph glyph" aria-hidden="true">
              {m.glyph}
            </span>
            <span className="moment-text">
              <span className="moment-label">{m.label}</span>
              <span className="moment-sub">{m.sub}</span>
            </span>
          </button>
        ))}
        {searching ? <p className="milestones-searching">{t('milestonesSearching')}</p> : null}
      </div>
    </div>
  );
}
