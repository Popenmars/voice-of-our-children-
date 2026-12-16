import type { Metadata } from "next";
import Link from "next/link";
import { Search, Users } from "lucide-react";
import type { Prisma } from "@/lib/generated/prisma/client";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { cn, formatShortDate, initials } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button, buttonStyles } from "@/components/ui/button";
import { Input } from "@/components/ui/form";
import { EmptyState } from "@/components/ui/feedback";
import { AdminPageHeader } from "@/components/admin/page-header";

export const metadata: Metadata = {
  title: "Users",
};

const PAGE_SIZE = 20;

type Props = {
  searchParams: Promise<{
    q?: string;
    status?: string;
    role?: string;
    page?: string;
  }>;
};

export default async function AdminUsersPage({ searchParams }: Props) {
  await requireAdmin();
  const params = await searchParams;

  const query = (params.q ?? "").trim();
  const status =
    params.status === "ACTIVE" || params.status === "SUSPENDED" || params.status === "DELETED"
      ? params.status
      : undefined;
  const role = params.role === "USER" || params.role === "ADMIN" ? params.role : undefined;
  const requestedPage = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);

  const where: Prisma.UserWhereInput = {
    ...(status ? { status } : {}),
    ...(role === "ADMIN"
      ? { role: { in: ["ADMIN", "SUPER_ADMIN"] } }
      : role === "USER"
        ? { role: "USER" }
        : {}),
    ...(query
      ? {
          OR: [
            { name: { contains: query, mode: "insensitive" } },
            { email: { contains: query, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const total = await prisma.user.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(requestedPage, totalPages);

  const users = await prisma.user.findMany({
    where,
    orderBy: { createdAt: "desc" },
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      status: true,
      createdAt: true,
      lastLoginAt: true,
      _count: { select: { conversations: true } },
    },
  });

  const buildHref = (overrides: Record<string, string | undefined>) => {
    const merged: Record<string, string | undefined> = {
      q: query || undefined,
      status,
      role,
      page: undefined,
      ...overrides,
    };
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(merged)) {
      if (value) search.set(key, value);
    }
    const queryString = search.toString();
    return queryString ? `/admin/users?${queryString}` : "/admin/users";
  };

  const statusTabs: { label: string; value: string | undefined }[] = [
    { label: "All statuses", value: undefined },
    { label: "Active", value: "ACTIVE" },
    { label: "Suspended", value: "SUSPENDED" },
    { label: "Deleted", value: "DELETED" },
  ];
  const roleTabs: { label: string; value: string | undefined }[] = [
    { label: "Everyone", value: undefined },
    { label: "Members", value: "USER" },
    { label: "Administrators", value: "ADMIN" },
  ];

  return (
    <>
      <AdminPageHeader
        title="Users"
        description="Registered accounts. Suspending or deleting an account immediately signs the person out everywhere. Deleted accounts are anonymised, while their conversation history is kept for safeguarding records."
      />

      <Card className="p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2">
          {statusTabs.map((tab) => (
            <Link
              key={tab.label}
              href={buildHref({ status: tab.value })}
              className={cn(
                "rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
                status === tab.value
                  ? "border-primary bg-primary text-white"
                  : "border-line bg-white text-ink hover:border-primary/40",
              )}
            >
              {tab.label}
            </Link>
          ))}
          <span className="mx-1 hidden h-5 w-px bg-line sm:block" aria-hidden="true" />
          {roleTabs.map((tab) => (
            <Link
              key={tab.label}
              href={buildHref({ role: tab.value })}
              className={cn(
                "rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
                role === tab.value
                  ? "border-primary bg-primary text-white"
                  : "border-line bg-white text-ink hover:border-primary/40",
              )}
            >
              {tab.label}
            </Link>
          ))}
        </div>

        <form method="get" action="/admin/users" className="mt-4 flex flex-wrap items-center gap-2" role="search">
          {status ? <input type="hidden" name="status" value={status} /> : null}
          {role ? <input type="hidden" name="role" value={role} /> : null}
          <Input
            type="search"
            name="q"
            defaultValue={query}
            placeholder="Search by name or email address"
            className="h-10 max-w-md flex-1"
            aria-label="Search users"
          />
          <Button type="submit" variant="secondary" size="sm">
            <Search className="h-4 w-4" aria-hidden="true" />
            Search
          </Button>
        </form>
      </Card>

      <div className="mt-5">
        {users.length === 0 ? (
          <EmptyState
            icon={<Users className="h-5 w-5" aria-hidden="true" />}
            title="No users found"
            description="Try a different search term or clear the filters."
          />
        ) : (
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="border-b border-line bg-cream/70 text-xs uppercase tracking-wide text-muted">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-semibold">User</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Role</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Conversations</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Joined</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Last sign-in</th>
                    <th scope="col" className="px-4 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {users.map((user) => (
                    <tr key={user.id} className="align-middle">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-xs font-bold text-primary-deep">
                            {initials(user.name, user.email)}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-ink">
                              {user.name || "Unnamed"}
                            </p>
                            <p className="truncate text-xs text-muted">{user.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={user.role === "USER" ? "neutral" : "gold"}>
                          {user.role === "SUPER_ADMIN"
                            ? "Super admin"
                            : user.role === "ADMIN"
                              ? "Admin"
                              : "Member"}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={user.status} />
                      </td>
                      <td className="px-4 py-3 font-medium text-ink">{user._count.conversations}</td>
                      <td className="px-4 py-3 text-muted">{formatShortDate(user.createdAt)}</td>
                      <td className="px-4 py-3 text-muted">
                        {user.lastLoginAt ? formatShortDate(user.lastLoginAt) : "Never"}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link href={`/admin/users/${user.id}`} className={buttonStyles("secondary", "sm")}>
                          View
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm text-muted">
        <p>
          Showing {users.length} of {total} {total === 1 ? "account" : "accounts"}
        </p>
        {totalPages > 1 ? (
          <nav aria-label="User pages" className="flex items-center gap-2">
            {page > 1 ? (
              <Link
                href={buildHref({ page: page - 1 > 1 ? String(page - 1) : undefined })}
                className={buttonStyles("secondary", "sm")}
              >
                Previous
              </Link>
            ) : null}
            <span className="px-2 text-sm font-medium">
              Page {page} of {totalPages}
            </span>
            {page < totalPages ? (
              <Link href={buildHref({ page: String(page + 1) })} className={buttonStyles("secondary", "sm")}>
                Next
              </Link>
            ) : null}
          </nav>
        ) : null}
      </div>
    </>
  );
}
