import { useMemo } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { Link } from 'react-router-dom';
import { StatusBadge } from '@/components/inputs/StatusBadge';
import { useI18n } from '@/i18n/i18n';
import type { Order } from '@/types/order.type';
import type { OrganizationBillingSummary } from '@/types/organization.type';
import { formatCurrency, formatDate } from '@/utils/strings.util';
import { resolveAssignmentLabel, resolveBillingCurrency, resolveInvoiceIdentifier } from '../billing.utils';

/** Columns shared by every billing table. */
export const useBillingColumns = (onViewInvoice?: (billing: OrganizationBillingSummary) => void) => {
  const { t } = useI18n();

  const deliveryColumns = useMemo<ColumnDef<Order>[]>(
    () => [
      {
        header: t('common.referenceId'),
        accessorKey: 'referenceId',
        cell: ({ row }) => (
          <Link to={`/orders/${row.original.id}`} className="hover:underline">
            {row.original.referenceId || row.original.id}
          </Link>
        ),
      },
      { header: t('common.status'), accessorKey: 'status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
      {
        header: t('billing.recipientNumber'),
        id: 'recipientNumber',
        cell: ({ row }) => row.original.recipientPhoneNumber || row.original.recipient?.phoneNumber || '—',
      },
      {
        header: t('billing.senderNumber'),
        id: 'senderNumber',
        cell: ({ row }) => row.original.sender?.phoneNumber || row.original.senderPhoneNumber || '—',
      },
      {
        header: t('common.fee'),
        accessorKey: 'finalFee',
        cell: ({ row }) => formatCurrency(row.original.finalFee || row.original.initialFee || 0, 'RWF'),
      },
      {
        header: t('billing.createdAt'),
        accessorKey: 'createdAt',
        cell: ({ row }) => formatDate(row.original.createdAt, 'D MMM YYYY, HH:mm'),
      },
    ],
    [t],
  );

  /** Operators also see who delivered and who placed the order. */
  const adminDeliveryColumns = useMemo<ColumnDef<Order>[]>(
    () => [
      ...deliveryColumns.slice(0, 4),
      { header: t('billing.assignedRider'), id: 'assignedRider', cell: ({ row }) => resolveAssignmentLabel(row.original, t) },
      ...deliveryColumns.slice(4, 5),
      {
        header: t('common.createdBy'),
        id: 'createdBy',
        cell: ({ row }) => row.original.createdBy?.name || row.original.createdBy?.phoneNumber || '—',
      },
      ...deliveryColumns.slice(5),
    ],
    [deliveryColumns, t],
  );

  const historyColumns = useMemo<ColumnDef<OrganizationBillingSummary>[]>(
    () => [
      { header: t('billing.invoice'), accessorKey: 'invoiceNumber', cell: ({ row }) => resolveInvoiceIdentifier(row.original) },
      {
        header: t('billing.paidDate'),
        id: 'paidDate',
        cell: ({ row }) => formatDate(row.original.paidAt || row.original.updatedAt, 'D MMM YYYY'),
      },
      { header: t('billing.deliveries'), accessorKey: 'totalOrders' },
      {
        header: t('billing.amount'),
        id: 'amount',
        cell: ({ row }) =>
          formatCurrency(row.original.totalAmount, resolveBillingCurrency(row.original.currency, row.original.businessPlan?.currency)),
      },
      { header: t('common.status'), accessorKey: 'status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
      ...(onViewInvoice
        ? [
            {
              header: '',
              id: 'action',
              cell: ({ row }: { row: { original: OrganizationBillingSummary } }) => (
                <button
                  type="button"
                  className="cursor-pointer text-sm underline underline-offset-2"
                  onClick={() => onViewInvoice(row.original)}
                >
                  {t('billing.viewInvoice')}
                </button>
              ),
            } as ColumnDef<OrganizationBillingSummary>,
          ]
        : []),
    ],
    [onViewInvoice, t],
  );

  return { deliveryColumns, adminDeliveryColumns, historyColumns };
};
