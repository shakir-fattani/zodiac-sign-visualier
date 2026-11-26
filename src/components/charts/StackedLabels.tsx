import type { VedicLine } from './vedicText';

interface StackedLabelsProps {
  x: number;
  y: number;
  lines: readonly VedicLine[];
}

function lineMetrics(count: number): { fontSize: number; lineHeight: number } {
  if (count <= 2) return { fontSize: 12, lineHeight: 14 };
  if (count <= 4) return { fontSize: 10, lineHeight: 12 };
  if (count <= 6) return { fontSize: 8, lineHeight: 9.5 };
  return { fontSize: 6.5, lineHeight: 7.5 };
}

/** Planet lines stacked on a house anchor. Font shrinks as the house fills. */
export function StackedLabels({ x, y, lines }: StackedLabelsProps) {
  if (lines.length === 0) return null;
  const { fontSize, lineHeight } = lineMetrics(lines.length);
  const firstDy = -((lines.length - 1) * lineHeight) / 2;
  return (
    <text x={x} y={y} textAnchor="middle" fontSize={fontSize} fill="var(--text)">
      {lines.map((line, index) => (
        <tspan
          key={line.key}
          x={x}
          dy={index === 0 ? firstDy : lineHeight}
          fill={line.transit ? 'var(--transit)' : 'var(--text)'}
          fontStyle={line.transit ? 'italic' : 'normal'}
          textDecoration={line.transit ? 'underline' : undefined}
        >
          {line.text}
        </tspan>
      ))}
    </text>
  );
}
