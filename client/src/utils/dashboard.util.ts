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
        { label: t('dashboard.metric.totalOrders'), value: count(metrics.totalOrders), to: '/orders', tone: 'send' },
        { label: t('dashboard.metric.ordersThisMonth'), value: count(metrics.ordersThisMonth), to: '/orders', tone: 'send' },
        { label: t('dashboard.metric.activeAssignments'), value: count(metrics.activeAssignments), to: '/assignments', tone: 'ride' },
        { label: t('dashboard.metric.totalRevenue'), value: money(metrics.totalRevenue), to: '/payments', tone: 'money' },
        { label: t('dashboard.metric.activeRiders'), value: count(metrics.activeRiders), to: '/riders', tone: 'ride' },
      ];
    case RoleTypes.BUSINESS:
      if (!isBusiness(metrics)) return [];
      return [
        { label: t('dashboard.metric.totalOrders'), value: count(metrics.totalOrders), to: '/orders', tone: 'send' },
        { label: t('dashboard.metric.activeOrders'), value: count(metrics.activeOrders), to: `/orders?status=${ACTIVE_ORDER_STATUSES}`, tone: 'send' },
        { label: t('dashboard.metric.completedOrders'), value: count(metrics.completedOrders), to: `/orders?status=${DONE_ORDER_STATUSES}`, tone: 'send' },
        { label: t('dashboard.metric.deliverySuccessRate'), value: percent(metrics.deliverySuccessRate), tone: 'send' },
        { label: t('dashboard.metric.billingPayments'), value: money(metrics.billingAndPaymentsThisMonth), to: '/billing', tone: 'money' },
      ];
    case RoleTypes.RIDER:
      if (!isRider(metrics)) return [];
      return [
        { label: t('dashboard.metric.pendingAssignments'), value: count(metrics.pendingAssignments), to: '/assignments', tone: 'ride' },
        { label: t('dashboard.metric.activeAssignments'), value: count(metrics.activeAssignments), to: '/assignments', tone: 'ride' },
        { label: t('dashboard.metric.deliveriesThisMonth'), value: count(metrics.deliveriesThisMonth), tone: 'ride' },
        { label: t('dashboard.metric.acceptanceRate'), value: percent(metrics.acceptanceRate), tone: 'ride' },
        { label: t('dashboard.metric.totalEarnings'), value: money(metrics.totalEarnings), tone: 'money' },
      ];
    case RoleTypes.CUSTOMER:
    default:
      if (!isCustomer(metrics)) return [];
      return [
        { label: t('dashboard.metric.activeOrders'), value: count(metrics.activeOrders), to: `/orders?status=${ACTIVE_ORDER_STATUSES}`, tone: 'send' },
        { label: t('dashboard.metric.completedOrders'), value: count(metrics.completedOrders), to: `/orders?status=${DONE_ORDER_STATUSES}`, tone: 'send' },
        { label: t('dashboard.metric.totalSpent'), value: money(metrics.totalSpent), tone: 'money' },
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

export interface StatusShare {
  status: string;
  count: number;
  /** Share of the total, 0–100. */
  percent: number;
}

export interface InsightGroup {
  title: string;
  items: { label: string; value: string; to?: string }[];
}

export interface DashboardInsights {
  breakdown?: { title: string; items: StatusShare[]; to: string };
  groups: InsightGroup[];
}

/** Status counts as shares of their total, largest first, empty ones dropped. */
export const toStatusShares = (rows: { status: string; count: number }[] | undefined): StatusShare[] => {
  const clean = (rows ?? [])
    .map((row) => ({ status: row.status, count: safeNumber(Number(row.count)) }))
    .filter((row) => row.count > 0);
  const total = clean.reduce((sum, row) => sum + row.count, 0);
  if (!total) return [];
  return clean
    .sort((a, b) => b.count - a.count)
    .map((row) => ({ ...row, percent: (row.count / total) * 100 }));
};

/**
 * The second layer of the dashboard: where work stands by status, then the
 * figures grouped by what they are about (money, people, performance). Every
 * value is a field the metrics endpoint already returns.
 */
export const getDashboardInsights = (
  role: RoleTypes | undefined,
  metrics: DashboardMetrics['metrics'] | undefined,
  t: Translate,
): DashboardInsights => {
  if (!role || !metrics) return { groups: [] };

  switch (role) {
    case RoleTypes.ADMIN:
    case RoleTypes.STAFF:
      if (!isAdmin(metrics)) return { groups: [] };
      return {
        breakdown: { title: t('dashboard.insights.ordersByStatus'), items: toStatusShares(metrics.ordersByStatus), to: '/orders' },
        groups: [
          {
            title: t('dashboard.insights.payments'),
            items: [
              { label: t('dashboard.insights.billedThisMonth'), value: money(metrics.billingAndPaymentsThisMonth) },
              { label: t('dashboard.metric.completedPayments'), value: count(metrics.completedPayments), to: '/payments' },
              { label: t('dashboard.metric.pendingPayments'), value: count(metrics.pendingPayments), to: '/payments' },
            ],
          },
          {
            title: t('dashboard.insights.network'),
            items: [
              { label: t('dashboard.metric.totalCustomers'), value: count(metrics.totalCustomers), to: '/users' },
              { label: t('dashboard.metric.organizations'), value: count(metrics.totalOrganizations), to: '/organizations' },
              { label: t('dashboard.insights.businessShare'), value: percent(metrics.businessOrdersPercentage) },
              { label: t('dashboard.insights.totalAssignments'), value: count(metrics.totalAssignments), to: '/assignments' },
            ],
          },
        ],
      };
    case RoleTypes.BUSINESS:
      if (!isBusiness(metrics)) return { groups: [] };
      return {
        breakdown: { title: t('dashboard.insights.ordersByStatus'), items: toStatusShares(metrics.ordersByStatus), to: '/orders' },
        groups: [
          {
            title: t('dashboard.insights.billing'),
            items: [
              { label: t('dashboard.insights.amountDue'), value: money(metrics.currentAmountDue), to: '/billing' },
              { label: t('dashboard.insights.billedThisMonth'), value: money(metrics.billingAndPaymentsThisMonth), to: '/billing' },
              { label: t('dashboard.insights.averageOrderValue'), value: money(metrics.averageOrderValue) },
              { label: t('dashboard.metric.pendingPayments'), value: count(metrics.pendingPayments) },
            ],
          },
          {
            title: t('dashboard.insights.orders'),
            items: [
              { label: t('dashboard.metric.ordersThisWeek'), value: count(metrics.ordersThisWeek), to: '/orders' },
              { label: t('dashboard.metric.pendingOrders'), value: count(metrics.pendingOrders), to: '/orders?status=PENDING' },
              { label: t('dashboard.metric.teamMembers'), value: count(metrics.teamMembers) },
            ],
          },
        ],
      };
    case RoleTypes.RIDER:
      if (!isRider(metrics)) return { groups: [] };
      return {
        breakdown: {
          title: t('dashboard.insights.assignmentsByStatus'),
          items: toStatusShares(metrics.assignmentsByStatus),
          to: '/assignments',
        },
        groups: [
          {
            title: t('dashboard.insights.earnings'),
            items: [
              { label: t('dashboard.insights.earnedThisMonth'), value: money(metrics.earningsThisMonth) },
              { label: t('dashboard.metric.averagePerDelivery'), value: money(metrics.averageEarningPerDelivery) },
            ],
          },
          {
            title: t('dashboard.insights.performance'),
            items: [
              { label: t('dashboard.metric.completionRate'), value: percent(metrics.completionRate) },
              { label: t('dashboard.metric.completedDeliveries'), value: count(metrics.completedDeliveries) },
              { label: t('dashboard.metric.cancelledAssignments'), value: count(metrics.cancelledAssignments) },
            ],
          },
        ],
      };
    case RoleTypes.CUSTOMER:
    default:
      if (!isCustomer(metrics)) return { groups: [] };
      return {
        breakdown: { title: t('dashboard.insights.ordersByStatus'), items: toStatusShares(metrics.ordersByStatus), to: '/orders' },
        groups: [
          {
            title: t('dashboard.insights.spending'),
            items: [
              { label: t('dashboard.insights.spentThisMonth'), value: money(metrics.spendingThisMonth) },
              { label: t('dashboard.metric.averageOrderCost'), value: money(metrics.averageOrderCost) },
            ],
          },
          {
            title: t('dashboard.insights.orders'),
            items: [
              { label: t('dashboard.metric.ordersThisMonth'), value: count(metrics.ordersThisMonth), to: '/orders' },
              { label: t('dashboard.metric.pendingOrders'), value: count(metrics.pendingOrders), to: '/orders?status=PENDING' },
              { label: t('dashboard.metric.cancelledOrders'), value: count(metrics.cancelledOrders), to: '/orders?status=CANCELLED' },
              { label: t('dashboard.metric.deliverySuccessRate'), value: percent(metrics.deliverySuccessRate) },
            ],
          },
        ],
      };
  }
};
