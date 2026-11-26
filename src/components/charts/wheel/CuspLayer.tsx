import { norm360 } from '../../../astro/angles';
import { t } from '../../../i18n/strings';
import { longitudeToWheelAngle, polarToCartesian } from '../../../lib/chartGeometry';
import { WHEEL } from './constants';

interface CuspLayerProps {
  cusps: readonly number[];
  ascendant: number;
  midheaven: number;
}

export function CuspLayer({ cusps, ascendant, midheaven }: CuspLayerProps) {
  return (
    <g aria-hidden>
      <CuspLines cusps={cusps} ascendant={ascendant} />
      <AngleLines ascendant={ascendant} midheaven={midheaven} />
      <HouseNumbers cusps={cusps} ascendant={ascendant} />
    </g>
  );
}

function CuspLines({ cusps, ascendant }: { cusps: readonly number[]; ascendant: number }) {
  return (
    <g>
      {cusps.map((cusp, index) => {
        const angle = longitudeToWheelAngle(cusp, ascendant);
        const inner = polarToCartesian(WHEEL.cx, WHEEL.cy, WHEEL.cuspInner, angle);
        const outer = polarToCartesian(WHEEL.cx, WHEEL.cy, WHEEL.zodiacInner, angle);
        return (
          <line
            key={index}
            x1={inner.x}
            y1={inner.y}
            x2={outer.x}
            y2={outer.y}
            stroke="var(--rule)"
            strokeWidth={0.8}
          />
        );
      })}
    </g>
  );
}

function AngleLines({ ascendant, midheaven }: { ascendant: number; midheaven: number }) {
  const angles = [
    { id: 'asc', label: t('angleAsc'), longitude: ascendant },
    { id: 'dsc', label: t('angleDsc'), longitude: norm360(ascendant + 180) },
    { id: 'mc', label: t('angleMc'), longitude: midheaven },
    { id: 'ic', label: t('angleIc'), longitude: norm360(midheaven + 180) },
  ];
  return (
    <g>
      {angles.map((item) => {
        const angle = longitudeToWheelAngle(item.longitude, ascendant);
        const inner = polarToCartesian(WHEEL.cx, WHEEL.cy, WHEEL.cuspInner, angle);
        const outer = polarToCartesian(WHEEL.cx, WHEEL.cy, WHEEL.zodiacInner, angle);
        const labelAt = labelPoint(angle);
        return (
          <g key={item.id}>
            <line x1={inner.x} y1={inner.y} x2={outer.x} y2={outer.y} stroke="var(--accent)" strokeWidth={1.6} />
            <text
              x={labelAt.x}
              y={labelAt.y}
              textAnchor={textAnchor(angle)}
              dominantBaseline="middle"
              fill="var(--accent)"
              fontSize={10}
              letterSpacing="0.08em"
              style={{ fontVariant: 'small-caps' }}
            >
              {item.label}
            </text>
          </g>
        );
      })}
    </g>
  );
}

function HouseNumbers({ cusps, ascendant }: { cusps: readonly number[]; ascendant: number }) {
  return (
    <g fill="var(--text-muted)" fontSize={11}>
      {cusps.map((cusp, index) => {
        const next = cusps[(index + 1) % cusps.length] ?? cusp;
        const mid = norm360(cusp + norm360(next - cusp) / 2);
        const point = polarToCartesian(WHEEL.cx, WHEEL.cy, WHEEL.houseNumber, longitudeToWheelAngle(mid, ascendant));
        return (
          <text key={index} x={point.x} y={point.y} textAnchor="middle" dominantBaseline="central">
            {index + 1}
          </text>
        );
      })}
    </g>
  );
}

function labelPoint(angle: number): { x: number; y: number } {
  const side = polarToCartesian(0, 0, 1, angle);
  const extra = Math.abs(side.x) < 0.4 ? 12 : 0;
  return polarToCartesian(WHEEL.cx, WHEEL.cy, WHEEL.label + extra, angle);
}

function textAnchor(angle: number): 'start' | 'middle' | 'end' {
  const side = polarToCartesian(0, 0, 1, angle);
  if (side.x < -0.4) return 'end';
  if (side.x > 0.4) return 'start';
  return 'middle';
}
