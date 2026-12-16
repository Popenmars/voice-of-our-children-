"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const links = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/stories", label: "Wall of Stories" },
  { href: "/contact", label: "Contact" },
];

export function NavLinks({
  variant = "desktop",
  onNavigate,
}: {
  variant?: "desktop" | "mobile";
  onNavigate?: () => void;
}) {
  const pathname = usePathname();

  return (
    <>
      {links.map((link) => {
        const active =
          link.href === "/"
            ? pathname === "/"
            : pathname === link.href || pathname.startsWith(`${link.href}/`);

        return (
          <Link
            key={link.href}
            href={link.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              variant === "desktop"
                ? "rounded-full px-4 py-2 text-sm font-semibold transition-colors"
                : "flex items-center rounded-xl px-4 py-3 text-base font-semibold transition-colors",
              active
                ? variant === "desktop"
                  ? "bg-primary-soft text-primary-deep"
                  : "bg-primary-soft text-primary-deep"
                : "text-ink hover:bg-black/5",
            )}
          >
            {link.label}
          </Link>
        );
      })}
    </>
  );
}
