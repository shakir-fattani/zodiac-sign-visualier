import type { ZodiacSystem } from '../../astro/sky';
import { t } from '../../i18n/strings';
import { RadioPills } from '../ui/RadioPills';
import type { SkyView } from './types';

/** Props for {@link StageBar}. */
export interface StageBarProps {
  view: SkyView;
  zodiac: ZodiacSystem;
  onView: (v: SkyView) => void;
  onZodiac: (z: ZodiacSystem) => void;
}

/** Sky / Astrolabe and Sidereal (Vedic) / Tropical (Western) switches. */
export function StageBar({ view, zodiac, onView, onZodiac }: StageBarProps) {
  return (
    <div className="stage-bar">
      <RadioPills
        label={t('viewLegend')}
        value={view}
        onChange={onView}
        options={[
          { value: 'sky', label: t('viewSky') },
          { value: 'astrolabe', label: t('viewAstrolabe') },
        ]}
      />
      <RadioPills
        label={t('zodiacLegend')}
        value={zodiac}
        onChange={onZodiac}
        options={[
          { value: 'sidereal', label: t('zodiacSidereal'), hint: t('zodiacSiderealHint'), title: t('zodiacSiderealTitle') },
          { value: 'tropical', label: t('zodiacTropical'), hint: t('zodiacTropicalHint'), title: t('zodiacTropicalTitle') },
        ]}
      />
    </div>
  );
}
