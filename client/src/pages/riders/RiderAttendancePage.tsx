import { useEffect, useMemo } from 'react';
import Input from '@/components/inputs/Input';
import Select from '@/components/inputs/Select';
import Table from '@/components/table/Table';
import { InternalPage, PageHeader } from '@/components/layout/InternalPage';
import { useDocumentTitle } from '@/hooks/common/useDocumentTitle';
import { useRiderAttendanceColumns } from '@/hooks/users/columns.riderAttendance';
import { useFetchRiderManagementAttendance } from '@/hooks/users/users.hooks';
import { useI18n } from '@/i18n/i18n';
import type { RiderAttendanceItem } from '@/types/user.type';
import { formatDateForInput, resolveDateInputValue, useUrlFilters } from './riderFilters';

/** Riders' clock-in proofs for one day, optionally for one rider. */
const RiderAttendancePage = () => {
  const { t } = useI18n();
  useDocumentTitle(t('nav.sidebar.attendance'));

  const [filters, setFilters] = useUrlFilters({ date: formatDateForInput(new Date()), rider: 'ALL' });
  const { fetchRiderManagementAttendance, data, isFetching, page, setPage, size } = useFetchRiderManagementAttendance();
  const { attendanceColumns } = useRiderAttendanceColumns();
  const rows = useMemo(() => (data?.data?.rows ?? []) as RiderAttendanceItem[], [data]);

  useEffect(() => {
    setPage(0);
  }, [filters.date, filters.rider, setPage]);

  useEffect(() => {
    fetchRiderManagementAttendance({
      page,
      size,
      attendanceDate: filters.date || undefined,
      name: filters.rider !== 'ALL' ? filters.rider : undefined,
    });
  }, [fetchRiderManagementAttendance, page, size, filters.date, filters.rider]);

  // Names come from the day's proofs, so the list only offers riders who have one.
  const riderOptions = useMemo(() => {
    const names = Array.from(new Set(rows.map((row) => (row.riderName || '').trim()).filter(Boolean))).sort((a, b) =>
      a.localeCompare(b),
    );
    if (filters.rider !== 'ALL' && !names.includes(filters.rider)) names.unshift(filters.rider);
    return [{ label: t('riderManagement.allRiders'), value: 'ALL' }, ...names.map((name) => ({ label: name, value: name }))];
  }, [rows, filters.rider, t]);

  return (
    <InternalPage>
      <PageHeader breadcrumbs={[{ label: t('nav.section.riders'), to: '/riders' }]} title={t('nav.sidebar.attendance')} />

      <div className="flex flex-wrap items-end gap-3">
        <div className="w-44">
          <Input
            label={t('riderManagement.attendanceDate')}
            type="date"
            value={filters.date}
            onChange={(value) => setFilters({ date: resolveDateInputValue(value) })}
          />
        </div>
        <div className="w-56">
          <Select
            label={t('riderManagement.riderName')}
            value={filters.rider}
            onChange={(value) => setFilters({ rider: value })}
            options={riderOptions}
          />
        </div>
      </div>

      <Table
        columns={attendanceColumns}
        data={rows}
        showPagination
        page={page}
        setPage={setPage}
        size={size}
        isLoading={isFetching}
        noDataMessage={t('riderManagement.noAttendance')}
      />
    </InternalPage>
  );
};

export default RiderAttendancePage;
