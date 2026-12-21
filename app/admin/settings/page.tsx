import type { Metadata } from "next";
import Link from "next/link";
import { getContactEmail } from "@/lib/env";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { getContactSettings, getOrganisationProfile } from "@/lib/settings";
import type { ContactSettingsInput, OrgProfileInput } from "@/lib/validation/admin";
import { AdminPageHeader } from "@/components/admin/page-header";
import { ContactSettingsForm } from "@/components/admin/contact-settings-form";
import { OrgProfileForm } from "@/components/admin/org-profile-form";
import { AdminAccountsPanel } from "@/components/admin/admin-accounts-panel";

export const metadata: Metadata = {
  title: "Settings",
};

const sections = [
  { href: "#contact", label: "Contact details" },
  { href: "#organisation", label: "Organisation content" },
  { href: "#administrators", label: "Administrators" },
];

export default async function AdminSettingsPage() {
  const admin = await requireAdmin();

  const [contactSettings, profile, admins] = await Promise.all([
    getContactSettings(),
    getOrganisationProfile(),
    prisma.user.findMany({
      where: {
        role: { in: ["ADMIN", "SUPER_ADMIN"] },
        status: { not: "DELETED" },
      },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        createdAt: true,
        lastLoginAt: true,
      },
    }),
  ]);

  const fallbackEmail = getContactEmail();

  const contactDefaults: ContactSettingsInput = {
    email: contactSettings.email ?? "",
    phone: contactSettings.phone ?? "",
    whatsappNumber: contactSettings.whatsappNumber ?? "",
    whatsappMessage: contactSettings.whatsappMessage ?? "",
    instagramUrl: contactSettings.instagramUrl ?? "",
    tiktokUrl: contactSettings.tiktokUrl ?? "",
    address: contactSettings.address ?? "",
  };

  const orgDefaults: OrgProfileInput = profile;

  return (
    <>
      <AdminPageHeader
        title="Settings"
        description="Manage the contact details and organisation content shown on the public website, and look after administrator accounts."
      />

      <nav
        aria-label="Settings sections"
        className="mb-5 flex flex-wrap items-center gap-2"
      >
        {sections.map((section) => (
          <Link
            key={section.href}
            href={section.href}
            className="rounded-full border border-line bg-white px-3.5 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-primary/40 hover:text-primary"
          >
            {section.label}
          </Link>
        ))}
      </nav>

      <div className="space-y-6">
        <section id="contact" className="scroll-mt-24">
          <ContactSettingsForm defaults={contactDefaults} fallbackEmail={fallbackEmail} />
        </section>

        <section id="organisation" className="scroll-mt-24">
          <OrgProfileForm defaults={orgDefaults} />
        </section>

        <section id="administrators" className="scroll-mt-24">
          <AdminAccountsPanel
            admins={admins}
            currentAdminId={admin.id}
            canManage={admin.role === "SUPER_ADMIN"}
          />
        </section>
      </div>
    </>
  );
}
