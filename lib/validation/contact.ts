import { z } from "zod";

const optionalEmail = z.union([
  z.literal(""),
  z.string().trim().pipe(z.email("Enter a valid email address.")),
]);

export const contactFormSchema = z.object({
  name: z.string().trim().max(100, "Name must be 100 characters or fewer.").optional(),
  email: optionalEmail.optional(),
  subject: z
    .string()
    .trim()
    .min(3, "Please add a short subject (at least 3 characters).")
    .max(140, "Subject must be 140 characters or fewer."),
  message: z
    .string()
    .trim()
    .min(10, "Please write at least 10 characters.")
    .max(4000, "Message must be 4000 characters or fewer."),
  website: z.string().max(200).optional(),
  startedAt: z.number().optional(),
});

export type ContactFormInput = z.infer<typeof contactFormSchema>;
