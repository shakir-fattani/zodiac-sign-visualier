import { t } from '../../i18n/strings';

/** Props for {@link CoachHint}. */
export interface CoachHintProps {
  /** Hidden once the person has interacted (or dismissed it). */
  done: boolean;
  onDismiss: () => void;
}

/** The three-step hint: drag the knob, press Play, tap a planet. */
export function CoachHint({ done, onDismiss }: CoachHintProps) {
  if (done) return null;
  return (
    <ol className="coach" aria-label={t('coachLabel')}>
      <li>
        <span className="coach-n">1</span>
        {t('coach1')}
      </li>
      <li>
        <span className="coach-n">2</span>
        {t('coach2')}
      </li>
      <li>
        <span className="coach-n">3</span>
        {t('coach3')}
      </li>
      <li>
        <button type="button" className="coach-close" aria-label={t('coachDismiss')} onClick={onDismiss}>
          ×
        </button>
      </li>
    </ol>
  );
}
