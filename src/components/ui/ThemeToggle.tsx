import { t } from '../../i18n/strings';
import type { ThemePreference } from '../../hooks/useTheme';

interface ThemeToggleProps {
  preference: ThemePreference;
  onChange: (p: ThemePreference) => void;
}

const OPTIONS: ThemePreference[] = ['light', 'dark', 'system'];

export function ThemeToggle({ preference, onChange }: ThemeToggleProps) {
  return (
    <div className="flex gap-1 text-xs">
      {OPTIONS.map((opt) => (
        <button
          key={opt}
          type="button"
          aria-pressed={preference === opt}
          onClick={() => onChange(opt)}
          className="rounded-sm border border-[var(--rule)] px-2 py-1 text-[var(--text-muted)] transition-colors hover:text-[var(--text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] data-[active=true]:border-[var(--accent)] data-[active=true]:text-[var(--text)]"
          data-active={preference === opt}
        >
          {opt === 'light' ? t('themeLight') : opt === 'dark' ? t('themeDark') : t('themeAuto')}
        </button>
      ))}
    </div>
  );
}