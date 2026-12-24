import Link from "next/link";
import { getSession, isAdminRole } from "@/lib/auth/session";
import { Logo } from "@/components/brand/logo";
import { buttonStyles } from "@/components/ui/button";
import { NavLinks } from "@/components/layout/nav-links";
import { QuickExit } from "@/components/layout/quick-exit";
import { MobileNav } from "@/components/layout/mobile-nav";
import { LogoutButton } from "@/components/layout/logout-button";

export async function PublicHeader() {
  const session = await getSession();
  const isAdmin = session ? isAdminRole(session.role) : false;

  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-cream/90 backdrop-blur supports-[backdrop-filter]:bg-cream/80">
      <div className="container-page flex h-16 items-center justify-between gap-3 sm:h-18">
        <Logo />

        <nav
          aria-label="Main navigation"
          className="hidden min-w-0 items-center gap-0.5 md:flex lg:gap-1"
        >
          <NavLinks />
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <QuickExit compact />

          {session ? (
            <div className="hidden items-center gap-2 md:flex">
              {isAdmin ? (
                <Link href="/admin" className={buttonStyles("secondary", "sm")}>
                  Dashboard
                </Link>
              ) : null}
              <Link href="/messages" className={buttonStyles("primary", "sm")}>
                My messages
              </Link>
              <LogoutButton variant="secondary" size="sm" />
            </div>
          ) : (
            <div className="hidden items-center gap-2 md:flex">
              <Link href="/login" className={buttonStyles("ghost", "sm")}>
                Sign in
              </Link>
              <Link href="/talk" className={buttonStyles("primary", "sm")}>
                Talk to us
              </Link>
            </div>
          )}

          <MobileNav
            session={
              session ? { name: session.name, role: session.role } : null
            }
          />
        </div>
      </div>
    </header>
  );
}
