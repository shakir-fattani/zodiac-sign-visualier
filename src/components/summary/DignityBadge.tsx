import { t } from '../../i18n/strings';
import type { Dignity } from '../../astro/vedic';

interface DignityBadgeProps {
  dignity: Dignity;
}

export function DignityBadge({ dignity }: DignityBadgeProps) {
  if (!dignity) return null;
  const label = dignity === 'exalted' ? t('exalted') : t('debilitated');
  const icon = dignity === 'exalted' ? '↑' : '↓';
  return (
    <span className="inline-flex items-center gap-1 rounded-sm border border-[var(--rule)] px-1.5 py-0.5 text-xs text-[var(--text)]">
      <span aria-hidden>{icon}</span>
      <span>{label}</span>
    </span>
  );
}