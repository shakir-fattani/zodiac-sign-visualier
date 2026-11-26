interface ChartTooltipProps {
  id: string;
  text: string;
  /** Horizontal position as a percentage of the chart box. */
  x: number;
  /** Vertical position as a percentage of the chart box. */
  y: number;
}

/** Accessible hover/focus tooltip anchored over a chart. */
export function ChartTooltip({ id, text, x, y }: ChartTooltipProps) {
  return (
    <div
      id={id}
      role="tooltip"
      className="chart-tip pointer-events-none absolute z-10 max-w-[12rem] -translate-x-1/2 -translate-y-[calc(100%+6px)] rounded-sm border border-[var(--rule)] bg-[var(--surface)] px-2 py-1 text-xs text-[var(--text)]"
      style={{ left: `${x}%`, top: `${y}%` }}
    >
      {text}
    </div>
  );
}
