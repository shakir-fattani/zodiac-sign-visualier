import { angleDiff } from '../../../astro/angles';
import { polarToCartesian, type ChartPoint } from '../../../lib/chartGeometry';
import { WHEEL } from './constants';
import type { WheelMark } from './marks';

interface BodyMarksProps {
  marks: readonly WheelMark[];
  onActive: (id: string | null) => void;
}

export function BodyMarks({ marks, onActive }: BodyMarksProps) {
  return (
    <g>
      {marks.map((mark) => (
        <Mark key={mark.id} mark={mark} onActive={onActive} />
      ))}
    </g>
  );
}

function Mark({ mark, onActive }: { mark: WheelMark; onActive: (id: string | null) => void }) {
  const glyph = polarToCartesian(WHEEL.cx, WHEEL.cy, mark.radius, mark.displayAngle);
  const tickA = polarToCartesian(WHEEL.cx, WHEEL.cy, mark.tickInner, mark.angle);
  const tickB = polarToCartesian(WHEEL.cx, WHEEL.cy, mark.tickOuter, mark.angle);
  const shifted = Math.abs(angleDiff(mark.angle, mark.displayAngle)) > 0.8;
  return (
    <g
      tabIndex={0}
      role="img"
      aria-label={mark.tooltip}
      className="chart-hit"
      onMouseEnter={() => onActive(mark.id)}
      onMouseLeave={() => onActive(null)}
      onFocus={() => onActive(mark.id)}
      onBlur={() => onActive(null)}
      onKeyDown={(event) => {
        if (event.key !== 'Escape') return;
        event.preventDefault();
        onActive(null);
      }}
    >
      <Tick from={tickA} to={tickB} mark={mark} />
      {shifted ? <Tick from={tickB} to={glyph} mark={mark} /> : null}
      <circle className="chart-hit-ring" cx={glyph.x} cy={glyph.y} r={12} fill="transparent" stroke="transparent" />
      <Glyph mark={mark} at={glyph} />
    </g>
  );
}

function Tick({ from, to, mark }: { from: ChartPoint; to: ChartPoint; mark: WheelMark }) {
  return (
    <line
      x1={from.x}
      y1={from.y}
      x2={to.x}
      y2={to.y}
      stroke={mark.fill}
      strokeWidth={mark.dashed ? 0.8 : 1}
      strokeDasharray={mark.dashed ? '2 2' : undefined}
    />
  );
}

function Glyph({ mark, at }: { mark: WheelMark; at: ChartPoint }) {
  const compact = mark.glyph.length > 3;
  return (
    <text
      className="glyph"
      x={at.x}
      y={at.y}
      textAnchor="middle"
      dominantBaseline="central"
      fill={mark.fill}
      fontSize={compact ? 8 : mark.dashed ? 13 : 16}
    >
      {mark.glyph}
    </text>
  );
}
