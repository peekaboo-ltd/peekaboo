import type { ReactNode } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

/**
 * Loading placeholders that mirror the real layout components, so a page
 * keeps its shape while data arrives instead of flashing a spinner.
 * Widths are fixed per row (not random) so nothing jumps between renders.
 */

const WIDTHS = ['w-24', 'w-32', 'w-20', 'w-28', 'w-36', 'w-16'];
const VALUE_WIDTHS = ['w-40', 'w-28', 'w-48', 'w-32', 'w-36', 'w-24'];

/** Wraps a skeleton so assistive tech hears one "Loading" instead of nothing. */
export const LoadingRegion = ({
  label,
  className,
  children,
}: {
  label?: string;
  className?: string;
  children: ReactNode;
}) => (
  <div role="status" aria-busy="true" aria-label={label} className={className}>
    {label ? <span className="sr-only">{label}</span> : null}
    {children}
  </div>
);

export const PageHeaderSkeleton = ({ actions = 1, breadcrumb = true }: { actions?: number; breadcrumb?: boolean }) => (
  <div className="flex flex-wrap items-end justify-between gap-3">
    <div className="flex flex-col gap-2">
      {breadcrumb ? <Skeleton className="h-3 w-24" /> : null}
      <Skeleton className="h-6 w-48" />
      <Skeleton className="h-3 w-64 max-w-full" />
    </div>
    {actions ? (
      <div className="flex gap-2">
        {Array.from({ length: actions }).map((_, index) => (
          <Skeleton key={index} className="h-(--control-md) w-28" />
        ))}
      </div>
    ) : null}
  </div>
);

export const KeyValueSkeleton = ({ rows = 4 }: { rows?: number }) => (
  <div className="divide-y divide-(--line)">
    {Array.from({ length: rows }).map((_, index) => (
      <div key={index} className="grid grid-cols-[minmax(7rem,38%)_1fr] gap-3 py-2.5 first:pt-0 last:pb-0">
        <Skeleton className={cn('h-3', WIDTHS[index % WIDTHS.length])} />
        <Skeleton className={cn('h-3.5', VALUE_WIDTHS[index % VALUE_WIDTHS.length])} />
      </div>
    ))}
  </div>
);

/** A titled card, matching `Section`. */
export const SectionSkeleton = ({ rows = 4, className }: { rows?: number; className?: string }) => (
  <div className={cn('card-framed px-4 pt-3.5 pb-4', className)}>
    <Skeleton className="mb-4 h-4 w-28" />
    <KeyValueSkeleton rows={rows} />
  </div>
);

export const TableSkeleton = ({ rows = 8, columns = 5 }: { rows?: number; columns?: number }) => (
  <div className="overflow-hidden rounded-(--radius-control) border border-(--line) bg-(--paper)">
    <div className="flex h-(--control-sm) items-center gap-6 border-b border-(--line) px-3">
      {Array.from({ length: columns }).map((_, index) => (
        <Skeleton key={index} className={cn('h-2.5 flex-1', index === 0 && 'max-w-24')} />
      ))}
    </div>
    {Array.from({ length: rows }).map((_, row) => (
      <div key={row} className="flex h-10 items-center gap-6 border-b border-(--line) px-3 last:border-b-0">
        {Array.from({ length: columns }).map((_, column) => (
          <Skeleton
            key={column}
            className={cn('h-3 flex-1', column === 0 && 'max-w-24', (row + column) % 3 === 0 && 'max-w-[60%]')}
          />
        ))}
      </div>
    ))}
  </div>
);

export const FilterRowSkeleton = ({ filters = 3 }: { filters?: number }) => (
  <div className="flex flex-wrap gap-3">
    {Array.from({ length: filters }).map((_, index) => (
      <Skeleton key={index} className={cn('h-(--control-md)', index === 0 ? 'w-64' : 'w-40')} />
    ))}
  </div>
);

