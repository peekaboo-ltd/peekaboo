import { cn } from "@/lib/utils"

/**
 * A placeholder block in the shape of content that is still loading.
 * Pulses only when the reader allows motion, and is hidden from screen
 * readers: the region around it announces the loading state once.
 */
function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      aria-hidden="true"
      className={cn("rounded-(--radius-control) bg-(--surface) motion-safe:animate-pulse", className)}
      {...props}
    />
  )
}

export { Skeleton }
