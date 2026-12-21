import { NextResponse } from "next/server";
import { getClientIp } from "@/lib/ip";
import { rateLimit, rateLimitMessage } from "@/lib/rate-limit";
import { hasValidOrigin } from "@/lib/security";
import { publishRealtime } from "@/lib/realtime";
import { getConversationForViewer } from "@/lib/messaging/access";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteContext) {
  if (!hasValidOrigin(request)) {
    return NextResponse.json({ ok: false, message: "Invalid request origin." }, { status: 403 });
  }

  const { id } = await context.params;
  const access = await getConversationForViewer(id);
  if (!access) {
    return NextResponse.json({ ok: false, message: "Conversation not found." }, { status: 404 });
  }

  const ip = getClientIp(request.headers);
  const limit = rateLimit(`typing:${ip}:${id}`, 120, 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, message: rateLimitMessage(limit.retryAfterSeconds) },
      { status: 429 },
    );
  }

  let typing = false;
  try {
    const payload = (await request.json()) as { typing?: unknown };
    typing = payload?.typing === true;
  } catch {
    // malformed body is treated as "stopped typing"
  }

  const { viewer, conversation } = access;
  publishRealtime({
    type: "typing",
    conversationId: id,
    actor: viewer.kind === "admin" ? "admin" : "user",
    typing,
    userId: conversation.userId,
    anonHash: conversation.anonTokenHash,
  });

  return NextResponse.json({ ok: true });
}
