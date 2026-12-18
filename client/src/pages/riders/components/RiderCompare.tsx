import { useMemo, useState } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import Select from '@/components/inputs/Select';
import Table from '@/components/table/Table';
import { Section } from '@/components/layout/InternalPage';
import { useI18n } from '@/i18n/i18n';
import type { RiderPerformanceItem } from '@/types/user.type';
import { formatCurrency, formatNumbers } from '@/utils/strings.util';

type MetricKey = 'rank' | 'totalDeliveries' | 'totalEarnings' | 'canceled' | 'failed' | 'activeDays' | 'activeHours';

const METRICS: { key: MetricKey; labelKey: string; higherIsBetter: boolean; pick: (rider: RiderPerformanceItem) => number }[] = [
  { key: 'rank', labelKey: 'riderManagement.rank', higherIsBetter: false, pick: (r) => r.rank },
  { key: 'totalDeliveries', labelKey: 'riderManagement.totalDeliveries', higherIsBetter: true, pick: (r) => r.totalDeliveriesCompleted },
  { key: 'totalEarnings', labelKey: 'riderManagement.totalEarnings', higherIsBetter: true, pick: (r) => r.totalEarnings },
  { key: 'canceled', labelKey: 'riderManagement.canceled', higherIsBetter: false, pick: (r) => r.canceledDeliveries },
  { key: 'failed', labelKey: 'riderManagement.failed', higherIsBetter: false, pick: (r) => r.failedDeliveries },
  { key: 'activeDays', labelKey: 'riderManagement.activeDays', higherIsBetter: true, pick: (r) => r.activeDays },
  { key: 'activeHours', labelKey: 'riderManagement.activeHours', higherIsBetter: true, pick: (r) => r.activeHours },
];

const format = (key: MetricKey, value: number) =>
  key === 'totalEarnings' ? formatCurrency(value, 'RWF') : formatNumbers(value) || '0';

/**
 * Two riders from the current list side by side, for the period the list is
 * filtered to. Nothing shows until two different riders are picked.
 */
const RiderCompare = ({ riders, periodLabel }: { riders: RiderPerformanceItem[]; periodLabel: string }) => {
  const { t } = useI18n();
  const [leftId, setLeftId] = useState('');
  const [rightId, setRightId] = useState('');

  const options = useMemo(
    () =>
      riders.map((rider) => ({
        label: `${rider.riderName || t('riderManagement.unknown')} (${rider.riderPhoneNumber || '-'})`,
        value: rider.riderId,
      })),
    [riders, t],
  );

  const left = riders.find((rider) => rider.riderId === leftId);
  const right = riders.find((rider) => rider.riderId === rightId);
  const ready = left && right && left.riderId !== right.riderId;

  const rows = useMemo(() => {
    if (!left || !right) return [];
    return METRICS.map((metric) => {
      const leftValue = metric.pick(left);
      const rightValue = metric.pick(right);
      let winner: 'left' | 'right' | 'tie' = 'tie';
      if (leftValue !== rightValue) {
        const leftWins = metric.higherIsBetter ? leftValue > rightValue : leftValue < rightValue;
        winner = leftWins ? 'left' : 'right';
      }
      return { ...metric, leftValue, rightValue, winner };
    });
  }, [left, right]);

  const leftWins = rows.filter((row) => row.winner === 'left').length;
  const rightWins = rows.filter((row) => row.winner === 'right').length;
  const leftName = left?.riderName || t('riderManagement.riderA');
  const rightName = right?.riderName || t('riderManagement.riderB');
  const leader = leftWins === rightWins ? null : leftWins > rightWins ? leftName : rightName;
  const farAhead = Math.abs(leftWins - rightWins) >= 3;

  type CompareRow = (typeof rows)[number];
  const sideCell = (side: 'left' | 'right') => ({ row }: { row: { original: CompareRow } }) => {
    const value = row.original;
    const behind = value.winner !== side && value.winner !== 'tie';
    return (
      <span className={behind ? 'text-(--muted)' : undefined}>
        {format(value.key, side === 'left' ? value.leftValue : value.rightValue)}
      </span>
    );
  };
  const compareColumns: ColumnDef<CompareRow>[] = [
    { id: 'metric', header: t('riderManagement.metric'), cell: ({ row }) => <span className="text-(--muted)">{t(row.original.labelKey)}</span> },
    { id: 'left', header: leftName, meta: { align: 'right' }, cell: sideCell('left') },
    { id: 'right', header: rightName, meta: { align: 'right' }, cell: sideCell('right') },
  ];

  return (
    <Section title={t('riderManagement.compare')} description={t('riderManagement.comparisonPeriod', { period: periodLabel })}>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <Select label={t('riderManagement.riderA')} value={leftId} onChange={setLeftId} options={options} />
        <Select label={t('riderManagement.riderB')} value={rightId} onChange={setRightId} options={options} />
      </div>

      {ready ? (
        <>
          <p className="mt-4 text-sm">
            {leader
              ? t(farAhead ? 'riderManagement.farAhead' : 'riderManagement.ahead', { name: leader })
              : t('riderManagement.balanced')}
            <span className="ml-2 text-(--muted)">
              {leftWins}–{rightWins}
            </span>
          </p>
          <div className="mt-3">
            <Table columns={compareColumns} data={rows} showPagination={false} size={rows.length} />
          </div>
        </>
      ) : (
        <p className="mt-4 text-sm text-(--muted)">{t('riderManagement.pickTwo')}</p>
      )}
    </Section>
  );
};

export default RiderCompare;
