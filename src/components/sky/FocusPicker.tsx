import { useEffect, useRef, type KeyboardEvent } from 'react';
import { SIGNS } from '../../astro/angles';
import type { ZodiacSystem } from '../../astro/sky';
import { t } from '../../i18n/strings';
import type { PersonalSigns } from '../../lib/focusSign';
import { signGlyph } from '../../lib/signs';

/** Props for {@link FocusPicker}. */
export interface FocusPickerProps {
  focusIdx: number;
  signs: PersonalSigns;
  zodiac: ZodiacSystem;
  onPick: (signIndex: number) => void;
}

const STEP: Readonly<Record<string, 1 | -1>> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

interface PickButtonProps {
  sign: (typeof SIGNS)[number];
  index: number;
  checked: boolean;
  mine: boolean;
  rising: boolean;
  extra: string;
  onPick: (signIndex: number) => void;
}

/** One sign in the picker: glyph, short name, and ★ / ↑ marks (never colour alone). */
function PickButton({ sign, index, checked, mine, rising, extra, onPick }: PickButtonProps) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={checked}
      aria-label={extra ? `${sign}, ${extra}` : sign}
      tabIndex={checked ? 0 : -1}
      className={`pick-sign${mine ? ' is-mine' : ''}${rising ? ' is-rising' : ''}`}
      onClick={() => onPick(index)}
    >
      <span className="pick-sign-glyph glyph" aria-hidden="true">
        {signGlyph(sign)}
      </span>
      <span className="pick-sign-name" aria-hidden="true">
        {sign.slice(0, 3)}
      </span>
      <span className="pick-sign-mark" aria-hidden="true">
        {`${mine ? '★' : ''}${rising ? '↑' : ''}`}
      </span>
    </button>
  );
}

/** One-tap 12-sign picker: ★ your sign, ↑ your rising; arrow keys move; the chosen sign stays scrolled into view. */
export function FocusPicker({ focusIdx, signs, zodiac, onPick }: FocusPickerProps) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const root = ref.current;
    const on = root?.querySelector<HTMLElement>('[aria-checked="true"]');
    if (!root || !on || root.scrollWidth <= root.clientWidth) return;
    root.scrollLeft = Math.max(0, on.offsetLeft - root.clientWidth / 2 + on.offsetWidth / 2);
  }, [focusIdx]);

  const onKeyDown = (e: KeyboardEvent): void => {
    const step = STEP[e.key];
    if (step === undefined) return;
    e.preventDefault();
    e.stopPropagation();
    const next = (focusIdx + step + 12) % 12;
    onPick(next);
    ref.current?.querySelectorAll<HTMLButtonElement>('[role="radio"]')[next]?.focus();
  };

  const extra = (i: number): string =>
    [
      i === signs.mine ? t(zodiac === 'sidereal' ? 'focusMineSidereal' : 'focusMineTropical') : '',
      i === signs.rising ? t(zodiac === 'sidereal' ? 'focusRisingSidereal' : 'focusRisingTropical') : '',
    ]
      .filter(Boolean)
      .join(', ');

  return (
    <div className="focus-bar">
      <p className="focus-bar-k" id="focus-k">
        {t('focusLegend')} <span className="focus-bar-legend">{t('focusMarks')}</span>
      </p>
      <div ref={ref} className="focus-pick" role="radiogroup" aria-labelledby="focus-k" onKeyDown={onKeyDown}>
        {SIGNS.map((sign, i) => (
          <PickButton key={sign} sign={sign} index={i} checked={i === focusIdx} mine={i === signs.mine} rising={i === signs.rising} extra={extra(i)} onPick={onPick} />
        ))}
      </div>
    </div>
  );
}
