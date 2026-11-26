import { formatDegreeInSign } from '../../lib/degrees';
import { signGlyph } from '../../lib/signs';
import type { SignName } from '../../astro/angles';

interface PlacementCardProps {
  label: string;
  sign: SignName;
  degree: number;
  house?: number;
  extra?: string;
  large?: boolean;
}

export function PlacementCard({ label, sign, degree, house, extra, large }: PlacementCardProps) {
  return (
    <article
      className={`rounded-sm border border-[var(--rule)] bg-[var(--surface)] px-4 py-3 ${large ? 'min-h-[7rem]' : ''}`}
    >
      <p className="text-[length:var(--text-xs)] uppercase tracking-wide text-[var(--text-muted)]">{label}</p>
      <p aria-hidden className="glyph mt-2 text-[length:var(--text-xl)] leading-none text-[var(--secondary)]">
        {signGlyph(sign)}
      </p>
      <p className={`mt-1 font-[family-name:var(--font-display)] leading-tight [overflow-wrap:anywhere] ${large ? 'text-[length:var(--text-2xl)]' : 'text-[length:var(--text-xl)]'} text-[var(--text)]`}>
        {sign}
      </p>
      <p className="mt-1 tabular-nums text-sm text-[var(--text-muted)]">
        {formatDegreeInSign(degree)}
        {house !== undefined ? ` · H${house}` : ''}
      </p>
      {extra ? <p className="mt-1 text-sm text-[var(--text-muted)]">{extra}</p> : null}
    </article>
  );
}