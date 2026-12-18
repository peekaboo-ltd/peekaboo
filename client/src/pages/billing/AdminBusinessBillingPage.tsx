import { useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { useMarkBillingAsPaidMutation } from '@/api/mutations/organization.mutations';
import {
  useFetchAllBillingsQuery,
  useFetchOrganizationBillingBreakdownQuery,
  useFetchOrganizationBillingEstimateQuery,
  useFetchOrganizationBillingHistoryQuery,
  useFetchOrganizationByIdQuery,
  useFetchOrganizationOrdersQuery,
} from '@/api/queries/organization.queries';
import Button from '@/components/inputs/Button';
import { StatusBadge } from '@/components/inputs/StatusBadge';
import { DetailState, InternalPage, PageHeader, Section } from '@/components/layout/InternalPage';
import Table from '@/components/table/Table';
import PageTabs from '@/components/layout/PageTabs';
import { useDocumentTitle } from '@/hooks/common/useDocumentTitle';
import { useI18n } from '@/i18n/i18n';
import type { UUID } from '@/types';
import type { Order } from '@/types/order.type';
import type { Organization, OrganizationBillingSummary } from '@/types/organization.type';
import { formatCurrency } from '@/utils/strings.util';
import {
  PAGE_SIZE,
  formatBillingPeriodRange,
  outstandingTotal,
  pickCurrentDue,
  resolveBillingCurrency,
  resolveInvoiceIdentifier,
  rowsOf,
  totalCountOf,
  totalPagesOf,
} from './billing.utils';
import InvoiceDetailsModal from './components/InvoiceDetailsModal';
import InvoiceSummary from './components/InvoiceSummary';
import { useBillingColumns } from './components/useBillingColumns';

/** One business's billing: the bill running now, its deliveries, and what it has paid. */
const AdminBusinessBillingPage = () => {
  const { t } = useI18n();
  const { orgId } = useParams<{ orgId: string }>();
  const organizationId = orgId as UUID;
  // Three views of one business's billing, one at a time, so each fits on a
  // screen: the bill running now, the deliveries behind it, and past payments.
  const [searchParams] = useSearchParams();
  const view = (['invoice', 'deliveries', 'history'] as const).find((key) => key === searchParams.get('view')) ?? 'invoice';

  const orgQuery = useFetchOrganizationByIdQuery(organizationId, { skip: !orgId });
  const organization = (orgQuery.data as { data?: Organization } | undefined)?.data;
  useDocumentTitle(organization?.name ? `${organization.name} · ${t('billing.title')}` : t('billing.title'));

  const billings = useFetchAllBillingsQuery({ page: 0, size: 500 });
  const own = useMemo(
    () => rowsOf<OrganizationBillingSummary>(billings.data).filter((row) => row.organizationId === organizationId),
    [billings.data, organizationId],
  );
  const currentDue = useMemo(() => pickCurrentDue(own, false), [own]);
  const outstanding = outstandingTotal(own);

  const dueArgs = { organizationId, billingId: (currentDue?.id as UUID) || '' };
  const estimate = useFetchOrganizationBillingEstimateQuery(dueArgs, { skip: !currentDue?.id });
  const breakdown = useFetchOrganizationBillingBreakdownQuery(dueArgs, { skip: !currentDue?.id });
  const estimateData = estimate.data?.data;
  const breakdownData = breakdown.data?.data;
  const currency = resolveBillingCurrency(estimateData?.currency, breakdownData?.currency, currentDue?.currency, currentDue?.businessPlan?.currency);
  const amount = estimateData?.totalAmount || currentDue?.totalAmount || 0;

  const [ordersPage, setOrdersPage] = useState(0);
  const [ordersSize, setOrdersSize] = useState(PAGE_SIZE);
  const orders = useFetchOrganizationOrdersQuery({ organizationId, page: ordersPage, size: ordersSize }, { skip: !orgId });

  const [historyPage, setHistoryPage] = useState(0);
  const [historySize, setHistorySize] = useState(PAGE_SIZE);
  const history = useFetchOrganizationBillingHistoryQuery(
    { organizationId, page: historyPage, size: historySize, status: 'PAID' },
    { skip: !orgId },
  );

  const [openInvoice, setOpenInvoice] = useState<OrganizationBillingSummary | null>(null);
  const { adminDeliveryColumns, historyColumns } = useBillingColumns(setOpenInvoice);
  const [markBillingAsPaid, { isLoading: marking }] = useMarkBillingAsPaidMutation();

  const markPaid = async () => {
    if (!currentDue) return;
    try {
      await markBillingAsPaid({ organizationId: currentDue.organizationId, billingId: currentDue.id }).unwrap();
      toast.success(t('billing.markPaidSuccess'));
      billings.refetch();
      history.refetch();
    } catch (error) {
      toast.error((error as { data?: { message?: string } })?.data?.message || t('billing.markPaidError'));
    }
  };

  if (orgQuery.isLoading) return <DetailState loading message={t('billing.title')} />;
  if (!organization) return <DetailState message={t('billing.businessNotFound')} action={<Button route="/billing">{t('billing.backToBilling')}</Button>} />;

  const plan = organization.businessPlan?.name || t('billing.noPlan');
  const period = (organization.businessPlan?.billingPeriod || organization.billingPeriod || '').toLowerCase();

  return (
    <InternalPage>
      <PageHeader
        title={organization.name}
        breadcrumbs={[{ label: t('billing.title'), to: '/billing' }]}
        status={currentDue ? <StatusBadge status={currentDue.status} /> : <StatusBadge status="PAID" label={t('billing.paidUp')} />}
        facts={t('billing.planFacts', { plan, period: period || '—' })}
        actions={
          <>
            <Button route={`/billing/${organizationId}/report`}>{t('billing.report')}</Button>
            {currentDue ? (
              <Button type="button" primary isLoading={marking} onClick={markPaid}>
                {t('billing.markPaid')}
              </Button>
            ) : null}
          </>
        }
      />

      <PageTabs
        label={t('billing.title')}
        tabs={[
          { label: t('billing.currentInvoice'), to: `/billing/${organizationId}`, current: view === 'invoice' },
          { label: t('billing.deliveries'), to: `/billing/${organizationId}?view=deliveries`, current: view === 'deliveries' },
          { label: t('billing.paymentHistory'), to: `/billing/${organizationId}?view=history`, current: view === 'history' },
        ]}
      />
      {view === 'invoice' ? (
      <Section>
        {currentDue ? (
          <InvoiceSummary
            facts={[
              { label: t('billing.amountDueNow'), value: formatCurrency(amount, currency) },
              { label: t('billing.outstanding'), value: formatCurrency(outstanding, currency) },
              { label: t('billing.invoice'), value: resolveInvoiceIdentifier(currentDue) },
              {
                label: t('billing.period'),
                value: formatBillingPeriodRange(breakdownData?.periodStart || currentDue.periodStart, breakdownData?.periodEnd || currentDue.periodEnd, t),
              },
              { label: t('billing.deliveriesSoFar'), value: String(breakdownData?.totalOrders || currentDue.totalOrders || 0) },
            ]}
            breakdown={breakdownData?.breakdown || estimateData?.breakdown}
            currency={currency}
            isLoading={breakdown.isFetching}
            errorMessage={breakdown.error ? t('billing.breakdownError') : undefined}
            note={estimateData?.note}
          />
        ) : (
          <p className="text-sm text-(--muted)">{t('billing.noUnpaidBusiness')}</p>
        )}
      </Section>
      ) : null}
      {view === 'deliveries' ? (
      <section className="flex flex-col gap-2">
        <p className="text-sm text-(--muted)">{t('billing.operationalFees')}</p>
        <Table
          columns={adminDeliveryColumns}
          data={rowsOf<Order>(orders.data)}
          page={ordersPage}
          size={ordersSize}
          setPage={setOrdersPage}
          setSize={(next) => {
            setOrdersSize(next);
            setOrdersPage(0);
          }}
          totalCount={totalCountOf(orders.data)}
          totalPages={totalPagesOf(orders.data)}
          isLoading={orders.isFetching}
          noDataMessage={t('billing.noBusinessDeliveries')}
        />
      </section>
      ) : null}
      {view === 'history' ? (
      <section className="flex flex-col gap-2">
        <Table
          columns={historyColumns}
          data={rowsOf<OrganizationBillingSummary>(history.data)}
          page={historyPage}
          size={historySize}
          setPage={setHistoryPage}
          setSize={(next) => {
            setHistorySize(next);
            setHistoryPage(0);
          }}
          totalCount={totalCountOf(history.data)}
          totalPages={totalPagesOf(history.data)}
          isLoading={history.isFetching}
          noDataMessage={t('billing.noBusinessHistory')}
        />
      </section>
      ) : null}

      <InvoiceDetailsModal billing={openInvoice} scope="admin" onClose={() => setOpenInvoice(null)} />
    </InternalPage>
  );
};

export default AdminBusinessBillingPage;
