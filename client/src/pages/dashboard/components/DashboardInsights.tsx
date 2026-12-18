import { cn } from '@/lib/utils';
import { getStatusTone, STATUS_TONE_FILL, statusLabel } from '@/components/inputs/statusTone';
import { Link } from 'react-router-dom';
import { Section } from '@/components/layout/InternalPage';
import { useI18n } from '@/i18n/i18n';
import type { DashboardInsights as Insights, InsightGroup, StatusShare } from '@/utils/dashboard.util';

/**
 * Where work stands, as one bar per status. A bar list rather than a donut:
 * the labels stay readable, the counts line up, and length is easier to
 * compare than angle.
 */
const StatusBreakdown = ({ title, items, to }: { title: string; items: StatusShare[]; to: string }) => {
  const { t } = useI18n();
  const max = Math.max(...items.map((item) => item.percent), 0);

  return (
    <Section title={title}>
      {items.length ? (
        <ul className="flex flex-col gap-3">
          {items.map((item) => (
            <li key={item.status}>
              <Link
                to={`${to}?status=${item.status}`}
                className="group block rounded-(--radius-control) outline-none focus-visible:shadow-[var(--paper)_0_0_0_2px_inset,var(--ink)_0_0_0_2px]"
                aria-label={`${statusLabel(t, item.status)}: ${t('dashboard.insights.share', {
                  count: item.count,
                  percent: `${Math.round(item.percent)}%`,
                })}`}
              >
                <span className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="truncate group-hover:underline">{statusLabel(t, item.status)}</span>
                  <span className="shrink-0 tabular">
                    {item.count.toLocaleString()}
                    <span className="ml-2 inline-block w-9 text-right text-xs text-(--muted)">
                      {Math.round(item.percent)}%
                    </span>
                  </span>
                </span>
                <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-(--surface)" aria-hidden>
                  <span
                    className={cn('block h-full rounded-full', STATUS_TONE_FILL[getStatusTone(item.status)])}
                    style={{ width: `${max ? (item.percent / max) * 100 : 0}%` }}
                  />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-(--muted)">{t('dashboard.insights.empty')}</p>
      )}
    </Section>
  );
};

/** A titled list of figures, label on the left and value on the right. */
const FigureGroup = ({ group }: { group: InsightGroup }) => (
  <Section title={group.title}>
    <dl className="divide-y divide-(--line)">
      {group.items.map((item) => (
        <div key={item.label} className="flex items-baseline justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
          <dt className="min-w-0 truncate text-sm text-(--muted)">{item.label}</dt>
          <dd className="shrink-0 text-sm tabular">
            {item.to ? (
              <Link to={item.to} className="hover:underline">
                {item.value}
              </Link>
            ) : (
              item.value
            )}
          </dd>
        </div>
      ))}
    </dl>
  </Section>
);

const DashboardInsights = ({ insights }: { insights: Insights }) => {
  if (!insights.breakdown && !insights.groups.length) return null;

  return (
    <section className="grid grid-cols-1 items-start gap-5 md:grid-cols-2 xl:grid-cols-3">
      {insights.breakdown ? (
        <StatusBreakdown
          title={insights.breakdown.title}
          items={insights.breakdown.items}
          to={insights.breakdown.to}
        />
      ) : null}
      {insights.groups.map((group) => (
        <FigureGroup key={group.title} group={group} />
      ))}
    </section>
  );
};

export default DashboardInsights;
