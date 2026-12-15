import { cn } from "@/lib/utils";

// Loading placeholders for the Suspense fallbacks: grey blocks the shape of the list.
export function ListSkeleton({ rows = 3, grid = false }: { rows?: number; grid?: boolean }) {
  return (
    // No role="status" here: tests and forms use that role for result messages.
    <div aria-busy="true" className={cn(grid ? "grid gap-4 sm:grid-cols-2 lg:grid-cols-3" : "flex flex-col gap-3")}>
      <span className="sr-only">Loading…</span>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className={cn("animate-pulse rounded-lg bg-border/60", grid ? "h-48" : "h-24")} />
      ))}
    </div>
  );
}

function Bar({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-md bg-border/60", className)} />;
}

// Route-level loading screens (loading.tsx): the page heading, then the shape of
// the page's content, so nothing jumps when the real page streams in.
export function PageSkeleton({ variant = "list" }: { variant?: "list" | "grid" | "court" | "tiles" }) {
  return (
    <div aria-busy="true">
      <span className="sr-only">Loading…</span>
      <div className="mb-8 border-b border-border pb-6">
        <Bar className="h-9 w-56 sm:h-10" />
        <Bar className="mt-3 h-4 w-80 max-w-full" />
      </div>
      {variant === "list" && (
        <div className="flex flex-col gap-3">
          <Bar className="mb-3 h-11 w-full max-w-md rounded-full" />
          {Array.from({ length: 4 }, (_, i) => (
            <Bar key={i} className="h-24 rounded-lg" />
          ))}
        </div>
      )}
      {variant === "grid" && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <Bar key={i} className="h-56 rounded-lg" />
          ))}
        </div>
      )}
      {variant === "tiles" && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 5 }, (_, i) => (
            <Bar key={i} className="h-36 rounded-lg" />
          ))}
        </div>
      )}
      {variant === "court" && (
        <div className="flex flex-col gap-6">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {Array.from({ length: 3 }, (_, i) => (
              <Bar key={i} className="aspect-video rounded-lg" />
            ))}
          </div>
          <Bar className="h-64 rounded-lg" />
          <div className="flex gap-2 overflow-hidden">
            {Array.from({ length: 8 }, (_, i) => (
              <Bar key={i} className="h-10 w-24 shrink-0" />
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-6">
            {Array.from({ length: 12 }, (_, i) => (
              <Bar key={i} className="h-14" />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
