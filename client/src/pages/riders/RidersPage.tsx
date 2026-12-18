import { useEffect, useMemo, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowDownWideShort, faArrowUpShortWide } from '@fortawesome/free-solid-svg-icons';
import Input from '@/components/inputs/Input';
import Select from '@/components/inputs/Select';
import Table from '@/components/table/Table';
import { Button } from '@/components/ui/button';
import { InternalPage, PageHeader, StatStrip } from '@/components/layout/InternalPage';
import { UserStatus } from '@/constants/user.constants';
import useDebounce from '@/hooks/common/debounce.hooks';
import { useDocumentTitle } from '@/hooks/common/useDocumentTitle';
import { useRiderManagementColumns } from '@/hooks/users/columns.riderManagement';
import { useFetchRiderManagementPerformance } from '@/hooks/users/users.hooks';
import { useI18n } from '@/i18n/i18n';
import type { RiderManagementTimeframe, RiderPerformanceItem } from '@/types/user.type';
import { formatCurrency, formatNumbers } from '@/utils/strings.util';
import RiderCompare from './components/RiderCompare';
import { normalizeRange, resolveDateInputValue, useUrlFilters } from './riderFilters';

const SORT_KEYS = ['deliveries', 'earnings', 'canceled', 'failed', 'activeDays', 'activeHours'] as const;
const TIMEFRAMES = ['daily', 'weekly', 'monthly', 'custom'] as const;
type SortKey = (typeof SORT_KEYS)[number];

// Values come from the URL, so anything unexpected falls back to the default.
const oneOf = <T extends string>(allowed: readonly T[], value: string, fallback: T): T =>
  (allowed as readonly string[]).includes(value) ? (value as T) : fallback;

