import type { AreaTone } from '@/lib/areaTone';
import { RoleTypes } from '@/types/auth.type';
import { IconProp } from '@fortawesome/fontawesome-svg-core';
import {
  faBuilding,
  faChartLine,
  faClipboardCheck,
  faCreditCard,
  faFileLines,
  faGear,
  faLayerGroup,
  faLocationDot,
  faMotorcycle,
  faTag,
  faTriangleExclamation,
  faUserCheck,
  faUserGroup,
} from '@fortawesome/free-solid-svg-icons';

export const NAVIGATION_LINKS = {
  HOME: '/',
  SERVICES: '/services',
  ABOUT: '/about',
  TRACK_ORDER: '/track',
  MY_ACCOUNT: '/auth/login',
};

export interface SidebarNav {
  label: string;
  labelKey: string;
  path: string;
  icon: IconProp;
  roles: RoleTypes[];
  /** Overrides the section's area, e.g. Billing under the company section is money. */
  tone?: AreaTone;
}

export interface SidebarSection {
  key: string;
  /** Sections without a label sit at the top, e.g. Dashboard. */
  labelKey?: string;
  /** The area this section belongs to; its icons sit on that area's tint. */
  tone?: AreaTone;
  items: SidebarNav[];
}

const { ADMIN, STAFF, BUSINESS, RIDER, CUSTOMER } = RoleTypes;

/**
 * The signed-in menu, as always-open labelled sections. Each item lists the
 * roles that see it; a section with nothing visible for a role is skipped.
 */
export const SIDEBAR_SECTIONS: SidebarSection[] = [
  {
    key: 'top',
    items: [
      { label: 'Dashboard', labelKey: 'nav.sidebar.dashboard', path: '/dashboard', icon: faChartLine, roles: Object.values(RoleTypes) },
    ],
  },
  {
    key: 'operations',
    labelKey: 'nav.section.operations',
    tone: 'send',
    items: [
      // Riders work from their assignments, so theirs comes first.
      { label: 'Assignments', labelKey: 'nav.sidebar.assignments', path: '/assignments', icon: faUserCheck, roles: [RIDER] },
      { label: 'Orders', labelKey: 'nav.sidebar.orders', path: '/orders', icon: faFileLines, roles: [ADMIN, STAFF, BUSINESS, RIDER, CUSTOMER] },
      { label: 'Batches', labelKey: 'nav.sidebar.batches', path: '/batches', icon: faLayerGroup, roles: [ADMIN, STAFF, BUSINESS] },
      { label: 'Assignments', labelKey: 'nav.sidebar.assignments', path: '/assignments', icon: faUserCheck, roles: [ADMIN] },
    ],
  },
  {
    key: 'riders',
    labelKey: 'nav.section.riders',
    tone: 'ride',
    items: [
      { label: 'Performance', labelKey: 'nav.sidebar.performance', path: '/riders', icon: faMotorcycle, roles: [ADMIN] },
      { label: 'Attendance', labelKey: 'nav.sidebar.attendance', path: '/riders/attendance', icon: faClipboardCheck, roles: [ADMIN] },
      { label: 'Problem reports', labelKey: 'nav.sidebar.problemReports', path: '/riders/problem-reports', icon: faTriangleExclamation, roles: [ADMIN] },
      { label: 'Live tracking', labelKey: 'nav.sidebar.userTracking', path: '/tracking', icon: faLocationDot, roles: [ADMIN, STAFF, BUSINESS] },
    ],
  },
  {
    key: 'businesses',
    labelKey: 'nav.section.businesses',
    tone: 'business',
    items: [
      { label: 'Organizations', labelKey: 'nav.sidebar.organizations', path: '/organizations', icon: faBuilding, roles: [ADMIN] },
      { label: 'Plans', labelKey: 'nav.sidebar.plans', path: '/plans', icon: faTag, roles: [ADMIN] },
      { label: 'Billing', labelKey: 'nav.sidebar.billing', path: '/billing', icon: faCreditCard, roles: [ADMIN], tone: 'money' },
    ],
  },
  {
    key: 'company',
    labelKey: 'nav.section.company',
    tone: 'business',
    items: [
      { label: 'Team', labelKey: 'nav.sidebar.team', path: '/users', icon: faUserGroup, roles: [BUSINESS] },
      { label: 'Billing', labelKey: 'nav.sidebar.billing', path: '/billing', icon: faCreditCard, roles: [BUSINESS], tone: 'money' },
      { label: 'Settings', labelKey: 'nav.sidebar.settings', path: '/company', icon: faGear, roles: [BUSINESS] },
    ],
  },
  {
    key: 'finance',
    labelKey: 'nav.section.finance',
    tone: 'money',
    items: [
      { label: 'Payments', labelKey: 'nav.sidebar.payments', path: '/payments', icon: faCreditCard, roles: [ADMIN] },
    ],
  },
  {
    key: 'people',
    labelKey: 'nav.section.people',
    items: [
      { label: 'Users', labelKey: 'nav.sidebar.users', path: '/users', icon: faUserGroup, roles: [ADMIN, STAFF] },
    ],
  },
];

/** The sections and items a user with these roles can see, in menu order. */
export const getVisibleSections = (roles: Iterable<RoleTypes>): SidebarSection[] => {
  const owned = new Set(roles);
  // An item listed twice for different roles (Assignments) shows once, at its
  // first position, for someone who holds both roles.
  const seen = new Set<string>();
  return SIDEBAR_SECTIONS.map((section) => ({
    ...section,
    items: section.items.filter((item) => {
      if (!item.roles.some((role) => owned.has(role)) || seen.has(item.path)) return false;
      seen.add(item.path);
      return true;
    }),
  })).filter((section) => section.items.length > 0);
};

const matchesPath = (pathname: string, path: string) =>
  Boolean(path) && (pathname === path || pathname.startsWith(`${path}/`));

/** The deepest menu path that contains the current URL, so /riders/attendance
 *  lights up "Attendance" and not "Performance". */
export const findActivePath = (pathname: string, sections: SidebarSection[]) =>
  sections
    .flatMap((section) => section.items.map((item) => item.path))
    .filter((path) => matchesPath(pathname, path))
    .sort((a, b) => b.length - a.length)[0];
