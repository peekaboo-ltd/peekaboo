import { describe, expect, it } from 'vitest';
import { RoleTypes } from '@/types/auth.type';
import { findActivePath, getVisibleSections } from './navigation.constants';

const menu = (role: RoleTypes) =>
  getVisibleSections([role]).map((section) => [section.key, section.items.map((item) => item.label)]);

describe('getVisibleSections', () => {
  it('gives each role only its own sections', () => {
    expect(menu(RoleTypes.ADMIN)).toEqual([
      ['top', ['Dashboard']],
      ['operations', ['Orders', 'Batches', 'Assignments']],
      ['riders', ['Performance', 'Attendance', 'Problem reports', 'Live tracking']],
      ['businesses', ['Organizations', 'Plans', 'Billing']],
      ['finance', ['Payments']],
      ['people', ['Users']],
    ]);
    expect(menu(RoleTypes.STAFF)).toEqual([
      ['top', ['Dashboard']],
      ['operations', ['Orders', 'Batches']],
      ['riders', ['Live tracking']],
      ['people', ['Users']],
    ]);
    expect(menu(RoleTypes.BUSINESS)).toEqual([
      ['top', ['Dashboard']],
      ['operations', ['Orders', 'Batches']],
      ['riders', ['Live tracking']],
      ['company', ['Team', 'Billing', 'Settings']],
    ]);
    expect(menu(RoleTypes.RIDER)).toEqual([
      ['top', ['Dashboard']],
      ['operations', ['Assignments', 'Orders']],
    ]);
    expect(menu(RoleTypes.CUSTOMER)).toEqual([
      ['top', ['Dashboard']],
      ['operations', ['Orders']],
    ]);
  });

  it('does not repeat an item for someone with two roles', () => {
    const paths = getVisibleSections([RoleTypes.ADMIN, RoleTypes.RIDER])
      .flatMap((section) => section.items.map((item) => item.path));
    expect(paths.filter((path) => path === '/assignments')).toHaveLength(1);
    expect(paths.indexOf('/assignments')).toBeLessThan(paths.indexOf('/orders'));
  });
});

describe('findActivePath', () => {
  const sections = getVisibleSections([RoleTypes.ADMIN]);
  it('matches child routes to their menu item', () => {
    expect(findActivePath('/orders/123', sections)).toBe('/orders');
    expect(findActivePath('/riders/abc', sections)).toBe('/riders');
    expect(findActivePath('/riders/attendance/42', sections)).toBe('/riders/attendance');
    expect(findActivePath('/ordersx', sections)).toBeUndefined();
  });
});
