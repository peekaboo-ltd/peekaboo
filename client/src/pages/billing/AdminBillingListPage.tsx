import { useMemo, useState } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { Link, useNavigate } from 'react-router-dom';
import { useFetchAllBillingsQuery, useFetchOrganizationsQuery } from '@/api/queries/organization.queries';
import Input from '@/components/inputs/Input';
import { StatusBadge } from '@/components/inputs/StatusBadge';
import { InternalPage, PageHeader, StatStrip } from '@/components/layout/InternalPage';
import Table from '@/components/table/Table';
import { useDocumentTitle } from '@/hooks/common/useDocumentTitle';
import { useI18n } from '@/i18n/i18n';
import type { Organization, OrganizationBillingSummary } from '@/types/organization.type';
import { formatCurrency } from '@/utils/strings.util';
import {
  formatBillingPeriodRange,
  isBillingPaymentRequired,
  outstandingTotal,
  pickCurrentDue,
  resolveBillingCurrency,
  rowsOf,
} from './billing.utils';

interface BusinessBillingRow {
  organization: Organization;
  currentDue?: OrganizationBillingSummary;
  outstanding: number;
}

/** Every business with what it owes now; a row opens its billing. */
const AdminBillingListPage = () => {
  const { t } = useI18n();
  useDocumentTitle(t('billing.docTitle'));
  const navigate = useNavigate();
  const [search, setSearch] = useState('');

  const organizations = useFetchOrganizationsQuery({ page: 0, size: 100 });
  const billings = useFetchAllBillingsQuery({ page: 0, size: 500 });

  const rows = useMemo<BusinessBillingRow[]>(() => {
    const all = rowsOf<OrganizationBillingSummary>(billings.data);
    return rowsOf<Organization>(organizations.data)
      .map((organization) => {
        const own = all.filter((row) => row.organizationId === organization.id);
        return { organization, currentDue: pickCurrentDue(own, false), outstanding: outstandingTotal(own) };
      })
      .sort((a, b) => b.outstanding - a.outstanding || a.organization.name.localeCompare(b.organization.name));
  }, [billings.data, organizations.data]);

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    return term ? rows.filter((row) => row.organization.name.toLowerCase().includes(term)) : rows;
  }, [rows, search]);

  const totalOutstanding = rows.reduce((sum, row) => sum + row.outstanding, 0);
  const dueNow = rows.filter((row) => isBillingPaymentRequired(row.currentDue)).length;

  const columns = useMemo<ColumnDef<BusinessBillingRow>[]>(
    () => [
      {
        header: t('billing.business'),
        id: 'business',
        cell: ({ row }) => (
          <Link to={`/billing/${row.original.organization.id}`} className="hover:underline">
            {row.original.organization.name}
          </Link>
        ),
      },
      {
        header: t('billing.plan'),
        id: 'plan',
        cell: ({ row }) => row.original.organization.businessPlan?.name || <span className="text-(--muted)">{t('billing.noPlan')}</span>,
      },
      {
        header: t('billing.period'),
        id: 'period',
        cell: ({ row }) => formatBillingPeriodRange(row.original.currentDue?.periodStart, row.original.currentDue?.periodEnd, t) || '—',
      },
      { header: t('billing.deliveries'), id: 'deliveries', cell: ({ row }) => row.original.currentDue?.totalOrders ?? 0 },
      {
        header: t('billing.amountDue'),
        id: 'outstanding',
        cell: ({ row }) =>
          formatCurrency(row.original.outstanding, resolveBillingCurrency(row.original.currentDue?.currency, row.original.organization.businessPlan?.currency)),
      },
      {
        header: t('common.status'),
        id: 'status',
        cell: ({ row }) =>
          row.original.currentDue ? (
            <StatusBadge status={row.original.currentDue.status} />
          ) : (
            <StatusBadge status="PAID" label={t('billing.paidUp')} />
          ),
      },
    ],
    [t],
  );

  return (
    <InternalPage>
      <PageHeader title={t('billing.title')} />
      <StatStrip tone="money"
        loading={organizations.isLoading || billings.isLoading}
        items={[
          { label: t('billing.businesses'), value: rows.length },
          { label: t('billing.outstandingTotal'), value: formatCurrency(totalOutstanding, 'RWF') },
          { label: t('billing.dueNow'), value: dueNow },
        ]}
      />
      <div className="max-w-sm">
        <Input
          placeholder={t('billing.searchBusinesses')}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>
      <Table
        columns={columns}
        data={visible}
        size={20}
        totalCount={visible.length}
        totalPages={Math.max(1, Math.ceil(visible.length / 20))}
        isLoading={organizations.isLoading || billings.isLoading}
        rowClickHandler={(row) => navigate(`/billing/${row.organization.id}`)}
        noDataMessage={t('billing.noBusinesses')}
      />
    </InternalPage>
  );
};

export default AdminBillingListPage;
