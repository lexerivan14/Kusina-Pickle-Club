import * as React from "react";
import { cn } from "@/lib/utils";

// shadcn/ui card and badge. Flat: a 1px line, no shadow.
export function Card({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card" className={cn("rounded-lg border border-border bg-card", className)} {...props} />;
}

export function CardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-header" className={cn("flex flex-col gap-1 p-5 pb-0", className)} {...props} />;
}

export function CardTitle({ className, ...props }: React.ComponentProps<"h3">) {
  return <h3 data-slot="card-title" className={cn("font-display text-xl font-medium", className)} {...props} />;
}

export function CardDescription({ className, ...props }: React.ComponentProps<"p">) {
  return <p data-slot="card-description" className={cn("text-sm text-muted-foreground", className)} {...props} />;
}

export function CardContent({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-content" className={cn("p-5", className)} {...props} />;
}

export function CardFooter({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-footer" className={cn("flex items-center gap-3 p-5 pt-0", className)} {...props} />;
}

// Soft tinted pills with a 1px border, one tone per booking status.
const BADGE_TONES = {
  neutral: "border-[#e4e4e7] bg-surface text-[#52525b]",
  info: "border-primary-tint-line bg-primary-tint text-primary",
  success: "border-primary-tint-line bg-primary-tint text-success",
  warning: "border-[#fde68a] bg-warning-tint text-warning",
  danger: "border-[#fecaca] bg-destructive-tint text-destructive",
} as const;

export function Badge({
  tone = "neutral",
  className,
  ...props
}: React.ComponentProps<"span"> & { tone?: keyof typeof BADGE_TONES }) {
  return (
    <span
      data-slot="badge"
      className={cn(
        "inline-flex h-6 items-center rounded-full border px-2.5 text-[13px] font-medium whitespace-nowrap tabular-nums",
        BADGE_TONES[tone],
        className,
      )}
      {...props}
    />
  );
}
