import { describe, expect, it } from 'vitest';
import type { OrganizationBillingSummary } from '@/types/organization.type';
import { outstandingTotal, pickCurrentDue } from './billing.utils';

const bill = (id: string, status: string, periodEnd: string, totalAmount = 1000) =>
  ({ id, status, periodEnd, totalAmount, organizationId: 'o', totalOrders: 1 }) as unknown as OrganizationBillingSummary;

describe('pickCurrentDue', () => {
  it('prefers a bill that is already due over a newer one still running', () => {
    const rows = [bill('running', 'PENDING', '2999-01-31'), bill('due', 'INVOICED', '2026-01-31'), bill('paid', 'PAID', '2026-02-28')];
    expect(pickCurrentDue(rows)?.id).toBe('due');
    expect(pickCurrentDue(rows, false)?.id).toBe('running');
  });
  it('returns nothing when everything is paid', () => {
    expect(pickCurrentDue([bill('paid', 'PAID', '2026-01-31')])).toBeUndefined();
  });
});

describe('outstandingTotal', () => {
  it('adds up unpaid bills only', () => {
    expect(outstandingTotal([bill('a', 'PENDING', 'x', 500), bill('b', 'OVERDUE', 'x', 700), bill('c', 'PAID', 'x', 900)])).toBe(1200);
  });
});
