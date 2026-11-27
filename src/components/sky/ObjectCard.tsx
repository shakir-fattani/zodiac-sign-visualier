import { useEffect, useRef, type RefObject } from 'react';
import { relativeShort, zonedDateTime } from '../../i18n/skyCopy';
import { t } from '../../i18n/strings';
import { NOW_TOLERANCE_MS } from '../../lib/relativeTime';
import { inkFor } from '../../lib/skyPalette';
import type { ObjectCardModel } from './objectCardModel';

/** Props for {@link ObjectCard}. */
export interface ObjectCardProps {
  model: ObjectCardModel;
  ms: number;
  nowMs: number;
  zone: string;
  onClose: () => void;
}

/** Friendly card for a tapped planet, star, ASC or MC: when, where, how it moves, its sign, and a plain blurb. */
export function ObjectCard({ model, ms, nowMs, zone, onClose }: ObjectCardProps) {
  const when = zonedDateTime(ms, zone);
  const rel = relativeShort(ms, nowMs, zone);
  const future = ms > nowMs + NOW_TOLERANCE_MS;
  const closeRef = useRef<HTMLButtonElement>(null);
  useCardFocus(closeRef, onClose);
  return (
    <aside className="object-card" aria-labelledby="object-card-title">
      <button ref={closeRef} type="button" className="object-card-close" aria-label={t('cardClose')} onClick={onClose}>
        ×
      </button>
      <div className="object-card-head">
        <span className="object-card-glyph glyph" aria-hidden="true" style={{ background: model.color, color: inkFor(model.color.length === 7 ? model.color : '#888888') }}>
          {model.glyph}
        </span>
        <div>
          <p className="object-card-kind">{model.kind}</p>
          <h3 className="object-card-title" id="object-card-title">
            {model.title}
          </h3>
        </div>
      </div>
      <p className="object-card-when">{t(future ? 'cardWhenFuture' : 'cardWhen', { date: when.weekdayDate, time: when.time, rel })}</p>
      <p className={`object-card-where${model.below ? ' is-below' : ''}`}>{model.where}</p>
      <dl className="object-card-facts">
        {model.facts.map(([k, v]) => (
          <div key={k} className="fact">
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <p className="object-card-blurb">{model.blurb}</p>
    </aside>
  );
}

/**
 * Moves focus into the card when it opens (so Escape and screen readers reach it), closes it on Escape from anywhere,
 * and returns focus to whatever opened it. No live region: the card's time text updates every frame during playback.
 */
function useCardFocus(closeRef: RefObject<HTMLButtonElement | null>, onClose: () => void): void {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') onCloseRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, [closeRef]);
}
