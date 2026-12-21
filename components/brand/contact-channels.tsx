import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { cn } from "@/lib/utils";
import { getContactSettings, getPublicContactTargets } from "@/lib/settings";
import {
  InstagramIcon,
  TikTokIcon,
  WhatsAppIcon,
} from "@/components/brand/social-icons";

export function SocialIconLinks({
  targets,
  className = "",
  size = "md",
}: {
  targets: {
    whatsappUrl: string | null;
    instagramUrl: string | null;
    tiktokUrl: string | null;
  };
  className?: string;
  size?: "sm" | "md";
}) {
  const links = [
    targets.whatsappUrl
      ? { href: targets.whatsappUrl, label: "Chat with us on WhatsApp", Icon: WhatsAppIcon }
      : null,
    targets.instagramUrl
      ? { href: targets.instagramUrl, label: "Follow us on Instagram", Icon: InstagramIcon }
      : null,
    targets.tiktokUrl
      ? { href: targets.tiktokUrl, label: "Follow us on TikTok", Icon: TikTokIcon }
      : null,
  ].filter((link): link is NonNullable<typeof link> => link !== null);

  if (links.length === 0) return null;

  const dimensions = size === "sm" ? "h-9 w-9" : "h-11 w-11";
  const iconDimensions = size === "sm" ? "h-4 w-4" : "h-5 w-5";

  return (
    <div className={`flex flex-wrap items-center gap-2.5 ${className}`}>
      {links.map(({ href, label, Icon }) => (
        <a
          key={label}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={label}
          title={label}
          className={`inline-flex ${dimensions} items-center justify-center rounded-full border border-line bg-transparent text-primary shadow-sm transition-colors hover:border-gold hover:bg-gold hover:text-primary-deep`}
        >
          <Icon className={iconDimensions} />
        </a>
      ))}
    </div>
  );
}

export async function ContactChannels({
  compact = false,
  tone = "light",
}: {
  compact?: boolean;
  tone?: "light" | "dark";
}) {
  const settings = await getContactSettings();
  const targets = getPublicContactTargets(settings);

  const channels = [
    targets.email
      ? {
          key: "email",
          label: "Email",
          value: targets.email,
          href: `mailto:${targets.email}`,
          Icon: Mail,
          external: false,
        }
      : null,
    targets.phone
      ? {
          key: "phone",
          label: "Phone",
          value: targets.phone,
          href: `tel:${targets.phone.replace(/[^\d+]/g, "")}`,
          Icon: Phone,
          external: false,
        }
      : null,
    targets.whatsappUrl
      ? {
          key: "whatsapp",
          label: "WhatsApp",
          value: "Message us on WhatsApp",
          href: targets.whatsappUrl,
          Icon: WhatsAppIcon,
          external: true,
        }
      : null,
    targets.instagramUrl
      ? {
          key: "instagram",
          label: "Instagram",
          value: "Follow us on Instagram",
          href: targets.instagramUrl,
          Icon: InstagramIcon,
          external: true,
        }
      : null,
    targets.tiktokUrl
      ? {
          key: "tiktok",
          label: "TikTok",
          value: "Follow us on TikTok",
          href: targets.tiktokUrl,
          Icon: TikTokIcon,
          external: true,
        }
      : null,
    targets.address
      ? {
          key: "address",
          label: "Address",
          value: targets.address,
          href: null,
          Icon: MapPin,
          external: false,
        }
      : null,
  ].filter((channel): channel is NonNullable<typeof channel> => channel !== null);

  if (channels.length === 0) {
    return (
      <p className="text-sm leading-relaxed text-muted">
        Our contact details are being updated. Please check back soon, or{" "}
        <Link href="/contact" className="font-semibold text-primary underline underline-offset-2">
          use our contact form
        </Link>
        .
      </p>
    );
  }

  if (compact) {
    const iconClasses =
      tone === "dark"
        ? "border-white/20 bg-transparent text-white group-hover:border-gold group-hover:bg-gold group-hover:text-primary-deep"
        : "border-line bg-transparent text-primary group-hover:border-gold group-hover:bg-gold group-hover:text-primary-deep";
    const labelClasses = tone === "dark" ? "text-white/60" : "text-muted";
    const valueClasses =
      tone === "dark"
        ? "text-white group-hover:text-gold"
        : "text-ink group-hover:text-primary";

    return (
      <ul className="space-y-2.5">
        {channels.map(({ key, label, value, href, Icon, external }) => {
          const content = (
            <>
              <span
                className={cn(
                  "flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition-colors duration-200",
                  iconClasses,
                )}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span
                  className={cn(
                    "block text-[0.68rem] font-semibold uppercase tracking-wide",
                    labelClasses,
                  )}
                >
                  {label}
                </span>
                <span
                  className={cn(
                    "block break-words text-sm font-medium transition-colors duration-200",
                    valueClasses,
                  )}
                >
                  {value}
                </span>
              </span>
            </>
          );

          return (
            <li key={key}>
              {href ? (
                <a
                  href={href}
                  {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  className={cn(
                    "group flex items-start gap-3 rounded-xl py-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2",
                    tone === "dark"
                      ? "focus-visible:ring-gold/60"
                      : "focus-visible:ring-primary/40",
                  )}
                >
                  {content}
                </a>
              ) : (
                <div className="group flex items-start gap-3 py-0.5">{content}</div>
              )}
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {channels.map(({ key, label, value, href, Icon, external }) => {
        const inner = (
          <>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-transparent text-primary transition-colors duration-200 group-hover:border-gold group-hover:bg-gold group-hover:text-primary-deep sm:h-11 sm:w-11">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[0.68rem] font-semibold uppercase tracking-wide text-muted">
                {label}
              </span>
              <span className="mt-0.5 block break-words text-sm font-semibold text-ink">
                {value}
              </span>
            </span>
          </>
        );

        return href ? (
          <a
            key={key}
            href={href}
            {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            className="group flex h-full items-start gap-3 rounded-2xl border border-line bg-white p-3.5 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-gold/60 hover:shadow-md sm:gap-3.5 sm:p-4"
          >
            {inner}
          </a>
        ) : (
          <div
            key={key}
            className="group flex h-full items-start gap-3 rounded-2xl border border-line bg-white p-3.5 shadow-card sm:gap-3.5 sm:p-4"
          >
            {inner}
          </div>
        );
      })}
    </div>
  );
}
