import { Skeleton } from '@/components/ui/skeleton';

/** A plan card's outline while plans load. */
export const PlanCardSkeleton = () => (
  <div className="card-framed flex h-[360px] flex-col gap-3 p-5" aria-hidden="true">
    <Skeleton className="h-4 w-24" />
    <Skeleton className="h-7 w-32" />
    <Skeleton className="mt-4 h-3 w-full" />
    <Skeleton className="h-3 w-5/6" />
    <Skeleton className="h-3 w-4/6" />
    <Skeleton className="mt-auto h-9 w-full" />
  </div>
);
