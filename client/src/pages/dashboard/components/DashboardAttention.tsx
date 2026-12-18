import { Link } from 'react-router-dom';
import { Section } from '@/components/layout/InternalPage';
import { StatusBadge } from '@/components/inputs/StatusBadge';
import type { RecentActivity } from '@/types/dashboard.type';
import { getActivityLink } from '@/utils/dashboard.util';
import { formatRelativeTime } from '@/utils/time.util';
import { useI18n } from '@/i18n/i18n';

interface DashboardAttentionProps {
  items: RecentActivity[];
  /** Where "view all" goes: orders for most roles, assignments for riders. */
  viewAll: { to: string; label: string };
}

/** Recent records that are still open. Each row opens the record. */
const DashboardAttention = ({ items, viewAll }: DashboardAttentionProps) => {
  const { t, language } = useI18n();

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
                <span className="min-w-0 truncate text-sm">{item.title}</span>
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
