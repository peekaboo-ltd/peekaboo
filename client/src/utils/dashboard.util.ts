import type { I18nContextValue } from '@/i18n/i18n';
import { RoleTypes } from '@/types/auth.type';
import type {
  AdminMetrics,
  BusinessMetrics,
  CustomerMetrics,
  DashboardMetrics,
  RecentActivity,
  RiderMetrics,
} from '@/types/dashboard.type';
import type { StatItem } from '@/components/layout/InternalPage';
import { formatCurrency, formatNumbers } from '@/utils/strings.util';

type Translate = I18nContextValue['t'];

const safeNumber = (value: number | null | undefined) =>
  typeof value === 'number' && Number.isFinite(value) ? value : 0;
const count = (value: number | null | undefined) => formatNumbers(safeNumber(value)) || '0';
const money = (value: number | null | undefined) => formatCurrency(safeNumber(value));
const percent = (value: number | null | undefined) => `${Math.round(safeNumber(value))}%`;

const ACTIVE_ORDER_STATUSES = 'CONFIRMED,ACCEPTED,IN_TRANSIT';
const DONE_ORDER_STATUSES = 'DELIVERED,COMPLETED';

const isAdmin = (m: DashboardMetrics['metrics']): m is AdminMetrics => 'activeRiders' in m;
const isBusiness = (m: DashboardMetrics['metrics']): m is BusinessMetrics => 'teamMembers' in m;
const isRider = (m: DashboardMetrics['metrics']): m is RiderMetrics => 'acceptanceRate' in m;
const isCustomer = (m: DashboardMetrics['metrics']): m is CustomerMetrics =>
  'totalSpent' in m && !('teamMembers' in m);

/**
 * The handful of numbers each role checks first. Every value is a real field
 * from the metrics endpoint, and each links to the list it counts where one
 * exists. Nothing here is decorative: no trends, icons or "see plans" text.
 */
export const getDashboardStats = (
  role: RoleTypes | undefined,
  metrics: DashboardMetrics['metrics'] | undefined,
  t: Translate,
): StatItem[] => {
  if (!role || !metrics) return [];

  switch (role) {
    case RoleTypes.ADMIN:
    case RoleTypes.STAFF:
      if (!isAdmin(metrics)) return [];
      return [
        { label: t('dashboard.metric.totalOrders'), value: count(metrics.totalOrders), to: '/orders' },
        { label: t('dashboard.metric.ordersThisMonth'), value: count(metrics.ordersThisMonth), to: '/orders' },
        { label: t('dashboard.metric.activeAssignments'), value: count(metrics.activeAssignments), to: '/assignments' },
        { label: t('dashboard.metric.totalRevenue'), value: money(metrics.totalRevenue), to: '/payments' },
        { label: t('dashboard.metric.activeRiders'), value: count(metrics.activeRiders), to: '/rider-management' },
      ];
    case RoleTypes.BUSINESS:
      if (!isBusiness(metrics)) return [];
      return [
        { label: t('dashboard.metric.totalOrders'), value: count(metrics.totalOrders), to: '/orders' },
        { label: t('dashboard.metric.activeOrders'), value: count(metrics.activeOrders), to: `/orders?status=${ACTIVE_ORDER_STATUSES}` },
        { label: t('dashboard.metric.completedOrders'), value: count(metrics.completedOrders), to: `/orders?status=${DONE_ORDER_STATUSES}` },
        { label: t('dashboard.metric.deliverySuccessRate'), value: percent(metrics.deliverySuccessRate) },
        { label: t('dashboard.metric.billingPayments'), value: money(metrics.billingAndPaymentsThisMonth), to: '/billing-payments' },
      ];
    case RoleTypes.RIDER:
      if (!isRider(metrics)) return [];
      return [
        { label: t('dashboard.metric.pendingAssignments'), value: count(metrics.pendingAssignments), to: '/assignments' },
        { label: t('dashboard.metric.activeAssignments'), value: count(metrics.activeAssignments), to: '/assignments' },
        { label: t('dashboard.metric.deliveriesThisMonth'), value: count(metrics.deliveriesThisMonth) },
        { label: t('dashboard.metric.acceptanceRate'), value: percent(metrics.acceptanceRate) },
        { label: t('dashboard.metric.totalEarnings'), value: money(metrics.totalEarnings) },
      ];
    case RoleTypes.CUSTOMER:
    default:
      if (!isCustomer(metrics)) return [];
      return [
        { label: t('dashboard.metric.activeOrders'), value: count(metrics.activeOrders), to: `/orders?status=${ACTIVE_ORDER_STATUSES}` },
        { label: t('dashboard.metric.completedOrders'), value: count(metrics.completedOrders), to: `/orders?status=${DONE_ORDER_STATUSES}` },
        { label: t('dashboard.metric.totalSpent'), value: money(metrics.totalSpent) },
      ];
  }
};

const FINAL_STATUSES = new Set([
  'DELIVERED',
  'COMPLETED',
  'CANCELLED',
  'REJECTED',
  'FAILED',
  'SUCCESSFUL',
  'PAID',
]);

/** Recent records that are still open, newest first. */
export const getAttentionItems = (
  metrics: DashboardMetrics['metrics'] | undefined,
  limit = 6,
): RecentActivity[] => {
  if (!metrics || !('recentActivity' in metrics)) return [];
  return [...metrics.recentActivity]
    .filter((item) => !FINAL_STATUSES.has((item.status || '').toUpperCase()))
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, limit);
};

export const getActivityLink = (item: RecentActivity) => {
  switch (item.type) {
    case 'assignment':
      return `/assignments/${item.id}`;
    case 'payment':
      return `/payments/${item.id}`;
    case 'order':
    default:
      return `/orders/${item.id}`;
  }
};

/** The series a role can chart on the dashboard. */
export const getMetricOptionsForRole = (role?: RoleTypes): string[] => {
  switch (role) {
    case RoleTypes.ADMIN:
    case RoleTypes.STAFF:
      return ['ORDERS', 'REVENUE', 'ACTIVE_USERS'];
    case RoleTypes.RIDER:
      return ['DELIVERIES'];
    default:
      return ['ORDERS'];
  }
};
