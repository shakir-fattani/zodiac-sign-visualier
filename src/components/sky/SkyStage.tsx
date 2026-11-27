import type { NatalChart } from '../../astro/chart';
import type { ZodiacSystem } from '../../astro/sky';
import type { CompassHeading } from '../../hooks/useCompassHeading';
import type { DragRotateResult } from '../../hooks/useDragRotate';
import { t } from '../../i18n/strings';
import { skyGradient } from '../../lib/skyPalette';
import { AstrolabeDial } from './AstrolabeDial';
import { DialCaption } from './DialCaption';
import { FocusBadge } from './FocusBadge';
import { FocusPicker } from './FocusPicker';
import { ObjectCard } from './ObjectCard';
import { objectCardModel } from './objectCardModel';
import { SkyCompass } from './SkyCompass';
import { SkyTools } from './SkyTools';
import { StageBar } from './StageBar';
import { selectionFromId, selectionId, type SkySelection, type SkyView } from './types';
import type { NatalSkyData, SkyModel } from './useSkyModel';
import type { SkyFrame } from './useSkyFrame';
import { frameZodiacLongitude } from './useSkyFrame';

/** UI state of the compass column, owned by the container. */
export interface StageState {
  view: SkyView;
  zodiac: ZodiacSystem;
  showBelow: boolean;
  selected: SkySelection | null;
  highlight: readonly string[];
}

/** Props for {@link SkyStage}. */
export interface SkyStageProps {
  natal: NatalChart;
  natalData: NatalSkyData;
  frame: SkyFrame;
  model: SkyModel;
  ui: StageState;
  cursorMs: number;
  nowMs: number;
  rotate: DragRotateResult;
  heading: CompassHeading;
  onView: (v: SkyView) => void;
  onZodiac: (z: ZodiacSystem) => void;
  onShowBelow: (v: boolean) => void;
  onPick: (signIndex: number) => void;
  onSelect: (sel: SkySelection | null) => void;
  onCompassButton: () => void;
}

/** The sky compass or the astrolabe, whichever view is active. */
function StageDial(p: SkyStageProps & { viewRotation: number; selectedId: string | null; onSelectId: (id: string | null) => void }) {
  const { frame, model, ui } = p;
  const common = { frame, zodiac: ui.zodiac, rotationDeg: p.viewRotation, focusIdx: model.focusIdx, risingIdx: model.risingIdx, influence: model.influence, selectedId: p.selectedId, highlight: ui.highlight, onSelect: p.onSelectId, bindRotate: p.rotate.bind };
  if (ui.view === 'astrolabe') {
    const natal = p.natalData.longitudes[ui.zodiac];
    return <AstrolabeDial {...common} natal={natal} natalAsc={natal.ASC ?? 0} />;
  }
  const asc = frameZodiacLongitude(frame, frame.ascendantDeg, ui.zodiac);
  return (
    <SkyCompass
      {...common}
      showBelow={ui.showBelow}
      natalTropical={p.natalData.tropicalMarks}
      natalTitles={model.natalTitles}
      bodySigns={model.bodySigns}
      ascSignIndex={Math.floor((((asc % 360) + 360) % 360) / 30)}
    />
  );
}

/** The compass column: switches, sign picker, the dial with its caption, badge and card, and the rotation tools. */
export function SkyStage(p: SkyStageProps) {
  const { frame, model, ui } = p;
  const viewRotation = p.rotate.rotationDeg + (p.heading.headingDeg ?? 0);
  const selectedId = selectionId(ui.selected);
  const select = (id: string | null): void => p.onSelect(id === null ? null : selectionFromId(id));
  const card = ui.selected ? objectCardModel(ui.selected, frame, ui.zodiac, p.natalData.longitudes) : null;
  const zone = p.natal.input.zone;
  return (
    <section className="stage" aria-labelledby="stage-title">
      <h2 className="sr-only" id="stage-title">
        {t('stageTitle')}
      </h2>
      <StageBar view={ui.view} zodiac={ui.zodiac} onView={p.onView} onZodiac={p.onZodiac} />
      <FocusPicker focusIdx={model.focusIdx} signs={p.natalData.signs[ui.zodiac]} zodiac={ui.zodiac} onPick={p.onPick} />
      <div className="dial-wrap">
        <DialCaption ms={p.cursorMs} zone={zone} twilight={frame.twilight} moonLit={frame.moonLit} skyColor={skyGradient(frame.sunAltitude).zenith} />
        <FocusBadge influence={model.influence} role={model.role} />
        <StageDial {...p} viewRotation={viewRotation} selectedId={selectedId} onSelectId={select} />
        {card ? <ObjectCard model={card} ms={p.cursorMs} nowMs={p.nowMs} zone={zone} onClose={() => p.onSelect(null)} /> : null}
      </div>
      <SkyTools
        view={ui.view}
        showBelow={ui.showBelow}
        onShowBelow={p.onShowBelow}
        facingDeg={viewRotation}
        onRotate={(d) => p.rotate.nudge(d)}
        onReset={() => p.rotate.reset()}
        compassMode={p.heading.mode}
        onCompass={p.onCompassButton}
      />
      <p className="stage-hint">{t('stageHint')}</p>
    </section>
  );
}
