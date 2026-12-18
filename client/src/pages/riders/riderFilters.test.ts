import { describe, expect, it } from 'vitest';
import { normalizeRange } from './riderFilters';

describe('normalizeRange', () => {
  it('ignores dates unless the period is custom', () => {
    expect(normalizeRange('monthly', '2026-01-01', '2026-01-31')).toEqual({ startDate: undefined, endDate: undefined });
  });
  it('treats one date as a single day and swaps a reversed range', () => {
    expect(normalizeRange('custom', '2026-01-05', '')).toEqual({ startDate: '2026-01-05', endDate: '2026-01-05' });
    expect(normalizeRange('custom', '', '2026-01-05')).toEqual({ startDate: '2026-01-05', endDate: '2026-01-05' });
    expect(normalizeRange('custom', '2026-02-01', '2026-01-01')).toEqual({ startDate: '2026-01-01', endDate: '2026-02-01' });
  });
});
