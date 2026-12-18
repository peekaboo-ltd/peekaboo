import { useId } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ChartDataPoint } from '@/types/dashboard.type';
import { useI18n } from '@/i18n/i18n';
import { CHART_SERIES, type ChartSeriesIndex } from './chart.tokens';

export type SeriesChartKind = 'line' | 'bar' | 'area';

interface SeriesChartProps {
  data: ChartDataPoint[];
  /** Screen-reader description. Required — the marks carry no text of their own. */
  ariaLabel: string;
  kind?: SeriesChartKind;
  series?: ChartSeriesIndex;
  height?: number;
  className?: string;
  /** Formats values on the axis and in the tooltip, e.g. currency. */
  formatValue?: (value: number) => string;
}

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

/**
 * The one cartesian chart. Line, bar, and area differ by a single mark, so
 * they are a prop rather than three near-identical files. Lines use a
 * monotone curve: it reads as a trend without overshooting below zero or
 * past a peak the way a plain spline would.
 */
const SeriesChart = ({
  data,
  ariaLabel,
  kind = 'line',
  series = 1,
  height = 220,
  className,
  formatValue = (value) => value.toLocaleString(),
}: SeriesChartProps) => {
  const { language } = useI18n();
  const gradientId = useId();
  const stroke = CHART_SERIES[series];

  const formatLabel = (name: string) => {
    if (!ISO_DAY.test(name)) return name;
    const date = new Date(`${name}T00:00:00`);
    return date.toLocaleDateString(language, { day: 'numeric', month: 'short' });
  };

  const axes = (
    <>
      <CartesianGrid vertical={false} stroke="var(--line)" />
      <XAxis
        dataKey="name"
        tickFormatter={formatLabel}
        tickLine={false}
        axisLine={{ stroke: 'var(--line)' }}
        tick={{ fill: 'var(--muted)', fontSize: 12 }}
        minTickGap={24}
        tickMargin={8}
      />
      <YAxis
        allowDecimals={false}
        tickFormatter={formatValue}
        tickLine={false}
        axisLine={false}
        tick={{ fill: 'var(--muted)', fontSize: 12 }}
        width={44}
      />
      <Tooltip
        cursor={kind === 'bar' ? { fill: 'var(--surface)' } : { stroke: 'var(--line)' }}
        labelFormatter={(label) => formatLabel(String(label))}
        formatter={(value) => [formatValue(Number(value)), ariaLabel]}
        contentStyle={{
          background: 'var(--paper)',
          border: '1px solid var(--line)',
          borderRadius: 8,
          fontSize: 12,
          boxShadow: 'none',
        }}
        labelStyle={{ color: 'var(--muted)', marginBottom: 2 }}
        itemStyle={{ color: 'var(--ink)', padding: 0 }}
      />
    </>
  );

  const margin = { top: 8, right: 8, bottom: 0, left: 0 };

  return (
    <div role="img" aria-label={ariaLabel} className={className} style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        {kind === 'bar' ? (
          <BarChart data={data} margin={margin}>
            {axes}
            <Bar dataKey="value" fill={stroke} radius={[4, 4, 0, 0]} maxBarSize={32} />
          </BarChart>
        ) : kind === 'area' ? (
          <AreaChart data={data} margin={margin}>
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={stroke} stopOpacity={0.18} />
                <stop offset="100%" stopColor={stroke} stopOpacity={0} />
              </linearGradient>
            </defs>
            {axes}
            <Area
              type="monotone"
              dataKey="value"
              stroke={stroke}
              strokeWidth={2}
              fill={`url(#${gradientId})`}
              dot={false}
              activeDot={{ r: 4, strokeWidth: 0, fill: stroke }}
            />
          </AreaChart>
        ) : (
          <LineChart data={data} margin={margin}>
            {axes}
            <Line
              type="monotone"
              dataKey="value"
              stroke={stroke}
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4, strokeWidth: 0, fill: stroke }}
            />
          </LineChart>
        )}
      </ResponsiveContainer>
    </div>
  );
};

export default SeriesChart;
