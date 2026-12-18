import { describe, expect, it } from 'vitest';
import { getStatusTone } from './statusTone';

describe('getStatusTone', () => {
  it('maps statuses to the five tones', () => {
    expect(getStatusTone('DELIVERED')).toBe('done');
    expect(getStatusTone('in_transit')).toBe('progress');
    expect(getStatusTone('PENDING')).toBe('waiting');
    expect(getStatusTone('CONFIRMED')).toBe('waiting');
    expect(getStatusTone('CANCELLED')).toBe('failed');
    expect(getStatusTone('DRAFT')).toBe('neutral');
    expect(getStatusTone(undefined)).toBe('neutral');
  });
});
