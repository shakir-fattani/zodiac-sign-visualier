import { signNameOf } from '../../astro/angles';
import type { SignInfluence } from '../../astro/influence';
import { bodyName } from '../../i18n/skyCopy';
import { t } from '../../i18n/strings';
import type { FocusRole } from '../../lib/focusSign';
import { signGlyph } from '../../lib/signs';
import { ToneTag } from '../insight/ToneTag';

/** Props for {@link FocusBadge}. */
export interface FocusBadgeProps {
  influence: SignInfluence;
  role: FocusRole;
}

const ROLE_KEY = { mine: 'roleShortMine', rising: 'roleShortRising', picked: 'roleShortPicked' } as const;

/** The compass badge: focused sign, your role for it, who is in it now, and the overall tone. Links to the card. */
export function FocusBadge({ influence, role }: FocusBadgeProps) {
  const sign = signNameOf(influence.signIndex);
  const list = influence.occupants.map(bodyName).join(', ');
  return (
    <a className="focus-badge" href="#affect" aria-label={`${t('focusBadgeLink', { sign })}: ${list ? t('inSignNow', { sign, list }) : t('inSignNowNone', { sign })}`}>
      <span className="focus-badge-top">
        <span className="focus-badge-sign">
          <span className="glyph">{signGlyph(sign)}</span> {sign}
        </span>
        <span className="focus-badge-role">{t(ROLE_KEY[role])}</span>
      </span>
      <span className="focus-badge-now">{list ? t('inSignNow', { sign, list }) : t('inSignNowNone', { sign })}</span>
      <ToneTag tone={influence.tone} />
    </a>
  );
}
