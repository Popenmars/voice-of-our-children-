import { z } from "zod";

export const storyInputSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Title must be at least 3 characters.")
    .max(160, "Title must be 160 characters or fewer."),
  slug: z.string().trim().max(90).optional(),
  excerpt: z
    .string()
    .trim()
    .min(10, "Write a short summary of at least 10 characters.")
    .max(320, "Summary must be 320 characters or fewer."),
  content: z.string().min(1, "Write the article content."),
  categoryId: z.string().optional(),
  featured: z.boolean(),
  status: z.enum(["DRAFT", "PUBLISHED"]),
});

export type StoryInput = z.infer<typeof storyInputSchema>;

export const categoryInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Category name must be at least 2 characters.")
    .max(60, "Category name must be 60 characters or fewer."),
});

export const announcementInputSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Title must be at least 3 characters.")
    .max(160, "Title must be 160 characters or fewer."),
  body: z
    .string()
    .trim()
    .min(10, "Write at least 10 characters.")
    .max(5000, "Announcement must be 5000 characters or fewer."),
  pinned: z.boolean(),
  status: z.enum(["DRAFT", "PUBLISHED"]),
});

export type AnnouncementInput = z.infer<typeof announcementInputSchema>;
