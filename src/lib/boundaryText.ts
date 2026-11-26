import type { BoundaryNote } from '../astro/sensitivity';
import { t, type StringKey } from '../i18n/strings';

const POINT_LABEL: Record<BoundaryNote['point'], StringKey> = {
  'western-ascendant': 'pointWesternAsc',
  'vedic-lagna': 'pointVedicLagna',
  'western-moon': 'pointWesternMoon',
  'vedic-moon': 'pointVedicMoon',
  'moon-nakshatra': 'pointMoonNakshatra',
};

const POINT_TEMPLATE: Record<BoundaryNote['point'], { later: StringKey; earlier: StringKey }> = {
  'western-ascendant': { later: 'boundaryWesternAsc', earlier: 'boundaryWesternAscEarlier' },
  'vedic-lagna': { later: 'boundaryVedicLagna', earlier: 'boundaryVedicLagnaEarlier' },
  'western-moon': { later: 'boundaryGenericLater', earlier: 'boundaryGenericEarlier' },
  'vedic-moon': { later: 'boundaryGenericLater', earlier: 'boundaryGenericEarlier' },
  'moon-nakshatra': { later: 'boundaryGenericLater', earlier: 'boundaryGenericEarlier' },
};

export function formatBoundaryNote(note: BoundaryNote): string {
  const templates = POINT_TEMPLATE[note.point];
  const key = note.direction === 'later' ? templates.later : templates.earlier;
  const when = note.changeAtLocal ?? '—';
  const dist = note.distanceDeg.toFixed(2);
  const params: Record<string, string> = {
    dist,
    next: note.next,
    when,
  };
  if (key === 'boundaryGenericLater' || key === 'boundaryGenericEarlier') {
    params.label = t(POINT_LABEL[note.point]);
  }
  return t(key, params);
}