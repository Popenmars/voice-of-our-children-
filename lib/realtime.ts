import "server-only";
import { EventEmitter } from "node:events";

export type RealtimeEvent = {
  type:
    | "message:new"
    | "conversation:update"
    | "conversation:deleted"
    | "enquiry:new"
    | "typing";
  conversationId?: string;
  userId?: string | null;
  anonHash?: string | null;
  actor?: "admin" | "user";
  typing?: boolean;
  at: number;
};

const globalForRealtime = globalThis as unknown as { __vocRealtime?: EventEmitter };

const emitter = globalForRealtime.__vocRealtime ?? new EventEmitter();
emitter.setMaxListeners(500);
globalForRealtime.__vocRealtime = emitter;

export function publishRealtime(event: Omit<RealtimeEvent, "at">): void {
  emitter.emit("event", { ...event, at: Date.now() } satisfies RealtimeEvent);
}

export function subscribeRealtime(listener: (event: RealtimeEvent) => void): () => void {
  emitter.on("event", listener);
  return () => {
    emitter.off("event", listener);
  };
}
