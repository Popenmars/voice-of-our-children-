"use client";

import { cn } from "@/lib/utils";
import { useChatEffects } from "@/components/messaging/use-chat-effects";

export function ChatEffectsSetting() {
  const [enabled, setEnabled] = useChatEffects();

  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <p id="chat-effects-label" className="text-sm font-semibold text-ink">
          Message status &amp; typing effects
        </p>
        <p className="mt-1 text-xs leading-relaxed text-muted">
          Show the clock, microphone and glasses icons on your sent messages, and the three-dot
          typing animation. Turn this off to hide these effects for you.
        </p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={enabled}
        aria-labelledby="chat-effects-label"
        onClick={() => setEnabled(!enabled)}
        className={cn(
          "relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors",
          enabled ? "border-primary bg-primary" : "border-line bg-cream-dark",
        )}
      >
        <span
          className={cn(
            "inline-block h-5 w-5 rounded-full bg-white shadow-sm transition-transform",
            enabled ? "translate-x-[1.25rem]" : "translate-x-0.5",
          )}
          aria-hidden="true"
        />
        <span className="sr-only">{enabled ? "On" : "Off"}</span>
      </button>
    </div>
  );
}
