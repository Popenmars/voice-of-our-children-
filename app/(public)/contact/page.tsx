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
        <div className="container-page py-10 sm:py-14 lg:py-16">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">Contact</p>
          <h1 className="mt-3 max-w-3xl font-display text-3xl font-semibold leading-tight text-primary-deep sm:text-4xl lg:text-5xl">
            Get in touch with {profile.organisationName}
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
            Whether you have a question, want to partner with us, or simply need someone to talk
            to — we are here. Use the contact form or reach us through any of our channels.
          </p>
        </div>
      </section>

      <section className="container-page grid items-start gap-6 py-10 sm:gap-8 sm:py-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-8 lg:py-16 xl:gap-12">
        <div className="min-w-0 space-y-5 sm:space-y-6">
          <div className="rounded-2xl border border-line bg-white p-5 shadow-card sm:p-6 lg:p-7">
            <h2 className="font-display text-xl font-semibold text-primary-deep sm:text-2xl">
              Contact details
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Our official channels are listed below. Tap any icon to open the destination.
            </p>
            <div className="mt-5">
              <ContactChannels />
            </div>
            <div className="mt-5 border-t border-line pt-5">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">
                Follow us
              </p>
              <SocialIconLinks targets={targets} className="mt-3" size="sm" />
            </div>
          </div>

          <div className="rounded-2xl border border-gold/40 bg-gold-soft/70 p-5 sm:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold text-ink">
                <ShieldAlert className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 className="font-display text-lg font-semibold text-primary-deep">
                  Need to talk about something personal?
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">
                  Our private messaging space lets you share what is on your mind anonymously or
                  from your own account.
                </p>
                <Link href="/talk" className={buttonStyles("primary", "sm", "mt-4 w-full sm:w-auto")}>
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  Start a conversation
                </Link>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-danger/20 bg-danger-soft/60 p-5 text-sm leading-relaxed text-ink sm:p-6">
            <p className="font-semibold text-danger-dark">Not an emergency service</p>
            <p className="mt-1.5 text-muted">
              This website and its contact form are not monitored around the clock and must never
              be used for emergencies. If you or someone else is in immediate danger, contact your
              local emergency services straight away.
            </p>
          </div>
        </div>

        <div className="min-w-0 rounded-2xl border border-line bg-white p-5 shadow-card sm:p-7 lg:p-8">
          <h2 className="font-display text-xl font-semibold text-primary-deep sm:text-2xl">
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
