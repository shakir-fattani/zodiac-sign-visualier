import type { TwilightPhase } from '../../astro/sky';
import { twilightWord, zonedDateTime } from '../../i18n/skyCopy';
import { t } from '../../i18n/strings';

/** Props for {@link DialCaption}. */
export interface DialCaptionProps {
  ms: number;
  zone: string;
  twilight: TwilightPhase;
  moonLit: number;
  /** Background of the sky chip (the current zenith colour). */
  skyColor: string;
}

/** Short date · time and a chip with the twilight word and the Moon's lit fraction. */
export function DialCaption({ ms, zone, twilight, moonLit, skyColor }: DialCaptionProps) {
  const when = zonedDateTime(ms, zone);
  return (
    <div className="dial-caption">
      <span>{`${when.shortDate} · ${when.time}`}</span>
      <span className="sky-chip" style={{ background: skyColor }}>
        {t('skyChip', { twilight: twilightWord(twilight), lit: Math.round(moonLit * 100) })}
      </span>
    </div>
  );
}
