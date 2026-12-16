"use client";

import { LogOut } from "lucide-react";
import { QUICK_EXIT_URL } from "@/lib/constants";
import { cn } from "@/lib/utils";

export function QuickExit({ className }: { className?: string }) {
  return (
    <button
      type="button"
      data-testid="quick-exit"
      title="Leaves this website immediately. It does not clear your browser history."
      aria-label="Quick Exit — leave this website immediately"
      onClick={() => {
        window.location.replace(QUICK_EXIT_URL);
      }}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full bg-danger px-3.5 py-2 text-xs font-bold tracking-wide text-white shadow-sm transition-colors hover:bg-danger-dark sm:text-sm",
        className,
      )}
    >
      <LogOut className="h-4 w-4" aria-hidden="true" />
      Quick Exit
    </button>
  );
}
