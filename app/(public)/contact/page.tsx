import type { Metadata } from "next";
import Link from "next/link";
import { MessageCircle, ShieldAlert } from "lucide-react";
import {
  getContactSettings,
  getPublicContactTargets,
  getOrganisationProfile,
} from "@/lib/settings";
import { ContactChannels, SocialIconLinks } from "@/components/brand/contact-channels";
import { ContactForm } from "@/components/contact/contact-form";
import { buttonStyles } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Contact us",
  description:
    "Get in touch with our organisation by email, WhatsApp, Instagram, TikTok or through our contact form.",
};

export default async function ContactPage() {
  const [settings, profile] = await Promise.all([
    getContactSettings(),
    getOrganisationProfile(),
  ]);
  const targets = getPublicContactTargets(settings);

  return (
    <>
      <section className="border-b border-line bg-white">
        <div className="container-page py-12 sm:py-16">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">Contact</p>
          <h1 className="mt-3 max-w-3xl font-display text-4xl font-semibold leading-tight text-primary-deep sm:text-5xl">
            Get in touch with {profile.organisationName}
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted">
            Whether you have a question, want to partner with us, or simply need someone to talk
            to — we are here. Use the contact form or reach us through any of our channels.
          </p>
        </div>
      </section>

      <section className="container-page grid gap-8 py-12 sm:py-16 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="space-y-6">
          <div className="rounded-2xl border border-line bg-white p-6 shadow-card sm:p-7">
            <h2 className="font-display text-2xl font-semibold text-primary-deep">
              Contact details
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Our official channels are listed below. Tap any icon to open the destination.
            </p>
            <div className="mt-5">
              <ContactChannels />
            </div>
            <SocialIconLinks targets={targets} className="mt-5" />
          </div>

          <div className="rounded-2xl border border-gold/40 bg-gold-soft/70 p-6">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold text-ink">
                <ShieldAlert className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-display text-lg font-semibold text-primary-deep">
                  Need to talk about something personal?
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">
                  Our private messaging space lets you share what is on your mind anonymously or
                  from your own account.
                </p>
                <Link href="/talk" className={buttonStyles("primary", "sm", "mt-4")}>
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  Start a conversation
                </Link>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-danger/20 bg-danger-soft/60 p-6 text-sm leading-relaxed text-ink">
            <p className="font-semibold text-danger-dark">Not an emergency service</p>
            <p className="mt-1.5 text-muted">
              This website and its contact form are not monitored around the clock and must never
              be used for emergencies. If you or someone else is in immediate danger, contact your
              local emergency services straight away.
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-line bg-white p-6 shadow-card sm:p-8">
          <h2 className="font-display text-2xl font-semibold text-primary-deep">
            Send us a message
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Fill in the form and a member of our team will get back to you. Fields marked optional
            can be left blank.
          </p>
          <div className="mt-6">
            <ContactForm />
          </div>
        </div>
      </section>
    </>
  );
}
