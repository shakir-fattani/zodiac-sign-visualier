import { useEffect, useRef, type KeyboardEvent } from 'react';
import { t } from '../../i18n/strings';

/** Props for {@link CompassPermissionDialog}. */
export interface CompassPermissionDialogProps {
  open: boolean;
  onAllow: () => void;
  onCancel: () => void;
}

/** Explains the phone-compass permission before the browser asks; focus is trapped and Escape closes it. */
export function CompassPermissionDialog({ open, onAllow, onCancel }: CompassPermissionDialogProps) {
  const allowRef = useRef<HTMLButtonElement | null>(null);
  const cancelRef = useRef<HTMLButtonElement | null>(null);
  const returnTo = useRef<Element | null>(null);

  useEffect(() => {
    if (!open) return undefined;
    returnTo.current = document.activeElement;
    allowRef.current?.focus();
    return () => {
      if (returnTo.current instanceof HTMLElement) returnTo.current.focus();
    };
  }, [open]);

  if (!open) return null;

  const onKeyDown = (e: KeyboardEvent): void => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onCancel();
    } else if (e.key === 'Tab') {
      e.preventDefault();
      (document.activeElement === allowRef.current ? cancelRef.current : allowRef.current)?.focus();
    }
  };

  return (
    <div className="sheet-backdrop" onKeyDown={onKeyDown} onClick={(e) => e.target === e.currentTarget && onCancel()}>
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="sensor-title" aria-describedby="sensor-desc">
        <p className="sheet-icon" aria-hidden="true">
          ◎
        </p>
        <h2 id="sensor-title">{t('sensorTitle')}</h2>
        <p id="sensor-desc">{t('sensorDesc')}</p>
        <div className="sheet-actions">
          <button ref={cancelRef} type="button" className="chip-btn" onClick={onCancel}>
            {t('sensorCancel')}
          </button>
          <button ref={allowRef} type="button" className="chip-btn chip-btn--solid" onClick={onAllow}>
            {t('sensorAllow')}
          </button>
        </div>
      </div>
    </div>
  );
}
