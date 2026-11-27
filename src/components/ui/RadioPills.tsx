import { useRef, type KeyboardEvent, type ReactNode } from 'react';

/** One pill. */
export interface RadioPillOption<T extends string> {
  value: T;
  label: ReactNode;
  /** Small secondary text after the label. */
  hint?: string;
  title?: string;
  ariaLabel?: string;
}

/** Props for {@link RadioPills}. */
export interface RadioPillsProps<T extends string> {
  label: string;
  value: T | null;
  options: readonly RadioPillOption<T>[];
  onChange: (value: T) => void;
  className?: string;
}

const STEP: Readonly<Record<string, 1 | -1>> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

/** Segmented pill radiogroup: one Tab stop, arrow keys move and select (WAI-ARIA radio pattern). */
export function RadioPills<T extends string>({ label, value, options, onChange, className = '' }: RadioPillsProps<T>) {
  const ref = useRef<HTMLDivElement | null>(null);
  const current = Math.max(0, options.findIndex((o) => o.value === value));

  const onKeyDown = (e: KeyboardEvent): void => {
    const step = STEP[e.key];
    if (step === undefined) return;
    e.preventDefault();
    e.stopPropagation();
    const next = options[(current + step + options.length) % options.length];
    if (!next) return;
    onChange(next.value);
    const idx = options.indexOf(next);
    ref.current?.querySelectorAll<HTMLButtonElement>('[role="radio"]')[idx]?.focus();
  };

  return (
    <div ref={ref} role="radiogroup" aria-label={label} className={`pills ${className}`} onKeyDown={onKeyDown}>
      {options.map((o, i) => {
        const checked = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={checked}
            aria-label={o.ariaLabel}
            title={o.title}
            tabIndex={i === current ? 0 : -1}
            className="pill"
            onClick={() => onChange(o.value)}
          >
            {o.label}
            {o.hint ? <small className="pill-hint">{o.hint}</small> : null}
          </button>
        );
      })}
    </div>
  );
}
