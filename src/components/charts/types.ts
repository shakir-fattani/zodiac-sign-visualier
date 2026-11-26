import type { VedicBodyId, VedicChart, WesternChart } from '../../astro/chart';

/** A body on the outer transit ring of the Western wheel. */
export interface WesternTransit {
  id: string;
  longitude: number;
  label: string;
}

/** A body drawn into a Vedic house as a transit line. */
export interface VedicTransit {
  id: VedicBodyId;
  signIndex: number;
  degree: number;
  retrograde: boolean;
}

export interface WesternWheelProps {
  chart: WesternChart;
  transits?: readonly WesternTransit[];
  title?: string;
}

export interface VedicChartViewProps {
  chart: VedicChart;
  transits?: readonly VedicTransit[];
  title?: string;
}

export type NorthIndianChartProps = VedicChartViewProps;
export type SouthIndianChartProps = VedicChartViewProps;
