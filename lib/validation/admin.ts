import { z } from "zod";

const optionalEmail = z.union([
  z.literal(""),
  z.string().trim().pipe(z.email("Enter a valid email address.")),
]);

const optionalWhatsApp = z.union([
  z.literal(""),
  z
    .string()
    .trim()
    .regex(
      /^\+?[\d\s()-]{7,20}$/,
      "Enter a valid WhatsApp number including the country code (e.g. +44 7700 900123) or a WhatsApp link (https://wa.me/...).",
    ),
  z
    .string()
    .trim()
    .url("Enter a valid WhatsApp link (https://wa.me/...).")
    .refine(
      (value) => {
        try {
          const url = new URL(value);
          return (
            url.protocol === "https:" &&
            /^(wa\.me|api\.whatsapp\.com|www\.whatsapp\.com)$/i.test(url.hostname)
          );
        } catch {
          return false;
        }
      },
      { message: "Enter a valid WhatsApp link (https://wa.me/...)." },
    ),
]);

const instagramUrl = z.union([
  z.literal(""),
  z
    .string()
    .trim()
    .url("Enter the full profile URL (https://...).")
    .refine(
      (value) => {
        try {
          const url = new URL(value);
          return (
            url.protocol === "https:" &&
            /^(www\.)?instagram\.com$/i.test(url.hostname) &&
            /^\/[A-Za-z0-9_.]+\/?$/.test(url.pathname)
          );
        } catch {
          return false;
        }
      },
      { message: "Enter a valid Instagram profile URL (https://www.instagram.com/username)." },
    ),
]);

const tiktokUrl = z.union([
  z.literal(""),
  z
    .string()
    .trim()
    .url("Enter the full profile URL (https://...).")
    .refine(
      (value) => {
        try {
          const url = new URL(value);
          return (
            url.protocol === "https:" &&
            /^(www\.)?tiktok\.com$/i.test(url.hostname) &&
            /^\/@[A-Za-z0-9_.]+\/?$/.test(url.pathname)
          );
        } catch {
          return false;
        }
      },
      { message: "Enter a valid TikTok profile URL (https://www.tiktok.com/@username)." },
    ),
]);

export const contactSettingsSchema = z.object({
  email: optionalEmail,
  phone: z.string().trim().max(40, "Phone must be 40 characters or fewer."),
  whatsappNumber: optionalWhatsApp,
  whatsappMessage: z.string().trim().max(200, "Message must be 200 characters or fewer."),
  instagramUrl,
  tiktokUrl,
  address: z.string().trim().max(300, "Address must be 300 characters or fewer."),
});

export type ContactSettingsInput = z.infer<typeof contactSettingsSchema>;

export const orgProfileSchema = z.object({
  organisationName: z
    .string()
    .trim()
    .min(2, "Organisation name must be at least 2 characters.")
    .max(100, "Organisation name must be 100 characters or fewer."),
  tagline: z.string().trim().max(140, "Tagline must be 140 characters or fewer."),
  heroHeadline: z.string().trim().max(140, "Headline must be 140 characters or fewer."),
  heroSubheadline: z.string().trim().max(320, "Subheadline must be 320 characters or fewer."),
  aboutIntro: z.string().trim().max(4000, "Introduction must be 4000 characters or fewer."),
  mission: z.string().trim().max(2000, "Mission must be 2000 characters or fewer."),
  vision: z.string().trim().max(2000, "Vision must be 2000 characters or fewer."),
  objectives: z
    .array(z.string().trim().min(2).max(300))
    .max(12, "Please keep to 12 objectives or fewer."),
  services: z
    .array(
      z.object({
        title: z.string().trim().min(2, "Service title is required.").max(80),
        description: z.string().trim().min(5, "Service description is required.").max(500),
      }),
    )
    .max(8, "Please keep to 8 services or fewer."),
  safeguardingProcedure: z
    .string()
    .trim()
    .max(6000, "Procedure must be 6000 characters or fewer."),
});

export type OrgProfileInput = z.infer<typeof orgProfileSchema>;

export const createAdminSchema = z.object({
  name: z.string().trim().min(2, "Enter a name.").max(80),
  email: z.string().trim().pipe(z.email("Enter a valid email address.")),
  password: z
    .string()
    .min(8, "Use at least 8 characters.")
    .max(72, "Password must be 72 characters or fewer.")
    .regex(/[A-Za-z]/, "Include at least one letter.")
    .regex(/\d/, "Include at least one number."),
});

export type CreateAdminInput = z.infer<typeof createAdminSchema>;
