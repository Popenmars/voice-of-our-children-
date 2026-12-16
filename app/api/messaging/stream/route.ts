import { getSession, isAdminRole } from "@/lib/auth/session";
import { getAnonymousTokenHashes } from "@/lib/auth/anonymous";
import { subscribeRealtime } from "@/lib/realtime";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  const session = await getSession();
  const anonHashes = session ? [] : await getAnonymousTokenHashes();

  if (!session && anonHashes.length === 0) {
    return new Response("Unauthorized", { status: 401 });
  }

  const isAdmin = session ? isAdminRole(session.role) : false;
  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let closed = false;

      const send = (payload: string) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(payload));
        } catch {
          closed = true;
        }
      };

      send(`data: ${JSON.stringify({ type: "connected" })}\n\n`);

      const unsubscribe = subscribeRealtime((event) => {
        if (isAdmin) {
          send(`data: ${JSON.stringify(event)}\n\n`);
          return;
        }
        if (session && event.userId === session.id) {
          send(`data: ${JSON.stringify(event)}\n\n`);
          return;
        }
        if (!session && event.anonHash && anonHashes.includes(event.anonHash)) {
          send(`data: ${JSON.stringify(event)}\n\n`);
        }
      });

      const heartbeat = setInterval(() => {
        send(`: ping\n\n`);
      }, 20_000);

      const cleanup = () => {
        if (closed) return;
        closed = true;
        clearInterval(heartbeat);
        unsubscribe();
        try {
          controller.close();
        } catch {
          // already closed
        }
      };

      request.signal.addEventListener("abort", cleanup);
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
