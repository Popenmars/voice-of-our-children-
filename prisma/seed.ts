import "dotenv/config";
import net from "node:net";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../lib/generated/prisma/client";
import {
  DEFAULT_CONTACT_EMAIL,
  DEFAULT_INSTAGRAM_URL,
  DEFAULT_TIKTOK_URL,
  DEFAULT_WHATSAPP_URL,
} from "../lib/constants";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is required to seed the database.");
}

net.setDefaultAutoSelectFamilyAttemptTimeout(1500);
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

const categories = [
  { name: "Success Stories", slug: "success-stories", description: "Journeys of progress and hope." },
  { name: "Testimonials", slug: "testimonials", description: "Words shared by the people we support." },
  { name: "Announcements", slug: "announcements", description: "News and important updates." },
  { name: "Educational Articles", slug: "educational-articles", description: "Guidance for children, families and communities." },
  { name: "Organisation Updates", slug: "organisation-updates", description: "What is happening inside our organisation." },
];

async function main() {
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD;
  const adminName = process.env.ADMIN_NAME?.trim() || "Administrator";

  if (adminEmail && adminPassword) {
    const passwordHash = await bcrypt.hash(adminPassword, 12);
    await prisma.user.upsert({
      where: { email: adminEmail },
      update: {
        role: "SUPER_ADMIN",
        status: "ACTIVE",
        passwordHash,
      },
      create: {
        email: adminEmail,
        name: adminName,
        passwordHash,
        role: "SUPER_ADMIN",
        status: "ACTIVE",
      },
    });
    console.log(`Administrator ready: ${adminEmail}`);
  } else {
    console.warn("ADMIN_EMAIL / ADMIN_PASSWORD not set — skipped administrator seed.");
  }

  for (const category of categories) {
    await prisma.storyCategory.upsert({
      where: { slug: category.slug },
      update: { name: category.name, description: category.description },
      create: category,
    });
  }
  console.log(`Story categories ready: ${categories.length}`);

  const services = [
    {
      title: "A listening ear",
      description:
        "A confidential space where children and young people can share what is on their mind, at their own pace.",
    },
    {
      title: "Practical guidance",
      description:
        "Support with school, family and personal challenges, with clear next steps and someone to talk things through.",
    },
    {
      title: "Family and community support",
      description:
        "Working alongside families and communities so that every child feels safe, valued and understood.",
    },
    {
      title: "Stories of hope",
      description:
        "A public Wall of Stories where approved experiences, updates and educational articles can encourage others.",
    },
  ];

  await prisma.organisationProfile.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      organisationName: "Voice of Our Children",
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
      services,
      safeguardingProcedure:
        "Our safeguarding lead reviews every concern raised through the platform. Where a child may be at risk of harm, the team follows our safeguarding policy and involves the appropriate statutory agencies without delay. All safeguarding decisions are recorded in the audit log. This platform is not an emergency service.",
    },
  });

  await prisma.contactSettings.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      email: process.env.CONTACT_EMAIL?.trim() || DEFAULT_CONTACT_EMAIL,
      whatsappNumber: DEFAULT_WHATSAPP_URL,
      instagramUrl: DEFAULT_INSTAGRAM_URL,
      tiktokUrl: DEFAULT_TIKTOK_URL,
    },
  });

  console.log("Organisation profile and contact settings ready.");
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
