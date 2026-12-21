"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { Menu, ShieldCheck, X } from "lucide-react";
import { buttonStyles } from "@/components/ui/button";
import { LogoutButton } from "@/components/layout/logout-button";
import { NavLinks } from "@/components/layout/nav-links";

type HeaderSession = {
  name: string | null;
  role: "USER" | "ADMIN" | "SUPER_ADMIN";
} | null;

export function MobileNav({ session }: { session: HeaderSession }) {
  const [openPath, setOpenPath] = useState<string | null>(null);
  const pathname = usePathname();
  const open = openPath === pathname;
  const close = () => setOpenPath(null);
  const isAdmin = session?.role === "ADMIN" || session?.role === "SUPER_ADMIN";

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenPath(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    const desktop = window.matchMedia("(min-width: 768px)");
    const onChange = () => {
      if (desktop.matches) setOpenPath(null);
    };
    onChange();
    desktop.addEventListener("change", onChange);
    return () => {
      document.body.style.overflow = "";
      desktop.removeEventListener("change", onChange);
    };
  }, [open]);

  return (
    <div className="md:hidden">
      <button
        type="button"
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        aria-controls="mobile-menu"
        onClick={() => setOpenPath(open ? null : pathname)}
        className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white text-primary-deep shadow-sm"
      >
        {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>

      {open && typeof document !== "undefined"
        ? createPortal(
            <div
              id="mobile-menu"
              className="fixed inset-x-0 top-16 bottom-0 z-50 overflow-y-auto border-t border-line bg-cream px-4 pb-8 pt-4 shadow-2xl sm:top-[4.5rem]"
            >
              <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
                <NavLinks variant="mobile" onNavigate={close} />
              </nav>

              <div className="mt-5 flex flex-col gap-2.5 border-t border-line pt-5">
                {session ? (
                  <>
                    <Link
                      href="/messages"
                      onClick={close}
                      className={buttonStyles("primary", "md")}
                    >
                      My messages
                    </Link>
                    <Link
                      href="/account"
                      onClick={close}
                      className={buttonStyles("secondary", "md")}
                    >
                      My account
                    </Link>
                    {isAdmin ? (
                      <Link
                        href="/admin"
                        onClick={close}
                        className={buttonStyles("gold", "md")}
                      >
                        <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                        Admin dashboard
                      </Link>
                    ) : null}
                    <LogoutButton variant="ghost" size="md" className="justify-center" />
                  </>
                ) : (
                  <>
                    <Link
                      href="/talk"
                      onClick={close}
                      className={buttonStyles("primary", "md")}
                    >
                      Talk to us anonymously
                    </Link>
                    <Link
                      href="/login"
                      onClick={close}
                      className={buttonStyles("secondary", "md")}
                    >
                      Sign in
                    </Link>
                    <Link
                      href="/register"
                      onClick={close}
                      className={buttonStyles("ghost", "md")}
                    >
                      Create an account
                    </Link>
                  </>
                )}
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
