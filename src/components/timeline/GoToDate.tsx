import { useId, useState, type FormEvent } from 'react';
import { zonedDateTime } from '../../i18n/skyCopy';
import { t } from '../../i18n/strings';
import { msToZonedInput, zonedInputToMs } from '../../lib/jumpTargets';

/** Props for {@link GoToDate}. */
export interface GoToDateProps {
  zone: string;
  bounds: { minMs: number; maxMs: number };
  cursorMs: number;
  onGo: (ms: number, label: string) => void;
}

/** Date + time (in the birth zone) with validation inside the lifetime. */
export function GoToDate({ zone, bounds, cursorMs, onGo }: GoToDateProps) {
  const id = useId();
  const initial = msToZonedInput(cursorMs, zone);
  const [date, setDate] = useState(initial.date);
  const [time, setTime] = useState(initial.time);
  const [error, setError] = useState('');

  const submit = (e: FormEvent): void => {
    e.preventDefault();
    if (!date) {
      setError(t('gotoNeedDate'));
      return;
    }
    const ms = zonedInputToMs(date, time, zone);
    if (ms === null || ms < bounds.minMs || ms > bounds.maxMs) {
      setError(t('gotoOutOfRange', { from: zonedDateTime(bounds.minMs, zone).shortDate, to: zonedDateTime(bounds.maxMs, zone).shortDate }));
      return;
    }
    setError('');
    const when = zonedDateTime(ms, zone);
    onGo(ms, `${when.longDate}, ${when.time}`);
  };

  return (
    <form id="goto-form" className="goto" aria-label={t('gotoLabel')} onSubmit={submit} noValidate>
      <label className="goto-field" htmlFor={`${id}-d`}>
        <span>{t('gotoDate')}</span>
        <input id={`${id}-d`} type="date" value={date} min={msToZonedInput(bounds.minMs, zone).date} max={msToZonedInput(bounds.maxMs, zone).date} onChange={(e) => setDate(e.target.value)} />
      </label>
      <label className="goto-field" htmlFor={`${id}-t`}>
        <span>
          {t('gotoTime')} <small>({zone})</small>
        </span>
        <input id={`${id}-t`} type="time" step={60} value={time} onChange={(e) => setTime(e.target.value)} />
      </label>
      <button type="submit" className="chip-btn chip-btn--solid">
        {t('gotoSubmit')}
      </button>
      {error ? (
        <p className="goto-error" role="alert">
          {error}
        </p>
      ) : null}
    </form>
  );
}
