import type { BookingStatus } from "@/lib/types";
import { cn } from "@/lib/utils";
import { buttonVariants } from "./button";
import { Badge } from "./card";
import { fieldClass } from "./input";

export { Button, buttonVariants } from "./button";
export { Input, Textarea, NativeSelect, Label, fieldClass } from "./input";
export { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter, Badge } from "./card";
export { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "./table";

// Class strings for plain elements, kept so server components and native
// controls share the shadcn look without wrapping every element.
export const inputClass = cn(fieldClass, "h-11 py-2");
export const buttonClass = buttonVariants();
export const ghostButtonClass = buttonVariants({ variant: "outline" });
export const smallButtonClass = buttonVariants({ variant: "outline", size: "sm" });
export const cardClass = "rounded-lg border border-border bg-card p-5";
export const mutedClass = "text-[15px] text-muted-foreground";
// Booking counts per status, for StatusTabs.
export function statusCounts(rows: { status: string }[]) {
  const counts: Record<string, number> = { all: rows.length };
  for (const r of rows) counts[r.status] = (counts[r.status] ?? 0) + 1;
  return counts;
}

export const linkClass = "font-medium text-primary underline-offset-4 hover:underline";

const STATUS_TONES: Record<BookingStatus, "warning" | "success" | "danger" | "neutral"> = {
  pending: "warning",
  approved: "success",
  rejected: "danger",
  cancelled: "neutral",
};

export function StatusBadge({ status }: { status: BookingStatus }) {
  return <Badge tone={STATUS_TONES[status]}>{status.charAt(0).toUpperCase() + status.slice(1)}</Badge>;
}

export function PageHeading({
  title,
  children,
  actions,
}: {
  title: string;
  children?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
      <div className="max-w-2xl">
        <h1 className="font-serif text-3xl font-normal tracking-tight sm:text-4xl">{title}</h1>
        {children && <p className="mt-2 text-base text-muted-foreground">{children}</p>}
      </div>
      {actions && <div className="flex gap-3">{actions}</div>}
    </div>
  );
}

export function FormMessage({ error, message }: { error?: string; message?: string }) {
  if (error) {
    return (
      <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
        {error}
      </p>
    );
  }
  return message ? (
    <p role="status" className="rounded-md bg-success/10 px-3 py-2 text-sm text-success">
      {message}
    </p>
  ) : null;
}

export function Field({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={cn("flex flex-col gap-1.5 text-sm font-medium", className)}>
      {label}
      {children}
    </label>
  );
}

export function EmptyState({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-border-strong/70 bg-card px-6 py-10 text-center">
      <p className="font-display text-lg font-medium">{title}</p>
      {children && <div className="mt-2 text-[15px] text-muted-foreground">{children}</div>}
    </div>
  );
}
