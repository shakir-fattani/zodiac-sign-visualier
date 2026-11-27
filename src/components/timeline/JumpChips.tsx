import { useState } from 'react';
import { signNameOf } from '../../astro/angles';
import { zonedDateTime } from '../../i18n/skyCopy';
import { t } from '../../i18n/strings';
import type { JumpTarget } from '../../lib/jumpTargets';
import { NOW_TOLERANCE_MS } from '../../lib/relativeTime';
import { GoToDate } from './GoToDate';
import { IngressChip } from './IngressChip';

/** Props for {@link JumpChips}. */
export interface JumpChipsProps {
  targets: readonly JumpTarget[];
  nowMs: number;
  zone: string;
  bounds: { minMs: number; maxMs: number };
  cursorMs: number;
  focusIdx: number;
  /** Next Jupiter ingress into the focus sign (undefined while searching, null if none). */
  nextJupiter: number | null | undefined;
  onJump: (ms: number, label: string) => void;
}

function chipText(j: JumpTarget): { label: string; sub: string; glyph: string; kind: string } {
  switch (j.id) {
    case 'today':
      return { label: t('jumpToday'), sub: t('jumpTodaySub'), glyph: '●', kind: 'today' };
    case 'nextYear':
      return { label: t('jumpNextYear'), sub: String(j.year), glyph: '↻', kind: 'future' };
    case 'birthday':
      return { label: t('jumpBirthday'), sub: t('jumpBirthdaySub', { age: j.age }), glyph: '✧', kind: 'birthday' };
    default:
      return { label: t('jumpAge', { age: j.age }), sub: String(j.year), glyph: '✧', kind: 'age' };
  }
}

/** One-tap jumps: Today, this time next year, next birthday, ages 30/40/50, a date picker, and "Jupiter → {sign}". */
export function JumpChips({ targets, nowMs, zone, bounds, cursorMs, focusIdx, nextJupiter, onJump }: JumpChipsProps) {
  const [picking, setPicking] = useState(false);
  return (
    <div className="jump">
      <p className="jump-k" id="jump-k">
        {t('jumpLabel')}
      </p>
      <div className="moments-row" role="group" aria-labelledby="jump-k">
        {targets.map((j) => {
          const c = chipText(j);
          return (
            <button
              key={`${j.id}-${j.ms}`}
              type="button"
              className={`moment moment--${c.kind}${j.ms > nowMs + NOW_TOLERANCE_MS ? ' is-future' : ''}`}
              aria-label={`${c.label}: ${zonedDateTime(j.ms, zone).longDate}`}
              onClick={() => onJump(j.ms, c.label)}
            >
              <span className="moment-glyph glyph" aria-hidden="true">
                {c.glyph}
              </span>
              <span className="moment-text">
                <span className="moment-label">{c.label}</span>
                <span className="moment-sub">{c.sub}</span>
              </span>
            </button>
          );
        })}
        <button type="button" className="moment moment--pick" aria-expanded={picking} aria-controls="goto-form" onClick={() => setPicking((v) => !v)}>
          <span className="moment-glyph" aria-hidden="true">
            ▦
          </span>
          <span className="moment-text">
            <span className="moment-label">{t('pickDate')}</span>
            <span className="moment-sub">{t('pickDateSub')}</span>
          </span>
        </button>
        <IngressChip body="Jupiter" sign={signNameOf(focusIdx)} ms={nextJupiter} zone={zone} onJump={onJump} />
      </div>
      {picking ? <GoToDate zone={zone} bounds={bounds} cursorMs={cursorMs} onGo={(ms, label) => onJump(ms, label)} /> : null}
    </div>
  );
}
