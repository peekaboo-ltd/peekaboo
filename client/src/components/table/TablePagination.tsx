import { ChevronLeftIcon, DoubleArrowLeftIcon, DoubleArrowRightIcon } from "@radix-ui/react-icons";
import { ChevronRightIcon } from "@radix-ui/react-icons";
import { Button } from "../ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { UnknownAction } from "@reduxjs/toolkit";
import { Table } from "@tanstack/react-table";
import { useMemo } from "react";
import { formatNumbers } from "@/utils/strings.util";
import { controlClassName } from '@/components/inputs/control';
import { cn } from '@/lib/utils';
import { useI18n } from '@/i18n/i18n';

interface DataTablePaginationProps<TData> {
  table: Table<TData>;
  page?: number;
  size?: number;
  totalCount?: number;
  totalPages?: number;
  setPage?: (page: number) => UnknownAction;
  setSize?: (size: number) => UnknownAction;
}

export function DataTablePagination<TData>({
  table,
  page = 0,
  size = 10,
  totalCount = 0,
  totalPages = 0,
  setPage,
  setSize,
}: DataTablePaginationProps<TData>) {
  const { t } = useI18n();

  const pageSizeOptions = useMemo(() => {
    const options = [{
      label: '5',
      value: 5,
    }, {
      label: '10',
      value: 10,
    }, {
      label: '20',
      value: 20,
    }, {
      label: '50',
      value: 50,
    }];

    if (totalCount > 50) {
      options.push({
        label: t('pagination.all'),
        value: totalCount,
      });
    }

    return options;
  }, [t, totalCount]);

  return (
    <footer className="mt-3 flex flex-col items-center gap-3 px-1 md:flex-row md:justify-between">
      <article className="flex w-full flex-col gap-0.5 text-center md:w-auto md:text-left">
        {table.getFilteredSelectedRowModel().rows.length > 0 && (
          <span className="type-meta">
            {t('pagination.selected', {
              selected: table.getFilteredSelectedRowModel().rows.length,
              total: table.getFilteredRowModel().rows.length,
            })}
          </span>
        )}
        {totalCount > 0 && (
          <span className="type-meta">
            {t('pagination.total', { total: formatNumbers(totalCount) })}
          </span>
        )}
      </article>

      <menu className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 md:justify-end md:gap-x-5">
        <section className="flex items-center space-x-2">
          <span className="hidden text-sm text-(--muted) sm:block">{t('pagination.rows')}</span>
          <Select
            value={`${size}`}
            onValueChange={(value) => {
              table.setPageSize(Number(value));
              if (setSize) {
                setSize(Number(value));
              }
            }}
          >
            <SelectTrigger size="sm" className="w-[70px] cursor-pointer">
              <SelectValue placeholder={size} />
            </SelectTrigger>
            <SelectContent side="top">
              {pageSizeOptions.map((option) => (
                <SelectItem
                  value={`${option.value}`}
                  key={option.value}
                  className="cursor-pointer"
                >
                  {option?.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </section>

        <section className="flex items-center gap-2">
          <span className="text-sm whitespace-nowrap text-(--muted)">
            {t('pagination.page', { page: page + 1, total: formatNumbers(totalPages) || 1 })}
          </span>
          <input
            type="number"
            min={1}
            max={totalPages || 1}
            defaultValue={page + 1}
            className={cn(controlClassName, 'h-(--control-sm) w-14 px-2')}
            onChange={(e) => {
              const targetPage = e.target.value ? Number(e.target.value) : 0;
              if (targetPage >= 1 && targetPage <= (totalPages || 1)) {
                table.setPageIndex(targetPage - 1);
                if (setPage) {
                  setPage(targetPage);
                }
              } else if (targetPage === 0) {
                // Allow clearing or handle as needed
              } else {
                // Optional: Reset to current page if invalid
                e.target.value = String(page + 1);
              }
            }}
            onBlur={(e) => {
              if (!e.target.value || Number(e.target.value) < 1 || Number(e.target.value) > (totalPages || 1)) {
                e.target.value = String(page + 1);
              }
            }}
            aria-label={t('pagination.goTo')}
          />
        </section>

        <section className="flex items-center space-x-1">
          <Button
            variant="outline"
            className="w-8 h-8 p-0 cursor-pointer"
            onClick={() => {
              table.setPageIndex(0);
              if (setPage) setPage(0);
            }}
            disabled={page === 0}
          >
            <span className="sr-only">{t('pagination.first')}</span>
            <DoubleArrowLeftIcon className="w-4 h-4" />
          </Button>
          <Button
            variant="outline"
            className="w-8 h-8 p-0 cursor-pointer"
            onClick={() => {
              table.previousPage();
              if (setPage) setPage((page - 1) as unknown as number);
            }}
            disabled={page === 0}
          >
            <span className="sr-only">{t('pagination.previous')}</span>
            <ChevronLeftIcon className="w-4 h-4" />
          </Button>
          <Button
            variant="outline"
            className="w-8 h-8 p-0 cursor-pointer"
            onClick={() => {
              table.nextPage();
              if (setPage) setPage((page + 1) as unknown as number);
            }}
            disabled={totalPages === 0 || page >= (totalPages - 1)}
          >
            <span className="sr-only">{t('pagination.next')}</span>
            <ChevronRightIcon className="w-4 h-4" />
          </Button>
          <Button
            variant="outline"
            className="w-8 h-8 p-0 cursor-pointer"
            onClick={() => {
              table.setPageIndex((totalPages - 1) || 0);
              if (setPage) setPage((totalPages - 1) || 0 as unknown as number);
            }}
            disabled={totalPages === 0 || page >= (totalPages - 1)}
          >
            <span className="sr-only">{t('pagination.last')}</span>
            <DoubleArrowRightIcon className="w-4 h-4" />
          </Button>
        </section>
      </menu>
    </footer>
  );
}
