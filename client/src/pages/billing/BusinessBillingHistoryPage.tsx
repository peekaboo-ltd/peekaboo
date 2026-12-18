import { useState } from 'react';
import { useFetchMyBillingHistoryQuery } from '@/api/queries/organization.queries';
import Table from '@/components/table/Table';
import { InternalPage } from '@/components/layout/InternalPage';
import { useDocumentTitle } from '@/hooks/common/useDocumentTitle';
import { useI18n } from '@/i18n/i18n';
import type { OrganizationBillingSummary } from '@/types/organization.type';
import { PAGE_SIZE, rowsOf, totalCountOf, totalPagesOf } from './billing.utils';
import BusinessBillingHeader from './components/BusinessBillingHeader';
import InvoiceDetailsModal from './components/InvoiceDetailsModal';
import { useBillingColumns } from './components/useBillingColumns';

/** Bills the business has paid; each opens to its breakdown and deliveries. */
const BusinessBillingHistoryPage = () => {
  const { t } = useI18n();
  useDocumentTitle(t('billing.tabs.history'));
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(PAGE_SIZE);
  const [open, setOpen] = useState<OrganizationBillingSummary | null>(null);
  const { historyColumns } = useBillingColumns(setOpen);
  const { data, isFetching } = useFetchMyBillingHistoryQuery({ page, size, status: 'PAID' });

  return (
    <InternalPage>
      <BusinessBillingHeader />
      <Table
        columns={historyColumns}
        data={rowsOf<OrganizationBillingSummary>(data)}
        page={page}
        size={size}
        setPage={setPage}
        setSize={(next) => {
          setSize(next);
          setPage(0);
        }}
        totalCount={totalCountOf(data)}
        totalPages={totalPagesOf(data)}
        isLoading={isFetching}
        noDataMessage={t('billing.noHistory')}
      />
      <InvoiceDetailsModal billing={open} scope="business" onClose={() => setOpen(null)} />
    </InternalPage>
  );
};

export default BusinessBillingHistoryPage;