/** Riders ranked by how they performed over a period, plus a side-by-side compare. */
const RidersPage = () => {
  const { t } = useI18n();
  useDocumentTitle(t('nav.sidebar.performance'));

  const [filters, setFilters] = useUrlFilters({
    search: '',
    status: 'ALL',
    timeframe: 'monthly',
    startDate: '',
    endDate: '',
    sortBy: 'deliveries',
    sortOrder: 'desc',
  });
  // The search box updates on every keystroke; the URL and the request follow after a pause.
  const [searchInput, setSearchInput] = useState(filters.search);
  const debouncedSearch = useDebounce(searchInput, 350);
  useEffect(() => {
    if (debouncedSearch !== filters.search) setFilters({ search: debouncedSearch });
  }, [debouncedSearch, filters.search, setFilters]);

  const { fetchRiderManagementPerformance, data, isFetching, page, setPage, size, setSize, totalPages, totalCount } =
    useFetchRiderManagementPerformance();

  const timeframe = oneOf(TIMEFRAMES, filters.timeframe, 'monthly');
  const sortBy = oneOf<SortKey>(SORT_KEYS, filters.sortBy, 'deliveries');
  const sortOrder = oneOf(['asc', 'desc'] as const, filters.sortOrder, 'desc');
  const range = normalizeRange(timeframe, filters.startDate, filters.endDate);
  const rows = useMemo(() => (data?.data?.rows ?? []) as RiderPerformanceItem[], [data]);

  useEffect(() => {
    setPage(0);
  }, [filters.search, filters.status, filters.timeframe, filters.startDate, filters.endDate, filters.sortBy, filters.sortOrder, setPage]);

  useEffect(() => {
    fetchRiderManagementPerformance({
      page,
      size,
      search: filters.search || undefined,
      status: filters.status === 'ALL' ? undefined : filters.status,
      timeframe: timeframe as RiderManagementTimeframe,
      startDate: range.startDate,
      endDate: range.endDate,
      sortBy,
      sortOrder,
    });
  }, [
    fetchRiderManagementPerformance,
    page,
    size,
    filters.search,
    filters.status,
    timeframe,
    sortBy,
    sortOrder,
    range.startDate,
    range.endDate,
  ]);

  // The detail page opens on the same period and filters.
  const detailSearch = useMemo(() => {
    const params = new URLSearchParams({ timeframe, sortBy, sortOrder });
    if (range.startDate) params.set('startDate', range.startDate);
    if (range.endDate) params.set('endDate', range.endDate);
    if (filters.search) params.set('search', filters.search);
    if (filters.status !== 'ALL') params.set('status', filters.status);
    return `?${params.toString()}`;
  }, [filters.search, filters.status, timeframe, sortBy, sortOrder, range.startDate, range.endDate]);
  const { riderManagementColumns } = useRiderManagementColumns(detailSearch);

  const totals = useMemo(
    () =>
      rows.reduce(
        (acc, row) => ({ deliveries: acc.deliveries + row.totalDeliveriesCompleted, earnings: acc.earnings + row.totalEarnings }),
        { deliveries: 0, earnings: 0 },
      ),
    [rows],
  );

  const periodLabel =
    timeframe === 'custom'
      ? range.startDate && range.endDate
        ? t('riderManagement.range', { start: range.startDate, end: range.endDate })
        : t('riderManagement.customRange')
      : t(`riderManagement.${timeframe}`);

  const ascending = sortOrder === 'asc';

  return (
    <InternalPage>
      <PageHeader title={t('nav.sidebar.performance')} />

      <StatStrip tone="ride"
        loading={isFetching}
        items={[
          { label: t('riderManagement.ridersFiltered'), value: formatNumbers(totalCount) || '0' },
          { label: t('riderManagement.deliveriesPage'), value: formatNumbers(totals.deliveries) || '0' },
          { label: t('riderManagement.earningsPage'), value: formatCurrency(totals.earnings, 'RWF') },
        ]}
      />

      <div className="flex flex-wrap items-end gap-3">
        <div className="w-full sm:w-64">
          <Input
            label={t('riderManagement.search')}
            placeholder={t('riderManagement.searchPlaceholder')}
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
          />
        </div>
        <div className="w-40">
          <Select
            label={t('common.status')}
            value={filters.status}
            onChange={(value) => setFilters({ status: value })}
            options={[
              { label: t('riderManagement.all'), value: 'ALL' },
              { label: t('status.active'), value: UserStatus.ACTIVE },
              { label: t('status.inactive'), value: UserStatus.INACTIVE },
              { label: t('status.suspended'), value: UserStatus.SUSPENDED },
            ]}
          />
        </div>
        <div className="w-40">
          <Select
            label={t('riderManagement.timeframe')}
            value={timeframe}
            onChange={(value) => setFilters({ timeframe: value, ...(value === 'custom' ? {} : { startDate: '', endDate: '' }) })}
            options={TIMEFRAMES.map((key) => ({
              label: t(`riderManagement.${key}`),
              value: key,
            }))}
          />
        </div>
        {timeframe === 'custom' ? (
          <>
            <div className="w-40">
              <Input
                label={t('riderManagement.startDate')}
                type="date"
                placeholder={t('common.selectDate')}
                value={filters.startDate}
                onChange={(value) => setFilters({ startDate: resolveDateInputValue(value) })}
              />
            </div>
            <div className="w-40">
              <Input
                label={t('riderManagement.endDate')}
                type="date"
                placeholder={t('common.selectDate')}
                value={filters.endDate}
                onChange={(value) => setFilters({ endDate: resolveDateInputValue(value) })}
              />
            </div>
          </>
        ) : null}
        <div className="flex items-end gap-1">
          <div className="w-44">
            <Select
              label={t('riderManagement.sortBy')}
              value={sortBy}
              onChange={(value) => setFilters({ sortBy: value })}
              options={SORT_KEYS.map((key) => ({ label: t(`riderManagement.${key}`), value: key }))}
            />
          </div>
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => setFilters({ sortOrder: ascending ? 'desc' : 'asc' })}
            aria-label={t(ascending ? 'riderManagement.ascending' : 'riderManagement.descending')}
            title={t(ascending ? 'riderManagement.ascending' : 'riderManagement.descending')}
          >
            <FontAwesomeIcon icon={ascending ? faArrowUpShortWide : faArrowDownWideShort} />
          </Button>
        </div>
      </div>

      <Table
        columns={riderManagementColumns}
        data={rows}
        showPagination
        page={page}
        setPage={setPage}
        size={size}
        setSize={setSize}
        totalPages={totalPages}
        totalCount={totalCount}
        isLoading={isFetching}
        noDataMessage={t('riderManagement.noRiders')}
      />

      {rows.length > 1 ? <RiderCompare riders={rows} periodLabel={periodLabel} /> : null}
    </InternalPage>
  );
};

export default RidersPage;
