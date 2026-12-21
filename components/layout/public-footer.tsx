import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { getContactSettings, getOrganisationProfile, getPublicContactTargets } from "@/lib/settings";
import { Logo } from "@/components/brand/logo";
import { SocialIconLinks } from "@/components/brand/contact-channels";

const exploreLinks = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About us" },
  { href: "/stories", label: "Wall of Stories" },
  { href: "/contact", label: "Contact" },
];

const supportLinks = [
  { href: "/talk", label: "Talk to us anonymously" },
  { href: "/talk/resume", label: "Resume a conversation" },
  { href: "/login", label: "Sign in" },
  { href: "/register", label: "Create an account" },
];

export async function PublicFooter() {
  const [settings, profile] = await Promise.all([
    getContactSettings(),
    getOrganisationProfile(),
  ]);
  const targets = getPublicContactTargets(settings);
  const year = new Date().getFullYear();

  return (
    <footer className="mt-20 bg-primary-deep text-white/80">
      <div className="container-page grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
        <div>
          <Logo variant="light" name={profile.organisationName} />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/70">
            {profile.tagline}. A welcoming place where children and young people can share
            what is on their mind and be heard.
          </p>
        </div>

        <div>
          <h2 className="font-sans text-xs font-bold uppercase tracking-[0.18em] text-gold">
            Explore
          </h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            {exploreLinks.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="transition-colors hover:text-white">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="font-sans text-xs font-bold uppercase tracking-[0.18em] text-gold">
            Support
          </h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            {supportLinks.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="transition-colors hover:text-white">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="font-sans text-xs font-bold uppercase tracking-[0.18em] text-gold">
            Contact
          </h2>
          <ul className="mt-4 space-y-3 text-sm">
            {targets.email ? (
              <li className="flex items-start gap-2.5">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
                <a href={`mailto:${targets.email}`} className="break-all transition-colors hover:text-white">
                  {targets.email}
                </a>
              </li>
            ) : null}
            {targets.phone ? (
              <li className="flex items-start gap-2.5">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
                <a
                  href={`tel:${targets.phone.replace(/[^\d+]/g, "")}`}
                  className="transition-colors hover:text-white"
                >
                  {targets.phone}
                </a>
              </li>
            ) : null}
            {targets.address ? (
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
                <span className="break-words">{targets.address}</span>
              </li>
            ) : null}
            {!targets.email && !targets.phone && !targets.address ? (
              <li>
                <Link href="/contact" className="transition-colors hover:text-white">
                  Send us a message
                </Link>
              </li>
            ) : null}
          </ul>
          <SocialIconLinks
            targets={targets}
            size="sm"
            className="mt-5 [&_a]:border-white/20 [&_a]:bg-transparent [&_a]:text-white [&_a:hover]:border-gold [&_a:hover]:bg-gold [&_a:hover]:text-primary-deep"
          />
          <Link
            href="/contact"
            className="mt-4 inline-block text-sm font-semibold text-gold underline-offset-4 hover:underline"
          >
            Contact form
          </Link>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="container-page flex flex-col gap-3 py-6 text-xs text-white/60 md:flex-row md:items-center md:justify-between">
          <p>
            © {year} {profile.organisationName}. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link href="/privacy" className="transition-colors hover:text-white">
              Privacy Policy
            </Link>
            <Link href="/terms" className="transition-colors hover:text-white">
              Terms of Service
            </Link>
            <span className="text-white/40">
              Quick Exit closes this tab where your browser allows it and does not clear your
              browser history.
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
