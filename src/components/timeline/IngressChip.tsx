import type { SignName } from '../../astro/angles';
import type { InfluenceBody } from '../../astro/influence';
import { bodyName, zonedDateTime } from '../../i18n/skyCopy';
import { t } from '../../i18n/strings';
import { nodeGlyph, planetGlyph } from '../../lib/planetGlyphs';

/** Props for {@link IngressChip}. */
export interface IngressChipProps {
  body: InfluenceBody;
  sign: SignName;
  /** Next ingress (undefined while the search runs, null when there is none before 100). */
  ms: number | null | undefined;
  zone: string;
  onJump: (ms: number, label: string) => void;
}

/** "♃ Jupiter → Libra · 2028": jumps to the next time a slow planet enters the focused sign. */
export function IngressChip({ body, sign, ms, zone, onJump }: IngressChipProps) {
  const name = bodyName(body);
  const label = t('ingressChip', { body: name, sign });
  const when = typeof ms === 'number' ? zonedDateTime(ms, zone) : null;
  const sub = ms === undefined ? t('ingressSearching') : when ? when.shortDate.slice(-4) : t('ingressNone');
  const aria = when ? t('ingressAria', { body: name, sign, date: when.longDate }) : t('ingressNoneAria', { body: name, sign });
  return (
    <button type="button" className="moment moment--enter is-future" disabled={typeof ms !== 'number'} aria-label={aria} title={aria} onClick={() => typeof ms === 'number' && onJump(ms, label)}>
      <span className="moment-glyph glyph" aria-hidden="true">
        {body === 'Rahu' || body === 'Ketu' ? nodeGlyph(body) : planetGlyph(body)}
      </span>
      <span className="moment-text">
        <span className="moment-label">{label}</span>
        <span className="moment-sub">{sub}</span>
      </span>
    </button>
  );
}
