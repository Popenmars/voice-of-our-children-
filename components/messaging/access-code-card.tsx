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
    let didCopy = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(code);
        didCopy = true;
      }
    } catch {
      didCopy = false;
    }

    if (!didCopy && typeof document !== "undefined") {
      const textarea = document.createElement("textarea");
      textarea.value = code;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.top = "-9999px";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      try {
        didCopy = document.execCommand("copy");
      } catch {
        didCopy = false;
      }
      document.body.removeChild(textarea);
    }

    if (didCopy) {
      setCopied(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 2200);
    } else {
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
