"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2, X } from "lucide-react";
import { deleteConversationAction } from "@/actions/messaging";
import { Spinner } from "@/components/ui/feedback";

export function DeleteConversationButton({ conversationId }: { conversationId: string }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const remove = async () => {
    setPending(true);
    setError(null);
    try {
      const result = await deleteConversationAction(conversationId);
      if (!result.ok) {
        setError(result.message);
        return;
      }
      setConfirming(false);
      router.refresh();
    } catch {
      setError("Conversation could not be deleted. Please try again.");
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="flex shrink-0 flex-col items-end gap-1">
      {confirming ? (
        <div className="flex flex-wrap items-center justify-end gap-1.5">
          <span className="text-xs font-semibold text-danger-dark">Delete?</span>
          <button
            type="button"
            disabled={pending}
            onClick={() => void remove()}
            className="inline-flex h-8 items-center gap-1 rounded-full bg-danger px-3 text-xs font-bold text-white transition-colors hover:bg-danger-dark disabled:opacity-60"
          >
            {pending ? (
              <Spinner className="h-3.5 w-3.5" />
            ) : (
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {pending ? "Deleting…" : "Delete"}
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              setConfirming(false);
              setError(null);
            }}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-line bg-white text-muted transition-colors hover:bg-cream"
            aria-label="Cancel delete"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => {
            setError(null);
            setConfirming(true);
          }}
          className="inline-flex h-10 items-center gap-1.5 rounded-full border border-line bg-white px-3 text-xs font-semibold text-muted transition-colors hover:border-danger/40 hover:bg-danger-soft hover:text-danger-dark"
          aria-label="Delete this conversation"
          title="Delete conversation"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
          Delete
        </button>
      )}
      {error ? (
        <p className="max-w-44 text-right text-[0.68rem] font-medium text-danger">{error}</p>
      ) : null}
    </div>
  );
}
