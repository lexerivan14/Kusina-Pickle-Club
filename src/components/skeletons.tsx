import { cn } from "@/lib/utils";

// Loading placeholders for the Suspense fallbacks: grey blocks the shape of the list.
export function ListSkeleton({ rows = 3, grid = false }: { rows?: number; grid?: boolean }) {
  return (
    <div
      role="status"
      aria-label="Loading"
      className={cn(grid ? "grid gap-4 sm:grid-cols-2 lg:grid-cols-3" : "flex flex-col gap-3")}
    >
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className={cn("animate-pulse rounded-lg bg-surface", grid ? "h-48" : "h-24")} />
      ))}
    </div>
  );
}
