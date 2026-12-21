"use client";

import { LogOut } from "lucide-react";
import { cn } from "@/lib/utils";

export function QuickExit({
  className,
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  const exit = () => {
    try {
      window.open("about:blank", "_self");
      window.close();
    } catch {
      window.location.replace("about:blank");
      return;
    }

    window.setTimeout(() => {
      window.location.replace("about:blank");
    }, 100);
  };

  return (
    <button
      type="button"
      data-testid="quick-exit"
      title="Closes this tab immediately where your browser allows it. It does not clear your browser history."
      aria-label="Quick Exit — close this tab immediately"
      onClick={exit}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full bg-danger px-3.5 py-2 text-xs font-bold tracking-wide text-white shadow-sm transition-colors hover:bg-danger-dark sm:text-sm",
        compact &&
          "h-10 w-10 justify-center gap-0 px-0 py-0 lg:h-auto lg:w-auto lg:gap-1.5 lg:px-3.5 lg:py-2",
        className,
      )}
    >
      <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span className={compact ? "sr-only lg:not-sr-only" : undefined}>Quick Exit</span>
    </button>
  );
}
