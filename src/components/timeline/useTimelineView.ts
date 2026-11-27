import { useMemo } from 'react';
import { ageAt, type Age } from '../../astro/moment';
import { ageWords, relativeShort, zonedDateTime } from '../../i18n/skyCopy';
import { t } from '../../i18n/strings';
import { jumpTargets, type JumpTarget } from '../../lib/jumpTargets';
import { momentCaption, type MomentCaption } from '../../lib/momentCaption';
import type { MomentState } from '../../state/momentReducer';
import type { Milestone } from './MilestoneChips';

/** Everything the timeline column shows about the selected moment. */
export interface TimelineView {
  age: Age;
  caption: MomentCaption;
  targets: JumpTarget[];
  pins: { ms: number; glyph: string }[];
  whenLine: string;
  knobLabel: string;
  valueText: string;
}

/** Age, caption, jump targets, pins and readout strings for the selected moment. */
export function useTimelineView(state: MomentState, nowMs: number, milestones: readonly Milestone[]): TimelineView {
  const zone = state.zone;
  const age = ageAt(new Date(state.birthMs), new Date(Math.max(state.cursorMs, state.birthMs)), zone);
  const caption = momentCaption(state.cursorMs, state.birthMs, nowMs, zone, age.years, milestones.filter((m) => m.id !== 'birth'));
  const targets = useMemo(() => jumpTargets(state.birthMs, zone, nowMs, state.bounds), [state.birthMs, zone, nowMs, state.bounds]);
  const pins = useMemo(
    () => [...milestones.filter((m) => m.id !== 'birth'), ...targets.filter((j) => j.id === 'age' || j.id === 'birthday').map((j) => ({ ms: j.ms, glyph: '✧' }))],
    [milestones, targets],
  );
  const when = zonedDateTime(state.cursorMs, zone);
  const rel = relativeShort(state.cursorMs, nowMs, zone);
  return {
    age,
    caption,
    targets,
    pins,
    whenLine: t('whenLine', { when: `${when.shortDate} · ${when.time}`, age: age.years, rel }),
    knobLabel: t('knobPill', { date: when.shortDate, age: age.years, rel }),
    valueText: t('sliderValue', { date: when.longDate, time: when.time, age: ageWords(age), total: age.totalDays.toLocaleString('en-GB') }),
  };
}
