import SeriesChart from '@/components/charts/SeriesChart';
import type { AreaTone } from '@/lib/areaTone';
import { Skeleton } from '@/components/ui/skeleton';
import Select from '@/components/inputs/Select';
import { Section } from '@/components/layout/InternalPage';
import type { RoleTypes } from '@/types/auth.type';
import { getMetricOptionsForRole } from '@/utils/dashboard.util';
import { useI18n } from '@/i18n/i18n';

const METRIC_LABEL_KEYS: Record<string, string> = {
  ORDERS: 'dashboard.action.orders',
  REVENUE: 'dashboard.metric.totalRevenue',
  ACTIVE_USERS: 'dashboard.metric.activeUsers',
  DELIVERIES: 'dashboard.metric.deliveries',
};

/** The area each metric belongs to, which colours its chart. */
const METRIC_TONES: Record<string, AreaTone> = {
  ORDERS: 'send',
  REVENUE: 'money',
  ACTIVE_USERS: 'ride',
  DELIVERIES: 'ride',
};

const compactFormat = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });
const compact = (value: number) => compactFormat.format(value);

interface DashboardChartProps {
  metric: string;
  onMetricChange: (value: string) => void;
  data: Array<{ name: string; value: number }>;
  role?: RoleTypes;
  isLoading?: boolean;
}

/** One series over the selected period. The metric picker only appears when
 *  there is more than one thing to chart. */
const DashboardChart = ({ metric, onMetricChange, data, role, isLoading }: DashboardChartProps) => {
  const { t } = useI18n();
  const options = getMetricOptionsForRole(role);
  const label = (value: string) => t(METRIC_LABEL_KEYS[value] ?? value);

  return (
    <Section
      title={label(metric)}
      actions={
        options.length > 1 ? (
          <Select
            value={metric}
            onChange={onMetricChange}
            options={options.map((option) => ({ label: label(option), value: option }))}
            className="w-[150px]"
          />
        ) : null
      }
    >
      <div className="relative h-56">
        {isLoading ? (
          <Skeleton className="absolute inset-0 z-10 h-full w-full" />
        ) : null}
        {data.length ? (
          <SeriesChart
            data={data}
            kind="area"
            series={1}
            height={224}
            ariaLabel={label(metric)}
            formatValue={metric === 'REVENUE' ? compact : undefined}
            tone={METRIC_TONES[metric]}
          />
        ) : (
          <p className="flex h-full items-center justify-center text-sm text-(--muted)">{t('dashboard.noData')}</p>
        )}
      </div>
    </Section>
  );
};

export default DashboardChart;