/** Header, filters and a table: the shape of every list page. */
export const ListPageSkeleton = ({ label }: { label?: string }) => (
  <LoadingRegion label={label} className="flex w-full flex-col gap-5">
    <PageHeaderSkeleton breadcrumb={false} />
    <FilterRowSkeleton />
    <TableSkeleton />
  </LoadingRegion>
);

/** Header, then the 8/4 main and side columns of `DetailLayout`. */
export const DetailPageSkeleton = ({ label }: { label?: string }) => (
  <LoadingRegion label={label} className="flex w-full flex-col gap-5">
    <PageHeaderSkeleton />
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
      <div className="flex flex-col gap-5 lg:col-span-8">
        <SectionSkeleton rows={5} />
        <SectionSkeleton rows={3} />
      </div>
      <div className="flex flex-col gap-5 lg:col-span-4">
        <SectionSkeleton rows={3} />
        <SectionSkeleton rows={2} />
      </div>
    </div>
  </LoadingRegion>
);

/** Label and control pairs, matching the form grid. */
export const FormSkeleton = ({ fields = 6, columns = 2 }: { fields?: number; columns?: 1 | 2 }) => (
  <div className={cn('grid gap-5', columns === 2 && 'sm:grid-cols-2')}>
    {Array.from({ length: fields }).map((_, index) => (
      <div key={index} className="flex flex-col gap-2">
        <Skeleton className={cn('h-3', WIDTHS[index % WIDTHS.length])} />
        <Skeleton className="h-(--control-md) w-full" />
      </div>
    ))}
  </div>
);

/** Cards in a grid, for services and plans. */
export const CardGridSkeleton = ({ cards = 3, className }: { cards?: number; className?: string }) => (
  <div className={cn('grid gap-5 sm:grid-cols-2 lg:grid-cols-3', className)}>
    {Array.from({ length: cards }).map((_, index) => (
      <div key={index} className="card-framed flex flex-col gap-3 p-5">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-7 w-24" />
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-4/5" />
        <Skeleton className="mt-2 h-(--control-md) w-full" />
      </div>
    ))}
  </div>
);

/** A skeleton that sits inside text (headings, spans, table cells). */
export const InlineSkeleton = ({ className }: { className?: string }) => (
  <span
    aria-hidden="true"
    className={cn(
      'inline-block h-[0.9em] w-24 rounded-[4px] bg-(--surface) align-middle motion-safe:animate-pulse',
      className,
    )}
  />
);

/** A public page while its code loads: the bar, then a heading and text. */
export const PublicPageSkeleton = () => (
  <LoadingRegion className="min-h-screen bg-(--paper)">
    <div className="h-14 border-b border-(--line)" />
    <div className="app-container flex flex-col gap-4 pt-12">
      <Skeleton className="h-9 w-2/3 max-w-xl" />
      <Skeleton className="h-4 w-full max-w-2xl" />
      <Skeleton className="h-4 w-4/5 max-w-xl" />
      <Skeleton className="mt-6 h-64 w-full rounded-(--radius-card)" />
    </div>
  </LoadingRegion>
);

/** People in a picker or list while they load: an avatar and two lines each. */
export const PersonRowsSkeleton = ({ rows = 4, label }: { rows?: number; label?: string }) => (
  <LoadingRegion label={label}>
    <ul className="divide-y divide-(--line)">
      {Array.from({ length: rows }, (_, row) => (
        <li key={row} className="flex items-center gap-3 px-3 py-2.5">
          <Skeleton className="size-8 shrink-0 rounded-full" />
          <span className="flex min-w-0 flex-1 flex-col gap-1.5">
            <Skeleton className={cn('h-3', WIDTHS[row % WIDTHS.length])} />
            <Skeleton className={cn('h-3', VALUE_WIDTHS[row % VALUE_WIDTHS.length])} />
          </span>
        </li>
      ))}
    </ul>
  </LoadingRegion>
);
