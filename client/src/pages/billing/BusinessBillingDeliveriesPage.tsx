import Table from '@/components/table/Table';
import { InternalPage } from '@/components/layout/InternalPage';
import { useDocumentTitle } from '@/hooks/common/useDocumentTitle';
import { useI18n } from '@/i18n/i18n';
import type { Order } from '@/types/order.type';
import { formatBillingPeriodRange } from './billing.utils';
import BusinessBillingHeader from './components/BusinessBillingHeader';
import { useBillingColumns } from './components/useBillingColumns';
import { useMyBilling } from './useMyBilling';

/** Every delivery counted in the bill that is running now. */
const BusinessBillingDeliveriesPage = () => {
  const { t } = useI18n();
  useDocumentTitle(t('billing.tabs.deliveries'));
  const billing = useMyBilling();
  const { deliveryColumns } = useBillingColumns();
  const orders = (billing.currentDue?.orders || []) as Order[];
  const period = formatBillingPeriodRange(billing.periodStart, billing.periodEnd, t);

  return (
    <InternalPage>
      <BusinessBillingHeader facts={period ? t('billing.deliveriesInPeriod', { period }) : null} />
      <Table
        columns={deliveryColumns}
        data={orders}
        size={10}
        totalCount={orders.length}
        totalPages={Math.max(1, Math.ceil(orders.length / 10))}
        isLoading={billing.isLoading}
        noDataMessage={t('billing.noCurrentDeliveries')}
      />
      <p className="text-xs text-(--muted)">{t('billing.operationalFees')}</p>
    </InternalPage>
  );
};

export default BusinessBillingDeliveriesPage;
