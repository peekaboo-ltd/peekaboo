import { statusLabel as formatStatus } from '@/components/inputs/statusTone';
import type { I18nContextValue } from '@/i18n/i18n';
import type { Order } from '@/types/order.type';
import type { OrganizationBillingSummary, TierBreakdownType } from '@/types/organization.type';
import { formatDate } from '@/utils/strings.util';

type Translate = I18nContextValue['t'];

export const PAGE_SIZE = 10;
export const NON_PAID_STATUSES = new Set(['PENDING', 'INVOICED', 'OVERDUE']);

export const formatDateInput = (date: Date) => date.toISOString().slice(0, 10);

/** Rows from a paged API response, whatever its shape. */
export const rowsOf = <T>(response: unknown): T[] =>
  ((response as { data?: { rows?: T[] } })?.data?.rows ?? []) as T[];
export const totalPagesOf = (response: unknown) =>
  ((response as { data?: { totalPages?: number } })?.data?.totalPages ?? 1) || 1;
export const totalCountOf = (response: unknown) =>
  (response as { data?: { totalCount?: number } })?.data?.totalCount ?? 0;

const newestFirst = (a: OrganizationBillingSummary, b: OrganizationBillingSummary) =>
  new Date(b.periodEnd || b.createdAt || '').getTime() - new Date(a.periodEnd || a.createdAt || '').getTime();

/** Invoiced, overdue, or pending past its period end: money is owed now. */
export const isBillingPaymentRequired = (row?: OrganizationBillingSummary) => {
  if (!row) return false;
  if (row.status === 'INVOICED' || row.status === 'OVERDUE') return true;
  if (row.status === 'PENDING' && row.periodEnd) return new Date(row.periodEnd).getTime() < Date.now();
  return false;
};

/**
 * The bill that matters now: the newest unpaid one, preferring one that is
 * already due over one still accumulating.
 */
export const pickCurrentDue = (rows: OrganizationBillingSummary[], preferDue = true) => {
  const unpaid = rows.filter((row) => NON_PAID_STATUSES.has(row.status)).sort(newestFirst);
  return (preferDue && unpaid.find(isBillingPaymentRequired)) || unpaid[0];
};

export const outstandingTotal = (rows: OrganizationBillingSummary[]) =>
  rows.filter((row) => NON_PAID_STATUSES.has(row.status)).reduce((sum, row) => sum + Number(row.totalAmount || 0), 0);

export const resolveBillingCurrency = (...values: Array<string | undefined>) =>
  values.find((value) => value && value.trim()) || 'RWF';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * The invoice number people can read and say aloud. Bills without one fall
 * back to their ID, shortened to its first block ("INV-CB32F895") rather
 * than shown as a full UUID.
 */
export const resolveInvoiceIdentifier = (billing?: OrganizationBillingSummary | null) => {
  const value = billing?.invoiceNumber || billing?.id;
  if (!value) return '—';
  return UUID_PATTERN.test(value) ? `INV-${value.slice(0, 8).toUpperCase()}` : value;
};

export const formatBillingPeriodRange = (
  periodStart: string | Date | undefined,
  periodEnd: string | Date | undefined,
  t: Translate,
) => {
  if (!periodStart && !periodEnd) return undefined;
  const start = periodStart ? formatDate(periodStart, 'D MMM YYYY') : t('billing.unknownStart');
  const end = periodEnd ? formatDate(periodEnd, 'D MMM YYYY') : t('billing.unknownEnd');
  return t('billing.range', { start, end });
};

export const getBreakdownTypeLabel = (type: TierBreakdownType | undefined, t: Translate) => {
  switch (type) {
    case 'package':
      return t('billing.package');
    case 'fallback':
      return t('billing.fallback');
    case 'per_unit':
      return t('billing.perUnit');
    case 'overflow':
      return t('billing.overflow');
    default:
      return t('billing.lineItem');
  }
};

/** The rider on the latest assignment, with that assignment's status. */
export const resolveAssignmentLabel = (order: Order, t: Translate) => {
  if (!order.assignments?.length) return t('billing.notAssigned');
  const latest = [...order.assignments].sort(
    (a, b) => new Date(b.updatedAt || b.createdAt).getTime() - new Date(a.updatedAt || a.createdAt).getTime(),
  )[0];
  const name = latest?.assignedTo?.name || latest?.assignedTo?.phoneNumber || t('billing.unknownRider');
  return `${name} (${formatStatus(t, (latest?.status || 'PENDING'))})`;
};
