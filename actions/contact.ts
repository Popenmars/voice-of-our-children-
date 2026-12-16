"use server";

import { headers } from "next/headers";
import { prisma } from "@/lib/db";
import { getClientIp, hashIp } from "@/lib/ip";
import { getContactEmail } from "@/lib/env";
import { rateLimit, rateLimitMessage } from "@/lib/rate-limit";
import { actionFail, actionOk, type ActionResult } from "@/lib/action-result";
import { contactFormSchema, type ContactFormInput } from "@/lib/validation/contact";
import { fieldErrorsFromZod, firstFieldError } from "@/lib/validation/common";
import { buildContactNotificationEmail, sendEmail } from "@/lib/email";
import { publishRealtime } from "@/lib/realtime";

const MIN_FILL_TIME_MS = 2000;

export async function submitContactFormAction(input: ContactFormInput): Promise<ActionResult> {
  const ip = getClientIp(await headers());
  const limit = rateLimit(`contact:${ip}`, 5, 10 * 60 * 1000);
  if (!limit.allowed) return actionFail(rateLimitMessage(limit.retryAfterSeconds));

  const parsed = contactFormSchema.safeParse(input);
  if (!parsed.success) {
    return actionFail(firstFieldError(parsed.error), fieldErrorsFromZod(parsed.error));
  }

  const data = parsed.data;

  if (data.website && data.website.trim().length > 0) {
    return actionOk(undefined, "Thank you — your message has been sent.");
  }

  if (data.startedAt && Date.now() - data.startedAt < MIN_FILL_TIME_MS) {
    return actionFail("The form was submitted too quickly. Please try again.");
  }

  let enquiryId: string;
  try {
    const enquiry = await prisma.contactEnquiry.create({
      data: {
        name: data.name?.trim() || null,
        email: data.email || null,
        subject: data.subject,
        message: data.message,
        ipHash: hashIp(ip),
      },
      select: { id: true },
    });
    enquiryId = enquiry.id;
  } catch (error) {
    console.error("[contact] Failed to store enquiry:", (error as Error).message);
    return actionFail("We could not send your message right now. Please try again in a moment.");
  }

  const settings = await prisma.contactSettings.findUnique({
    where: { id: "default" },
    select: { email: true },
  });
  const recipient = settings?.email?.trim() || getContactEmail();

  if (recipient) {
    await sendEmail({
      to: recipient,
      subject: `[Website enquiry] ${data.subject}`,
      html: buildContactNotificationEmail({
        name: data.name,
        email: data.email,
        subject: data.subject,
        message: data.message,
        reference: enquiryId,
      }),
      text: `New website enquiry (${enquiryId})\nName: ${data.name || "Not provided"}\nEmail: ${data.email || "Not provided"}\nSubject: ${data.subject}\n\n${data.message}`,
      replyTo: data.email || undefined,
    });
  } else {
    console.warn("[contact] No organisation email is configured — enquiry stored for admin review only.");
  }

  publishRealtime({ type: "enquiry:new" });

  return actionOk(
    undefined,
    "Thank you — your message has been sent. We will get back to you as soon as we can.",
  );
}
