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

  return (
    <div className="overflow-x-auto rounded-(--radius-card) border border-(--line)">
      <table className="min-w-full text-sm">
        <thead>
          <tr className="border-b border-(--line) text-left text-xs text-(--muted)">
            <th className="px-3 py-2 font-normal">{t('billing.tier')}</th>
            <th className="px-3 py-2 font-normal">{t('billing.type')}</th>
            <th className="px-3 py-2 text-right font-normal">{t('billing.deliveries')}</th>
            <th className="px-3 py-2 text-right font-normal">{t('billing.unitPrice')}</th>
            <th className="px-3 py-2 text-right font-normal">{t('billing.subtotal')}</th>
          </tr>
        </thead>
        <tbody>
          {breakdown.map((row, index) => (
            <tr key={`${row.tierLabel}-${index}`} className="border-b border-(--line) last:border-b-0">
              <td className="px-3 py-2">{row.tierLabel}</td>
              <td className="px-3 py-2 text-(--muted)">{getBreakdownTypeLabel(row.type, t)}</td>
              <td className="px-3 py-2 text-right tabular">{row.quantity}</td>
              <td className="px-3 py-2 text-right tabular">{formatCurrency(row.unitPrice, currency)}</td>
              <td className="px-3 py-2 text-right tabular">{formatCurrency(row.subtotal, currency)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default BreakdownTable;
