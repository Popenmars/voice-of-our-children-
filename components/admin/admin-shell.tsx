"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpen,
  ExternalLink,
  LayoutDashboard,
  Mail,
  Megaphone,
  Menu,
  MessageCircle,
  ScrollText,
  Settings,
  Users,
  X,
} from "lucide-react";
import { cn, initials } from "@/lib/utils";
import { LogoMark } from "@/components/brand/logo";
import { buttonStyles } from "@/components/ui/button";
import { LogoutButton } from "@/components/layout/logout-button";
import { QuickExit } from "@/components/layout/quick-exit";

type AdminInfo = {
  name: string | null;
  email: string;
  role: "ADMIN" | "SUPER_ADMIN";
};

type NavItem = {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  exact?: boolean;
  badge?: number;
  dangerBadge?: number;
};

export function AdminShell({
  admin,
  unreadConversations,
  deletedConversations,
  newEnquiries,
  children,
}: {
  admin: AdminInfo;
  unreadConversations: number;
  deletedConversations: number;
  newEnquiries: number;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [openPath, setOpenPath] = useState<string | null>(null);
  const open = openPath === pathname;
  const close = () => setOpenPath(null);
  const isChatRoute = /^\/admin\/conversations\/[^/]+$/.test(pathname);

  useEffect(() => {
    if (typeof EventSource === "undefined") return;
    const source = new EventSource("/api/messaging/stream");
    source.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data) as { type?: string };
        if (data.type === "conversation:deleted") router.refresh();
      } catch {
        // ignore malformed events
      }
    };
    return () => source.close();
  }, [router]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenPath(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const items: NavItem[] = [
    { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
    {
      href: "/admin/conversations",
      label: "Conversations",
      icon: MessageCircle,
      badge: unreadConversations > 0 ? unreadConversations : undefined,
      dangerBadge: deletedConversations > 0 ? deletedConversations : undefined,
    },
    { href: "/admin/stories", label: "Wall of Stories", icon: BookOpen },
    { href: "/admin/announcements", label: "Announcements", icon: Megaphone },
    { href: "/admin/users", label: "Users", icon: Users },
    {
      href: "/admin/enquiries",
      label: "Enquiries",
      icon: Mail,
      badge: newEnquiries > 0 ? newEnquiries : undefined,
    },
    { href: "/admin/settings", label: "Settings", icon: Settings },
    { href: "/admin/audit-logs", label: "Audit logs", icon: ScrollText },
  ];

  const isActive = (item: NavItem) =>
    item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);

  return (
    <div className="min-h-screen bg-cream/70">
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-72 flex-col bg-primary-deep text-white shadow-2xl transition-transform duration-200 lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
        )}
        aria-label="Admin sidebar"
      >
        <div className="flex items-center justify-between gap-2 px-5 py-5">
          <Link
            href="/admin"
            onClick={close}
            className="flex items-center gap-3"
            aria-label="Admin dashboard home"
          >
            <LogoMark />
            <span className="flex flex-col leading-none">
              <span className="text-[0.6rem] font-bold uppercase tracking-[0.2em] text-gold">
                Voice of Our Children
              </span>
              <span className="mt-1 font-display text-lg font-semibold tracking-tight text-white">
                Admin dashboard
              </span>
            </span>
          </Link>
          <button
            type="button"
            className="rounded-full p-1.5 text-white/70 hover:bg-white/10 lg:hidden"
            onClick={close}
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav aria-label="Admin navigation" className="flex-1 space-y-1 overflow-y-auto px-3 pb-4">
          {items.map((item) => {
            const active = isActive(item);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={close}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors",
                  active
                    ? "bg-white/15 text-white"
                    : "text-white/70 hover:bg-white/5 hover:text-white",
                )}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="flex-1">{item.label}</span>
                {item.badge || item.dangerBadge ? (
                  <span className="flex items-center gap-1">
                    {item.dangerBadge ? (
                      <span
                        title={`${item.dangerBadge} conversation${
                          item.dangerBadge === 1 ? "" : "s"
                        } deleted by users`}
                        className="rounded-full bg-danger px-2 py-0.5 text-[0.68rem] font-bold text-white"
                      >
                        {item.dangerBadge > 99 ? "99+" : item.dangerBadge}
                      </span>
                    ) : null}
                    {item.badge ? (
                      <span className="rounded-full bg-gold px-2 py-0.5 text-[0.68rem] font-bold text-ink">
                        {item.badge > 99 ? "99+" : item.badge}
                      </span>
                    ) : null}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-sm font-bold text-white">
              {initials(admin.name, admin.email)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">
                {admin.name || "Administrator"}
              </p>
              <p className="truncate text-xs text-white/60">{admin.email}</p>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between gap-2">
            <span className="rounded-full bg-gold/20 px-2 py-0.5 text-[0.68rem] font-bold uppercase tracking-wide text-gold">
              {admin.role === "SUPER_ADMIN" ? "Super admin" : "Admin"}
            </span>
            <LogoutButton variant="ghost" size="sm" className="text-white hover:bg-white/10" />
          </div>
          <Link
            href="/messages"
            onClick={close}
            className="mt-2 flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs font-semibold text-white/70 hover:bg-white/5 hover:text-white"
          >
            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
            My messages
          </Link>
        </div>
      </aside>

      {open ? (
        <button
          type="button"
          aria-label="Close menu"
          className="fixed inset-0 z-40 bg-ink/50 lg:hidden"
                onClick={close}
        />
      ) : null}

      <div className="lg:pl-72">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-line bg-cream/90 px-4 backdrop-blur sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white text-primary-deep shadow-sm lg:hidden"
              onClick={() => setOpenPath(pathname)}
              aria-label="Open admin menu"
              aria-expanded={open}
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <p className="text-[0.65rem] font-bold uppercase tracking-[0.2em] text-primary">
                Admin dashboard
              </p>
              <p className="truncate text-sm font-semibold text-primary-deep">
                {admin.name || admin.email}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <QuickExit className="hidden sm:inline-flex" />
            <Link
              href="/"
              className={buttonStyles("secondary", "sm", "hidden md:inline-flex")}
            >
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              View website
            </Link>
          </div>
        </header>

        <main
          id="main-content"
          className={cn(
            "px-4 sm:px-6 lg:px-8",
            isChatRoute ? "py-4 md:overflow-hidden" : "py-6 lg:py-8",
          )}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
