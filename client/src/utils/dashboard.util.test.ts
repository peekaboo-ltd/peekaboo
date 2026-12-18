import { describe, expect, it } from 'vitest';
import { toStatusShares } from './dashboard.util';

describe('toStatusShares', () => {
  it('drops empty statuses, sorts largest first and sums to 100', () => {
    const shares = toStatusShares([
      { status: 'PENDING', count: 1 },
      { status: 'DELIVERED', count: 3 },
      { status: 'CANCELLED', count: 0 },
    ]);
    expect(shares.map((share) => share.status)).toEqual(['DELIVERED', 'PENDING']);
    expect(shares[0].percent).toBe(75);
    expect(shares.reduce((sum, share) => sum + share.percent, 0)).toBe(100);
  });

  it('accepts counts sent as strings and returns nothing for an empty total', () => {
    expect(toStatusShares([{ status: 'PAID', count: '2' as unknown as number }])[0].count).toBe(2);
    expect(toStatusShares([{ status: 'PAID', count: 0 }])).toEqual([]);
    expect(toStatusShares(undefined)).toEqual([]);
  });
});
