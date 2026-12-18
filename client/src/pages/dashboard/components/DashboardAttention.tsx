import { Link } from 'react-router-dom';
import { Section } from '@/components/layout/InternalPage';
import { StatusBadge } from '@/components/inputs/StatusBadge';
import type { RecentActivity } from '@/types/dashboard.type';
import { getActivityLink } from '@/utils/dashboard.util';
import { formatRelativeTime } from '@/utils/time.util';
import { formatCurrency } from '@/utils/strings.util';
import { useI18n } from '@/i18n/i18n';

/** "7500 RWF" -> "RWF 7,500". The server sends payments as amount and currency. */
const AMOUNT = /^\s*([\d.,]+)\s+([A-Z]{3})\s*$/;

interface DashboardAttentionProps {
  items: RecentActivity[];
  /** Where "view all" goes: orders for most roles, assignments for riders. */
  viewAll: { to: string; label: string };
}

/** Recent records that are still open. Each row opens the record. */
const DashboardAttention = ({ items, viewAll }: DashboardAttentionProps) => {
  const { t, language } = useI18n();

  // Payment titles from the server carry an internal ID nobody can read, so
  // a payment is named by its amount instead.
  const titleOf = (item: RecentActivity) => {
    if (item.type !== 'payment') return item.title;
    const match = AMOUNT.exec(item.description ?? '');
    return match
      ? t('dashboard.attention.payment', { amount: formatCurrency(match[1].replace(/,/g, ''), match[2]) })
      : t('dashboard.attention.paymentPlain');
  };

  return (
    <Section
      title={t('dashboard.attention.title')}
      actions={
        <Link to={viewAll.to} className="text-sm text-(--muted) hover:text-(--ink) hover:underline">
          {viewAll.label}
        </Link>
      }
      flush
    >
      {items.length ? (
        <ul className="divide-y divide-(--line) border-t border-(--line)">
          {items.map((item) => (
            <li key={`${item.type}-${item.id}`}>
              <Link
                to={getActivityLink(item)}
                className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 px-4 py-2.5 transition-colors duration-200 hover:bg-(--surface) sm:grid-cols-[minmax(0,1fr)_auto_5rem]"
              >
                <span className="min-w-0 truncate text-sm">{titleOf(item)}</span>
                <StatusBadge status={item.status} />
                <span className="col-span-2 text-xs text-(--muted) sm:col-span-1 sm:text-right">
                  {formatRelativeTime(item.timestamp, language)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="border-t border-(--line) px-4 py-6 text-sm text-(--muted)">{t('dashboard.attention.empty')}</p>
      )}
    </Section>
  );
};

export default DashboardAttention;
