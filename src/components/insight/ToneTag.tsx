import type { InfluenceTone } from '../../astro/influence';
import { toneWord } from '../../i18n/skyCopy';

/** Icon per tone: never colour alone (icon + label + pattern). */
export const TONE_ICON: Readonly<Record<InfluenceTone, string>> = { supportive: '▲', mixed: '◆', challenging: '▼' };
/** Sign used on influence arrows. */
export const TONE_SIGN: Readonly<Record<InfluenceTone, string>> = { supportive: '+', mixed: '±', challenging: '−' };

/** Props for {@link ToneTag}. */
export interface ToneTagProps {
  tone: InfluenceTone;
  size?: 'sm' | 'lg';
}

/** Supportive / mixed / challenging pill with an icon, a label and a background pattern. */
export function ToneTag({ tone, size = 'sm' }: ToneTagProps) {
  return (
    <span className={`tone tone--${tone}${size === 'lg' ? ' tone--lg' : ''}`}>
      <span className="tone__icon" aria-hidden="true">
        {TONE_ICON[tone]}
      </span>
      <span className="tone__label">{toneWord(tone)}</span>
    </span>
  );
}
