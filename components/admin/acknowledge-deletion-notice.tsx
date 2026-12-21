"use client";

import { useEffect, useRef } from "react";
import { acknowledgeConversationDeletionNoticeAction } from "@/actions/admin/conversations";

export function AcknowledgeDeletionNotice({ conversationId }: { conversationId: string }) {
  const startedRef = useRef(false);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    void acknowledgeConversationDeletionNoticeAction(conversationId).catch(() => undefined);
  }, [conversationId]);

  return null;
}
