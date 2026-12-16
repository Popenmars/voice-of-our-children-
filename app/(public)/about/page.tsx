import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Compass, Flag, HeartHandshake, ListChecks, ShieldCheck, Target } from "lucide-react";
import { getOrganisationProfile } from "@/lib/settings";
import { buttonStyles } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "About us",
  description:
    "Learn about our mission, vision, objectives and the services we provide for children and young people.",
};

export default async function AboutPage() {
  const profile = await getOrganisationProfile();

  return (
    <>
      <section className="relative overflow-hidden border-b border-line bg-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-28 h-80 w-80 rounded-full bg-primary-soft blur-3xl"
        />
        <div className="container-page relative py-14 sm:py-20">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">About us</p>
          <h1 className="mt-3 max-w-3xl font-display text-4xl font-semibold leading-tight text-primary-deep sm:text-5xl">
            {profile.tagline}
          </h1>
          <p className="mt-5 max-w-3xl text-base leading-relaxed text-muted sm:text-lg">
            {profile.aboutIntro}
          </p>
        </div>
      </section>

      <section className="container-page py-14 sm:py-16">
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-line bg-white p-7 shadow-card sm:p-8">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary text-white">
              <Target className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="mt-4 font-display text-2xl font-semibold text-primary-deep">
              Our mission
            </h2>
            <p className="mt-3 whitespace-pre-line text-base leading-relaxed text-muted">
              {profile.mission}
            </p>
          </div>

          <div className="rounded-2xl border border-gold/30 bg-gold-soft/60 p-7 shadow-card sm:p-8">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gold text-ink">
              <Compass className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="mt-4 font-display text-2xl font-semibold text-primary-deep">
              Our vision
            </h2>
            <p className="mt-3 whitespace-pre-line text-base leading-relaxed text-muted">
              {profile.vision}
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1.1fr]">
          <div className="rounded-2xl border border-line bg-white p-7 shadow-card sm:p-8">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary-soft text-primary">
              <ListChecks className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="mt-4 font-display text-2xl font-semibold text-primary-deep">
              Our objectives
            </h2>
            <ul className="mt-4 space-y-3">
              {profile.objectives.map((objective) => (
                <li key={objective} className="flex items-start gap-3 text-sm leading-relaxed text-ink">
                  <span className="mt-1.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
                    <Flag className="h-3 w-3" aria-hidden="true" />
                  </span>
                  <span>{objective}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-line bg-white p-7 shadow-card sm:p-8">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gold-soft text-gold">
              <HeartHandshake className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="mt-4 font-display text-2xl font-semibold text-primary-deep">
              What we offer
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {profile.services.map((service) => (
                <div key={service.title} className="rounded-xl bg-cream/70 p-4">
                  <h3 className="font-display text-lg font-semibold text-primary-deep">
                    {service.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted">
                    {service.description}
                  </p>
                </div>
              ))}
              {profile.services.length === 0 ? (
                <p className="text-sm text-muted">Service information will appear here soon.</p>
              ) : null}
            </div>
          </div>
        </div>

        <div className="mt-6 rounded-2xl bg-primary-deep p-7 text-white sm:p-9">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 text-gold">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2 className="mt-4 font-display text-2xl font-semibold">
                Safeguarding comes first
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-white/75">
                {profile.safeguardingProcedure ||
                  "Our safeguarding lead reviews every concern raised through the platform and follows our safeguarding policy to involve the appropriate agencies whenever a child may be at risk."}
              </p>
            </div>
            <div className="flex shrink-0 flex-col gap-3 sm:flex-row lg:flex-col">
              <Link href="/talk" className={buttonStyles("gold", "md")}>
                Start a conversation
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/contact"
                className={buttonStyles("ghost", "md", "border border-white/25 text-white hover:bg-white/10")}
              >
                Contact us
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
