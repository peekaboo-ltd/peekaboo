import { describe, expect, it } from 'vitest';
import { fillPath } from './fillPath';

describe('fillPath', () => {
  it('fills params and encodes them', () => {
    expect(fillPath('/riders/:riderId', { riderId: 'r 1' })).toBe('/riders/r%201');
    expect(fillPath('/plans/:id', {})).toBe('/plans/');
    expect(fillPath('/billing', { id: 'x' })).toBe('/billing');
  });
});
