import { describe, expect, it } from 'vitest';
import { formatUtcOffset } from '../../src/lib/offset';

describe('formatUtcOffset', () => {
  it('formats positive offsets', () => {
    expect(formatUtcOffset(300)).toBe('UTC+05:00');
  });

  it('formats negative offsets with half hours', () => {
    expect(formatUtcOffset(-330)).toBe('UTC−05:30');
  });
});