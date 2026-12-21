import { z } from "zod";
import { MAX_MESSAGE_LENGTH } from "@/lib/constants";

export const sendMessageSchema = z.object({
  body: z
    .string()
    .trim()
    .max(MAX_MESSAGE_LENGTH, `Messages must be ${MAX_MESSAGE_LENGTH} characters or fewer.`)
    .optional(),
});

export const editMessageSchema = z.object({
  body: z
    .string()
    .trim()
    .max(MAX_MESSAGE_LENGTH, `Messages must be ${MAX_MESSAGE_LENGTH} characters or fewer.`),
});

export const resumeConversationSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9_-]{43}$/, "Enter a valid access code."),
});

export const conversationUpdateSchema = z.object({
  status: z.enum(["OPEN", "PENDING", "RESOLVED"]).optional(),
  safeguardingFlag: z.boolean().optional(),
  safeguardingNote: z.string().trim().max(1000).optional(),
});

export type ConversationUpdateInput = z.infer<typeof conversationUpdateSchema>;
