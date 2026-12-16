import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export type BadgeVariant =
  | "purple"
  | "gold"
  | "red"
  | "neutral"
  | "outline"
  | "dark";

const variants: Record<BadgeVariant, string> = {
  purple: "bg-primary-soft text-primary-deep",
  gold: "bg-gold-soft text-[#7a5a12]",
  red: "bg-danger-soft text-danger-dark",
  neutral: "bg-cream text-muted",
  outline: "border border-line bg-white text-ink",
  dark: "bg-primary-deep text-white",
};

export function Badge({
  variant = "neutral",
  className,
  ...props
}: HTMLAttributes<HTMLSpanElement> & { variant?: BadgeVariant }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        variants[variant],
        className,
      )}
      {...props}
    />
  );
}

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; variant: BadgeVariant }> = {
    OPEN: { label: "Open", variant: "purple" },
    PENDING: { label: "Pending", variant: "gold" },
    RESOLVED: { label: "Resolved", variant: "neutral" },
    DRAFT: { label: "Draft", variant: "neutral" },
    PUBLISHED: { label: "Published", variant: "purple" },
    ARCHIVED: { label: "Archived", variant: "outline" },
    NEW: { label: "New", variant: "red" },
    READ: { label: "Read", variant: "gold" },
    ACTIVE: { label: "Active", variant: "purple" },
    SUSPENDED: { label: "Suspended", variant: "red" },
    DELETED: { label: "Deleted", variant: "outline" },
  };
  const config = map[status] ?? { label: status, variant: "neutral" as BadgeVariant };
  return <Badge variant={config.variant}>{config.label}</Badge>;
}
