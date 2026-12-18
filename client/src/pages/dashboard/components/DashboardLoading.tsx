import { Skeleton } from '@/components/ui/skeleton';

/** Mirrors the real layout: header, numbers, chart and list, then insights. */
const DashboardLoading = () => (
  <main className="flex w-full flex-col gap-5" aria-busy="true">
    <div className="flex items-center justify-between">
      <Skeleton className="h-6 w-32" />
      <Skeleton className="h-9 w-36" />
    </div>
    <Skeleton className="h-[74px] w-full rounded-(--radius-card)" />
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
      <Skeleton className="h-72 rounded-(--radius-card) xl:col-span-8" />
      <Skeleton className="h-72 rounded-(--radius-card) xl:col-span-4" />
    </div>
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
      <Skeleton className="h-48 rounded-(--radius-card)" />
      <Skeleton className="h-48 rounded-(--radius-card)" />
      <Skeleton className="h-48 rounded-(--radius-card)" />
    </div>
  </main>
);

export default DashboardLoading;
