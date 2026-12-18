import {
  useFetchMyBillingBreakdownQuery,
  useFetchOrganizationBillingBreakdownQuery,
} from '@/api/queries/organization.queries';
import Modal from '@/components/Modal';
import { StatusBadge } from '@/components/inputs/StatusBadge';
import Table from '@/components/table/Table';
import { useI18n } from '@/i18n/i18n';
import type { UUID } from '@/types';
import type { Order } from '@/types/order.type';
import type { BillingBreakdownResponseData, OrganizationBillingSummary } from '@/types/organization.type';
import { formatCurrency, formatDate } from '@/utils/strings.util';
import { formatBillingPeriodRange, resolveBillingCurrency, resolveInvoiceIdentifier } from '../billing.utils';
import InvoiceSummary from './InvoiceSummary';
import { useBillingColumns } from './useBillingColumns';

/** A past bill: its facts, breakdown and the deliveries it covered. */
const InvoiceDetailsModal = ({
  billing,
  scope,
  onClose,
}: {
  billing: OrganizationBillingSummary | null;
  /** Admins read any business's bill; a business reads its own. */
  scope: 'admin' | 'business';
  onClose: () => void;
}) => {
  const { t } = useI18n();
  const { deliveryColumns } = useBillingColumns();

  const mine = useFetchMyBillingBreakdownQuery(billing?.id as UUID, { skip: scope !== 'business' || !billing?.id });
  const theirs = useFetchOrganizationBillingBreakdownQuery(
    { organizationId: (billing?.organizationId as UUID) || '', billingId: (billing?.id as UUID) || '' },
    { skip: scope !== 'admin' || !billing?.id || !billing?.organizationId },
  );
  const result = scope === 'admin' ? theirs : mine;
  const breakdown = result.data?.data as BillingBreakdownResponseData | undefined;
  const currency = resolveBillingCurrency(breakdown?.currency, billing?.currency, billing?.businessPlan?.currency);

  return (
    <Modal
      isOpen={Boolean(billing)}
      onClose={onClose}
      heading={t('billing.invoiceDetailsNamed', { invoice: resolveInvoiceIdentifier(billing) })}
    >
      <div className="flex flex-col gap-5">
        <InvoiceSummary
          facts={[
            { label: t('common.status'), value: billing?.status ? <StatusBadge status={billing.status} /> : null },
            { label: t('billing.paidDate'), value: billing?.paidAt ? formatDate(billing.paidAt, 'D MMM YYYY') : null },
            {
              label: t('billing.period'),
              value: formatBillingPeriodRange(breakdown?.periodStart || billing?.periodStart, breakdown?.periodEnd || billing?.periodEnd, t),
            },
            { label: t('billing.deliveries'), value: String(breakdown?.totalOrders || billing?.totalOrders || 0) },
            { label: t('billing.totalAmount'), value: formatCurrency(breakdown?.totalAmount || billing?.totalAmount || 0, currency) },
          ]}
          breakdown={breakdown?.breakdown}
          currency={currency}
          isLoading={result.isFetching}
          errorMessage={result.error ? t('billing.invoiceBreakdownError') : undefined}
        />
        <Table
          columns={deliveryColumns}
          data={(billing?.orders || []) as Order[]}
          showPagination={false}
          noDataMessage={t('billing.noInvoiceDeliveries')}
        />
        <p className="text-xs text-(--muted)">{t('billing.operationalFees')}</p>
      </div>
    </Modal>
  );
};

export default InvoiceDetailsModal;
