import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getClientIp } from "@/lib/ip";
import { rateLimit, rateLimitMessage } from "@/lib/rate-limit";
import { hasValidOrigin } from "@/lib/security";
import {
  addAnonymousToken,
  hashAnonymousToken,
} from "@/lib/auth/anonymous";
import { resumeConversationSchema } from "@/lib/validation/messaging";

export async function POST(request: Request) {
  if (!hasValidOrigin(request)) {
    return NextResponse.json({ ok: false, message: "Invalid request origin." }, { status: 403 });
  }

  const ip = getClientIp(request.headers);
  const limit = rateLimit(`anon-resume:${ip}`, 10, 15 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, message: rateLimitMessage(limit.retryAfterSeconds) },
      { status: 429 },
    );
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ ok: false, message: "Invalid request." }, { status: 400 });
  }

  const parsed = resumeConversationSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: "Enter a valid access code." },
      { status: 400 },
    );
  }

  const conversation = await prisma.conversation.findFirst({
    where: {
      type: "ANONYMOUS",
      anonTokenHash: hashAnonymousToken(parsed.data.code),
    },
    select: { id: true },
  });

  if (!conversation) {
    return NextResponse.json(
      { ok: false, message: "No conversation was found for that access code." },
      { status: 404 },
    );
  }

  await addAnonymousToken(parsed.data.code);

  return NextResponse.json({ ok: true, data: { conversationId: conversation.id } });
}
