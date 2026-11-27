interface SegmentedOption<T extends string> {
  value: T;
  label: string;
}

interface SegmentedControlProps<T extends string> {
  name: string;
  legend: string;
  value: T;
  options: readonly SegmentedOption<T>[];
  onChange: (value: T) => void;
}

export function SegmentedControl<T extends string>({
  name,
  legend,
  value,
  options,
  onChange,
}: SegmentedControlProps<T>) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-[length:var(--text-xs)] font-medium uppercase tracking-wide text-[var(--text-muted)]">
        {legend}
      </legend>
      <div
        role="radiogroup"
        aria-label={legend}
        className="flex flex-wrap gap-1 rounded-sm border border-[var(--rule)] bg-[var(--surface)] p-1"
      >
        {options.map((opt) => {
          const checked = value === opt.value;
          return (
            <label
              key={opt.value}
              className={`cursor-pointer rounded-sm px-3 py-1.5 text-sm transition-colors focus-within:outline-2 focus-within:outline-offset-1 focus-within:outline-[var(--focus-ring)] ${
                checked ? 'bg-[var(--accent)] text-[var(--accent-ink)]' : 'text-[var(--text)] hover:bg-[var(--bg)]'
              }`}
            >
              <input
                type="radio"
                name={name}
                value={opt.value}
                checked={checked}
                onChange={() => onChange(opt.value)}
                className="sr-only"
              />
              {opt.label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}