import type { ColumnDef } from '@tanstack/react-table';
import Table from '@/components/table/Table';
import { useI18n } from '@/i18n/i18n';
import { TableSkeleton } from '@/components/skeletons';
import type { TierBreakdown } from '@/types/organization.type';
import { formatCurrency } from '@/utils/strings.util';
import { getBreakdownTypeLabel } from '../billing.utils';

/** How a bill's total is built up, tier by tier. */
const BreakdownTable = ({
  breakdown,
  currency,
  isLoading,
  errorMessage,
}: {
  breakdown?: TierBreakdown[];
  currency: string;
  isLoading?: boolean;
  errorMessage?: string;
}) => {
  const { t } = useI18n();

  if (isLoading) return <TableSkeleton rows={3} columns={5} />;
  if (errorMessage) return <p className="text-sm text-(--danger)">{errorMessage}</p>;
  if (!breakdown?.length) return <p className="text-sm text-(--muted)">{t('billing.breakdownEmpty')}</p>;

  const columns: ColumnDef<TierBreakdown>[] = [
    { id: 'tier', header: t('billing.tier'), cell: ({ row }) => row.original.tierLabel },
    {
      id: 'type',
      header: t('billing.type'),
      cell: ({ row }) => <span className="text-(--muted)">{getBreakdownTypeLabel(row.original.type, t)}</span>,
    },
    { id: 'quantity', header: t('billing.deliveries'), meta: { align: 'right' }, cell: ({ row }) => row.original.quantity },
    {
      id: 'unitPrice',
      header: t('billing.unitPrice'),
      meta: { align: 'right' },
      cell: ({ row }) => formatCurrency(row.original.unitPrice, currency),
    },
    {
      id: 'subtotal',
      header: t('billing.subtotal'),
      meta: { align: 'right' },
      cell: ({ row }) => formatCurrency(row.original.subtotal, currency),
    },
  ];

  return <Table columns={columns} data={breakdown} showPagination={false} size={breakdown.length} />;
};

export default BreakdownTable;
