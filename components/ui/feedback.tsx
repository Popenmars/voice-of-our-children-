import { AlertCircle, CheckCircle2, Info, Loader2 } from "lucide-react";
import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

const variants = {
  success: {
    classes: "border-primary/20 bg-primary-soft/70 text-primary-deep",
    Icon: CheckCircle2,
    iconClass: "text-primary",
  },
  error: {
    classes: "border-danger/25 bg-danger-soft text-danger-dark",
    Icon: AlertCircle,
    iconClass: "text-danger",
  },
  info: {
    classes: "border-gold/40 bg-gold-soft text-[#5d4610]",
    Icon: Info,
    iconClass: "text-gold",
  },
} as const;

export function Alert({
  variant = "info",
  children,
  className,
  ...props
}: HTMLAttributes<HTMLDivElement> & { variant?: keyof typeof variants }) {
  const config = variants[variant];
  const Icon = config.Icon;
  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-sm leading-relaxed",
        config.classes,
        className,
      )}
      {...props}
    >
      <Icon className={cn("mt-0.5 h-4 w-4 shrink-0", config.iconClass)} aria-hidden="true" />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cn("h-4 w-4 animate-spin", className)} aria-hidden="true" />;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-white/70 px-6 py-12 text-center",
        className,
      )}
    >
      {icon ? (
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-soft text-primary">
          {icon}
        </div>
      ) : null}
      <h3 className="font-display text-lg font-semibold text-primary-deep">{title}</h3>
      {description ? (
        <p className="mt-1.5 max-w-md text-sm leading-relaxed text-muted">{description}</p>
      ) : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
