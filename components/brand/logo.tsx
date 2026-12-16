import Link from "next/link";
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-primary text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]",
        className,
      )}
      aria-hidden="true"
    >
      <svg viewBox="0 0 32 32" className="h-6 w-6" fill="none">
        <path
          d="M5 7.5h22a3.5 3.5 0 0 1 3.5 3.5v9A3.5 3.5 0 0 1 27 23.5h-8.2L11 28v-4.5H5A3.5 3.5 0 0 1 1.5 20v-9A3.5 3.5 0 0 1 5 7.5Z"
          fill="currentColor"
          fillOpacity="0.16"
        />
        <path
          d="M16 22.4s-6.4-3.8-6.4-8.2a3.5 3.5 0 0 1 6.4-1.9 3.5 3.5 0 0 1 6.4 1.9c0 4.4-6.4 8.2-6.4 8.2Z"
          fill="var(--brand-gold)"
        />
      </svg>
    </span>
  );
}

export function Logo({
  variant = "dark",
  className,
  name = "Voice of Our Children",
}: {
  variant?: "dark" | "light";
  className?: string;
  name?: string;
}) {
  return (
    <Link
      href="/"
      className={cn("group inline-flex items-center gap-3", className)}
      aria-label={`${name} — home`}
    >
      <LogoMark className="transition-transform duration-200 group-hover:-translate-y-0.5" />
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "text-[0.62rem] font-bold uppercase tracking-[0.22em]",
            variant === "light" ? "text-gold" : "text-gold",
          )}
        >
          Voice of
        </span>
        <span
          className={cn(
            "font-display text-lg font-semibold tracking-tight",
            variant === "light" ? "text-white" : "text-primary-deep",
          )}
        >
          Our Children
        </span>
      </span>
    </Link>
  );
}
