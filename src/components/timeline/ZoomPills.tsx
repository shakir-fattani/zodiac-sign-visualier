import type { Dispatch } from 'react';
import { t } from '../../i18n/strings';
import { nearestLevelIndex, ZOOM_LEVELS } from '../../lib/timeScale';
import type { MomentAction, MomentState } from '../../state/momentReducer';
import { RadioPills } from '../ui/RadioPills';

/** Props for {@link ZoomPills}. */
export interface ZoomPillsProps {
  state: MomentState;
  dispatch: Dispatch<MomentAction>;
  onInteract: () => void;
}

const LABELS = {
  '100y': 'zoom100y',
  '20y': 'zoom20y',
  '5y': 'zoom5y',
  '1y': 'zoom1y',
  '3mo': 'zoom3mo',
  '1mo': 'zoom1mo',
  '1wk': 'zoom1wk',
  '1d': 'zoom1d',
  '6h': 'zoom6h',
  '1h': 'zoom1h',
} as const;

type LevelId = keyof typeof LABELS;
const isLevel = (id: string): id is LevelId => Object.prototype.hasOwnProperty.call(LABELS, id);

/** − / + and the zoom ladder (100 y … 1 h); zooming keeps the cursor in place. */
export function ZoomPills({ state, dispatch, onInteract }: ZoomPillsProps) {
  const current = ZOOM_LEVELS[nearestLevelIndex(state.view.spanMs)]?.id ?? '1y';
  const zoom = (direction: 1 | -1): void => {
    onInteract();
    dispatch({ type: 'zoom', direction });
  };
  return (
    <div className="zoom" role="group" aria-label={t('zoomLabel')}>
      <button type="button" className="icon-btn" aria-label={t('zoomOut')} onClick={() => zoom(-1)}>
        −
      </button>
      <RadioPills
        className="zoom-ladder"
        label={t('zoomLevels')}
        value={isLevel(current) ? current : null}
        onChange={(id) => {
          onInteract();
          const level = ZOOM_LEVELS.find((z) => z.id === id);
          if (level) dispatch({ type: 'zoomTo', spanMs: level.spanMs });
        }}
        options={ZOOM_LEVELS.filter((z) => isLevel(z.id)).map((z) => {
          const id = z.id as LevelId;
          return { value: id, label: t(LABELS[id]), ariaLabel: t('zoomTo', { level: t(LABELS[id]) }) };
        })}
      />
      <button type="button" className="icon-btn" aria-label={t('zoomIn')} onClick={() => zoom(1)}>
        +
      </button>
    </div>
  );
}
