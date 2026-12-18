import SeriesChart from '@/components/charts/SeriesChart';
import Select from '@/components/inputs/Select';
import { Section } from '@/components/layout/InternalPage';
import { Spinner } from '@/components/ui/spinner';
import type { RoleTypes } from '@/types/auth.type';
import { getMetricOptionsForRole } from '@/utils/dashboard.util';
import { useI18n } from '@/i18n/i18n';

const METRIC_LABEL_KEYS: Record<string, string> = {
  ORDERS: 'dashboard.action.orders',
  REVENUE: 'dashboard.metric.totalRevenue',
  ACTIVE_USERS: 'dashboard.metric.activeUsers',
  DELIVERIES: 'dashboard.metric.deliveries',
};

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
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-(--paper)/70">
            <Spinner />
          </div>
        ) : null}
        {data.length ? (
          <SeriesChart data={data} kind="area" series={1} height={224} ariaLabel={label(metric)} />
        ) : (
          <p className="flex h-full items-center justify-center text-sm text-(--muted)">{t('dashboard.noData')}</p>
        )}
      </div>
    </Section>
  );
};

export default DashboardChart;
