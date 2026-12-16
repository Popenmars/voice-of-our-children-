"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";

export function AccessCodeCard({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="rounded-2xl border border-gold/40 bg-gold-soft/70 p-5">
      <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-primary-deep">
        <KeyRound className="h-4 w-4 text-gold" aria-hidden="true" />
        Your private access code
      </h2>
      <p className="mt-1.5 text-sm leading-relaxed text-muted">
        Save this code somewhere safe. You can use it on another device to come back to this
        conversation. Anyone with the code can read the conversation, so keep it private.
      </p>
      <code
        data-testid="access-code"
        className="mt-3 block break-all rounded-xl border border-gold/30 bg-white px-3 py-2 font-mono text-[0.72rem] leading-relaxed text-ink"
      >
        {code}
      </code>
      <Button type="button" variant="secondary" size="sm" className="mt-3" onClick={copy}>
        {copied ? (
          <Check className="h-4 w-4 text-primary" aria-hidden="true" />
        ) : (
          <Copy className="h-4 w-4" aria-hidden="true" />
        )}
        {copied ? "Copied" : "Copy code"}
      </Button>
    </div>
  );
}
