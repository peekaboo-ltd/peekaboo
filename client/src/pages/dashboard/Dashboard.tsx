import { useEffect, useMemo, useState } from 'react';
import {
  useGetDashboardMetricsQuery,
  useGetSummaryChartDataQuery,
} from '@/api/queries/dashboard.queries';
import { RoleTypes } from '@/types/auth.type';
import type { ChartDataPoint } from '@/types/dashboard.type';
import {
  getAttentionItems,
  getDashboardInsights,
  getDashboardStats,
  getMetricOptionsForRole,
} from '@/utils/dashboard.util';
import { PageHeader, StatStrip } from '@/components/layout/InternalPage';
import Select from '@/components/inputs/Select';
import DashboardInsights from './components/DashboardInsights';
import DashboardChart from './components/DashboardChart';
import DashboardAttention from './components/DashboardAttention';
import DashboardLoading from './components/DashboardLoading';
import DashboardError from './components/DashboardError';
import { useDocumentTitle } from '@/hooks/common/useDocumentTitle';
import { useI18n } from '@/i18n/i18n';

type Range = '7d' | '30d' | '90d';
const RANGE_DAYS: Record<Range, number> = { '7d': 7, '30d': 30, '90d': 90 };

const toDateParam = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

const normalizeChartData = (
  payload?: Array<{ label?: string; name?: string; value?: number | string }>,
): ChartDataPoint[] =>
  (payload ?? [])
    .map((point, index) => {
      const value = Number(point.value ?? 0);
      return { name: point.label ?? point.name ?? `P${index + 1}`, value: Number.isFinite(value) ? value : 0 };
    })
    .filter((point) => point.name);

/**
 * What a signed-in user checks first: a few numbers, how one of them moved over
 * the period, and the open records that may need a hand. One period control
 * drives all three.
 */
const Dashboard = () => {
  const { t } = useI18n();
  useDocumentTitle(t('nav.dashboard'));

  const [range, setRange] = useState<Range>('30d');
  const [metric, setMetric] = useState('ORDERS');

  const dateRange = useMemo(() => {
    const end = new Date();
    const start = new Date();
    start.setDate(start.getDate() - RANGE_DAYS[range]);
    return { startDate: toDateParam(start), endDate: toDateParam(end) };
  }, [range]);

  const { data, isLoading, isFetching, error, refetch } = useGetDashboardMetricsQuery(dateRange);
  const role = data?.data?.role as RoleTypes | undefined;
  const metrics = data?.data?.metrics;

  // Riders only have a deliveries series; everyone else starts on orders.
  useEffect(() => {
    if (!role) return;
    const options = getMetricOptionsForRole(role);
    if (!options.includes(metric)) setMetric(options[0]);
  }, [metric, role]);

  const { data: chartResponse, isFetching: chartLoading } = useGetSummaryChartDataQuery(
    { metric, period: range, ...dateRange },
    { skip: !role },
  );

  const stats = useMemo(() => getDashboardStats(role, metrics, t), [metrics, role, t]);
  const attention = useMemo(() => getAttentionItems(metrics), [metrics]);
  const insights = useMemo(() => getDashboardInsights(role, metrics, t), [metrics, role, t]);
  const chartData = useMemo(
    () => normalizeChartData((chartResponse as { data?: Array<{ label: string; value: number }> })?.data),
    [chartResponse],
  );

  if (isLoading) return <DashboardLoading />;
  if (error) return <DashboardError onRetry={refetch} />;

  const viewAll =
    role === RoleTypes.RIDER
      ? { to: '/assignments', label: t('dashboard.attention.viewAssignments') }
      : { to: '/orders', label: t('dashboard.attention.viewOrders') };

  return (
    <main className="flex w-full flex-col gap-5">
      <PageHeader
        title={t('nav.dashboard')}
        actions={
          <Select
            value={range}
            onChange={(value) => setRange(value as Range)}
            options={(['7d', '30d', '90d'] as const).map((key) => ({
              label: t(`dashboard.range.${key}`),
              value: key,
            }))}
            className="w-[160px]"
          />
        }
      />

      {stats.length ? <StatStrip items={stats} loading={isFetching} /> : null}

      <section className="grid grid-cols-1 items-start gap-5 xl:grid-cols-12">
        <div className="min-w-0 xl:col-span-8">
          <DashboardChart
            metric={metric}
            onMetricChange={setMetric}
            data={chartData}
            role={role}
            isLoading={chartLoading}
          />
        </div>
        <div className="min-w-0 xl:col-span-4">
          <DashboardAttention items={attention} viewAll={viewAll} />
        </div>
      </section>

      <DashboardInsights insights={insights} />
    </main>
  );
};

export default Dashboard;
