import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth/session";
import {
  addAnonymousToken,
  generateAnonymousToken,
  hashAnonymousToken,
} from "@/lib/auth/anonymous";
import { getClientIp } from "@/lib/ip";
import { rateLimit, rateLimitMessage } from "@/lib/rate-limit";
import { hasValidOrigin } from "@/lib/security";

export async function POST(request: Request) {
  if (!hasValidOrigin(request)) {
    return NextResponse.json({ ok: false, message: "Invalid request origin." }, { status: 403 });
  }

  const ip = getClientIp(request.headers);
  const session = await getSession();

  if (session) {
    const limit = rateLimit(`conversation-new:user:${session.id}`, 20, 60 * 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json(
        { ok: false, message: rateLimitMessage(limit.retryAfterSeconds) },
        { status: 429 },
      );
    }

    const conversation = await prisma.conversation.create({
      data: { type: "REGISTERED", userId: session.id, status: "OPEN" },
      select: { id: true },
    });

    return NextResponse.json({ ok: true, data: { conversationId: conversation.id } });
  }

  const limit = rateLimit(`conversation-new:anon:${ip}`, 10, 60 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, message: rateLimitMessage(limit.retryAfterSeconds) },
      { status: 429 },
    );
  }

  const token = generateAnonymousToken();
  const conversation = await prisma.conversation.create({
    data: {
      type: "ANONYMOUS",
      anonTokenHash: hashAnonymousToken(token),
      status: "OPEN",
    },
    select: { id: true },
  });

  await addAnonymousToken(token);

  return NextResponse.json({ ok: true, data: { conversationId: conversation.id } });
}
