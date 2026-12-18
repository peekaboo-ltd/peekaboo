import { cn } from '@/lib/utils';
import {
  ColumnDef,
  ColumnFiltersState,
  SortingState,
  VisibilityState,
  flexRender,
  getCoreRowModel,
  getFacetedRowModel,
  getFacetedUniqueValues,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table';

import {
  Table as DataTable,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

import { DataTablePagination } from './TablePagination';
import { ReactNode, useEffect, useMemo, useState } from 'react';
import { SkeletonLoader } from '../inputs/Loader';
import { useI18n } from '@/i18n/i18n';

/** Columns can ask to be right-aligned (numbers, money) with `meta: { align: 'right' }`. */
const alignOf = (columnDef: { meta?: unknown }) =>
  (columnDef.meta as { align?: 'left' | 'right' } | undefined)?.align === 'right' ? 'text-right' : '';

interface DataTableProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[];
  data: TData[];
  rowClickHandler?: undefined | ((row: TData) => void);
  showFilter?: boolean;
  showPagination?: boolean;
  showExport?: boolean;
  page?: number;
  size?: number;
  totalCount?: number;
  totalPages?: number;
  setPage?: (page: number) => unknown;
  setSize?: (size: number) => unknown;
  isLoading?: boolean;
  noDataMessage?: string | ReactNode;
  rowClassName?: string | ((row: TData) => string);
  manualPagination?: boolean;
}

export default function Table<TData, TValue>({
  columns = [],
  data = [],
  rowClickHandler = undefined,
  showPagination = true,
  page = 0,
  size = 10,
  totalCount = 0,
  totalPages = 1,
  setPage,
  setSize,
  isLoading = false,
  noDataMessage,
  rowClassName = '',
  manualPagination,
}: DataTableProps<TData, TValue>) {
  const { t } = useI18n();
  const resolvedNoDataMessage = noDataMessage ?? t('common.noResults');
  const [rowSelection, setRowSelection] = useState({});
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [sorting, setSorting] = useState<SortingState>([]);
  const [pagination, setPagination] = useState({
    pageIndex: Math.max(0, page),
    pageSize: size,
  });

  const resolvedManualPagination =
    manualPagination ?? Boolean(setPage || setSize);

  useEffect(() => {
    setPagination({
      pageIndex: Math.max(0, page),
      pageSize: size,
    });
  }, [page, size]);

  const paginationState = useMemo(
    () => ({
      pageIndex: pagination.pageIndex,
      pageSize: pagination.pageSize,
    }),
    [pagination.pageIndex, pagination.pageSize]
  );

  const table = useReactTable({
    data,
    columns,
    state: {
      sorting,
      columnVisibility,
      rowSelection,
      columnFilters,
      pagination: paginationState,
    },
    enableRowSelection: true,
    onRowSelectionChange: setRowSelection,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: setColumnVisibility,
    onPaginationChange: (updater) => {
      const nextPagination =
        typeof updater === 'function' ? updater(paginationState) : updater;
      setPagination(nextPagination);
      if (setPage) {
        setPage(nextPagination.pageIndex);
      }
      if (setSize) {
        setSize(nextPagination.pageSize);
      }
    },
    manualPagination: resolvedManualPagination,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFacetedRowModel: getFacetedRowModel(),
    getFacetedUniqueValues: getFacetedUniqueValues(),
    getPaginationRowModel: resolvedManualPagination
      ? undefined
      : getPaginationRowModel(),
  });

  return (
    <>
      <section className="w-full overflow-hidden rounded-(--radius-badge) border border-(--line) bg-(--paper)">
        <DataTable>
          <TableHeader className="px-0">
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id} className="h-10 hover:bg-transparent">
                {headerGroup.headers.map((header) => {
                  return (
                    <TableHead
                      className={cn('px-3', alignOf(header.column.columnDef))}
                      key={header.id}
                      colSpan={header.colSpan}
                    >
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )}
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: size }).map((_, rowIdx) => (
                <TableRow key={`skeleton-row-${rowIdx}`}>
                  {columns.map((_, cellIdx) => (
                    <TableCell key={`skeleton-cell-${cellIdx}`} className="px-3 py-2">
                      <SkeletonLoader type="text" height='0.8rem' />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() && 'selected'}
                  className={`p-2 ${rowClickHandler ? 'cursor-pointer' : ''
                    } hover:bg-(--surface) ${typeof rowClassName === 'function'
                      ? rowClassName(row.original)
                      : rowClassName
                    }`}
                  onClick={(e) => {
                    e.preventDefault();
                  }}
                >
                  {row.getVisibleCells().map((cell) => {
                    const preventAction = [
                      'no',
                      'action',
                      'checkbox',
                      'actions',
                    ].includes(
                      cell.column.id ||
                      (cell as unknown as { column: { accessorKey: string } })
                        ?.column?.accessorKey
                    );
                    return (
                      <TableCell
                        className={`${preventAction ? '!cursor-auto' : ''
                        } px-3 py-2 text-sm tabular-nums text-(--ink) ${alignOf(cell.column.columnDef)}`}
                        key={cell.id}
                        onClick={(e) => {
                          if (preventAction) {
                            e.preventDefault();
                            e.stopPropagation();
                          }
                        }}
                      >
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext()
                        )}
                      </TableCell>
                    );
                  })}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="h-24 text-center"
                >
                  <span className="type-body-sm text-(--muted)">
                    {resolvedNoDataMessage}
                  </span>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </DataTable>
      </section>
      {showPagination && (
        <DataTablePagination
          page={page}
          size={size}
          totalCount={totalCount}
          totalPages={totalPages}
          table={table}
          setPage={setPage}
          setSize={setSize}
        />
      )}
    </>
  );
}
