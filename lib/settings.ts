import { cache } from "react";
import { prisma } from "@/lib/db";
import {
  APP_NAME,
  DEFAULT_CONTACT_EMAIL,
  DEFAULT_INSTAGRAM_URL,
  DEFAULT_TIKTOK_URL,
  DEFAULT_WHATSAPP_URL,
} from "@/lib/constants";

export type ServiceItem = { title: string; description: string };

export type PublicContactSettings = {
  email: string | null;
  phone: string | null;
  whatsappNumber: string | null;
  whatsappMessage: string | null;
  instagramUrl: string | null;
  tiktokUrl: string | null;
  address: string | null;
};

export type PublicOrgProfile = {
  organisationName: string;
  tagline: string;
  heroHeadline: string;
  heroSubheadline: string;
  aboutIntro: string;
  mission: string;
  vision: string;
  objectives: string[];
  services: ServiceItem[];
  safeguardingProcedure: string;
};

const DEFAULT_PROFILE: PublicOrgProfile = {
  organisationName: APP_NAME,
  tagline: "A safe place for every child to be heard",
  heroHeadline: "Every voice matters. Every story deserves to be heard.",
  heroSubheadline:
    "Speak openly with our team — anonymously or from your own account. We listen, we respond, and we stay alongside you.",
  aboutIntro:
    "Voice of Our Children is a child communication and support organisation. We exist to give children and young people a safe, welcoming place to share their experiences, ask for help and feel understood.",
  mission:
    "To listen to children with respect and care, offer timely support, and make sure every young person knows that their voice matters.",
  vision:
    "A world where every child feels safe, heard and supported, and where seeking help is always met with compassion.",
  objectives: [
    "Provide a confidential channel through which children and young people can communicate with our team.",
    "Respond to every message with care, respect and appropriate safeguarding action.",
    "Share approved stories, learning and updates that inform and encourage our community.",
    "Work with families, schools and partners to strengthen the support around each child.",
  ],
  services: [],
  safeguardingProcedure: "",
};

function parseServices(value: unknown): ServiceItem[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (
      item &&
      typeof item === "object" &&
      "title" in item &&
      "description" in item &&
      typeof item.title === "string" &&
      typeof item.description === "string"
    ) {
      return [{ title: item.title, description: item.description }];
    }
    return [];
  });
}

export const getOrganisationProfile = cache(async (): Promise<PublicOrgProfile> => {
  const row = await prisma.organisationProfile.findUnique({ where: { id: "default" } });
  if (!row) return DEFAULT_PROFILE;

  return {
    organisationName: row.organisationName || DEFAULT_PROFILE.organisationName,
    tagline: row.tagline || DEFAULT_PROFILE.tagline,
    heroHeadline: row.heroHeadline || DEFAULT_PROFILE.heroHeadline,
    heroSubheadline: row.heroSubheadline || DEFAULT_PROFILE.heroSubheadline,
    aboutIntro: row.aboutIntro || DEFAULT_PROFILE.aboutIntro,
    mission: row.mission || DEFAULT_PROFILE.mission,
    vision: row.vision || DEFAULT_PROFILE.vision,
    objectives: row.objectives.length > 0 ? row.objectives : DEFAULT_PROFILE.objectives,
    services: parseServices(row.services),
    safeguardingProcedure: row.safeguardingProcedure,
  };
});

export const getContactSettings = cache(async (): Promise<PublicContactSettings> => {
  const row = await prisma.contactSettings.findUnique({ where: { id: "default" } });
  return {
    email: row?.email?.trim() || DEFAULT_CONTACT_EMAIL,
    phone: row?.phone?.trim() || null,
    whatsappNumber: row?.whatsappNumber?.trim() || DEFAULT_WHATSAPP_URL,
    whatsappMessage: row?.whatsappMessage?.trim() || null,
    instagramUrl: row?.instagramUrl?.trim() || DEFAULT_INSTAGRAM_URL,
    tiktokUrl: row?.tiktokUrl?.trim() || DEFAULT_TIKTOK_URL,
    address: row?.address?.trim() || null,
  };
});

export function buildWhatsAppUrl(number: string, message?: string | null): string {
  const trimmed = number.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  const digits = trimmed.replace(/[^\d]/g, "");
  const base = `https://wa.me/${digits}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

export function getPublicContactTargets(settings: PublicContactSettings) {
  return {
    email: settings.email,
    phone: settings.phone,
    whatsappUrl: settings.whatsappNumber
      ? buildWhatsAppUrl(settings.whatsappNumber, settings.whatsappMessage)
      : null,
    instagramUrl: settings.instagramUrl,
    tiktokUrl: settings.tiktokUrl,
    address: settings.address,
  };
}

export type PublicContactTargets = ReturnType<typeof getPublicContactTargets>;
