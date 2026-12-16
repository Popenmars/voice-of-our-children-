"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MessageCirclePlus } from "lucide-react";
import { Button, type ButtonSize, type ButtonVariant } from "@/components/ui/button";
import { Spinner } from "@/components/ui/feedback";

export function StartConversationButton({
  mode,
  label = "Start a conversation",
  variant = "primary",
  size = "md",
  className,
}: {
  mode: "anonymous" | "registered";
  label?: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const start = async () => {
    setPending(true);
    setError(null);
    try {
      const response = await fetch("/api/conversations", { method: "POST" });
      const payload = (await response.json().catch(() => null)) as
        | { ok?: boolean; message?: string; data?: { conversationId?: string } }
        | null;

      if (!response.ok || !payload?.ok || !payload.data?.conversationId) {
        setError(payload?.message ?? "We could not start a conversation. Please try again.");
        setPending(false);
        return;
      }

      const target =
        mode === "anonymous"
          ? `/talk/${payload.data.conversationId}`
          : `/messages/${payload.data.conversationId}`;
      router.push(target);
    } catch {
      setError("We could not reach the server. Check your connection and try again.");
      setPending(false);
    }
  };

  return (
    <div>
      <Button
        type="button"
        variant={variant}
        size={size}
        className={className}
        onClick={start}
        disabled={pending}
        data-testid="start-conversation"
      >
        {pending ? <Spinner /> : <MessageCirclePlus className="h-4 w-4" aria-hidden="true" />}
        {pending ? "Opening a private space…" : label}
      </Button>
      {error ? (
        <p role="alert" className="mt-2 text-xs font-medium text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
