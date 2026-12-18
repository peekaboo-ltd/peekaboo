import { useEffect, useMemo, useState } from 'react';
import Input from '@/components/inputs/Input';
import Table from '@/components/table/Table';
import { InternalPage, PageHeader } from '@/components/layout/InternalPage';
import useDebounce from '@/hooks/common/debounce.hooks';
import { useDocumentTitle } from '@/hooks/common/useDocumentTitle';
import { useRiderProblemReportColumns } from '@/hooks/users/columns.riderProblemReports';
import { useFetchRiderManagementProblemReports } from '@/hooks/users/users.hooks';
import { useI18n } from '@/i18n/i18n';
import type { RiderProblemReportItem } from '@/types/user.type';
import { formatDateForInput, resolveDateInputValue, useUrlFilters } from './riderFilters';

/** Problems riders reported on the road, for one day. */
const RiderProblemReportsPage = () => {
  const { t } = useI18n();
  useDocumentTitle(t('nav.sidebar.problemReports'));

  const [filters, setFilters] = useUrlFilters({ date: formatDateForInput(new Date()), rider: '' });
  const [riderInput, setRiderInput] = useState(filters.rider);
  const debouncedRider = useDebounce(riderInput, 350);
  useEffect(() => {
    if (debouncedRider.trim() !== filters.rider) setFilters({ rider: debouncedRider.trim() });
  }, [debouncedRider, filters.rider, setFilters]);

  const { fetchRiderManagementProblemReports, data, isFetching, page, setPage, size } =
    useFetchRiderManagementProblemReports();
  const { problemReportColumns } = useRiderProblemReportColumns();
  const rows = useMemo(() => (data?.data?.rows ?? []) as RiderProblemReportItem[], [data]);

  useEffect(() => {
    setPage(0);
  }, [filters.date, filters.rider, setPage]);

  useEffect(() => {
    fetchRiderManagementProblemReports({
      page,
      size,
      attendanceDate: filters.date || undefined,
      name: filters.rider || undefined,
    });
  }, [fetchRiderManagementProblemReports, page, size, filters.date, filters.rider]);

  return (
    <InternalPage>
      <PageHeader breadcrumbs={[{ label: t('nav.section.riders'), to: '/riders' }]} title={t('nav.sidebar.problemReports')} />

      <div className="flex flex-wrap items-end gap-3">
        <div className="w-44">
          <Input
            label={t('riderManagement.reportDate')}
            type="date"
            value={filters.date}
            onChange={(value) => setFilters({ date: resolveDateInputValue(value) })}
          />
        </div>
        <div className="w-56">
          <Input
            label={t('riderManagement.riderName')}
            placeholder={t('riderManagement.typeName')}
            value={riderInput}
            onChange={(event) => setRiderInput(event.target.value)}
          />
        </div>
      </div>

      <Table
        columns={problemReportColumns}
        data={rows}
        showPagination
        page={page}
        setPage={setPage}
        size={size}
        isLoading={isFetching}
        noDataMessage={t('riderManagement.noReports')}
      />
    </InternalPage>
  );
};

export default RiderProblemReportsPage;
