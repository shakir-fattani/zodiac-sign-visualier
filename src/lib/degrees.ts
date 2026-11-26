/** Formats a degree within a sign as `12°34′` with tabular-friendly digits. */
export function formatDegreeInSign(degree: number): string {
  const whole = Math.floor(degree);
  const minutes = Math.round((degree - whole) * 60);
  const m = minutes === 60 ? 0 : minutes;
  const d = minutes === 60 ? whole + 1 : whole;
  return `${d}°${String(m).padStart(2, '0')}′`;
}

/** Formats an ayanamsa value for display. */
export function formatAyanamsa(deg: number): string {
  return formatDegreeInSign(deg);
}