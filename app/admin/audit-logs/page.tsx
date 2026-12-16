import type { Metadata } from "next";
import Link from "next/link";
import { ScrollText } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { formatDateTime, truncate } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { buttonStyles } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/feedback";
import { AdminPageHeader } from "@/components/admin/page-header";

export const metadata: Metadata = {
  title: "Audit logs",
};

const PAGE_SIZE = 30;

function summarizeMetadata(metadata: unknown): string {
  if (metadata === null || metadata === undefined) return "—";
  try {
    const text = JSON.stringify(metadata);
    if (!text || text === "{}") return "—";
    return truncate(text, 120);
  } catch {
    return "—";
  }
}

export default async function AdminAuditLogsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const requestedPage = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);

  const total = await prisma.auditLog.count();
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(requestedPage, totalPages);

  const logs = await prisma.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
    include: { actor: { select: { name: true } } },
  });

  const buildHref = (targetPage: number) =>
    targetPage > 1 ? `/admin/audit-logs?page=${targetPage}` : "/admin/audit-logs";

  return (
    <>
      <AdminPageHeader
        title="Audit logs"
        description="A record of important actions taken by administrators, members and the system — including sign-ins, safeguarding flags, content changes and account updates."
      />

      {logs.length === 0 ? (
        <EmptyState
          icon={<ScrollText className="h-5 w-5" aria-hidden="true" />}
          title="No activity recorded yet"
          description="Actions will be listed here as they happen."
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-sm">
              <thead className="border-b border-line bg-cream/70 text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">When</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Actor</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Action</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Entity</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {logs.map((log) => (
                  <tr key={log.id} className="align-top">
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-muted">
                      {formatDateTime(log.createdAt)}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-ink">
                        {log.actor?.name || log.actorEmail || "System"}
                      </p>
                      {log.actorEmail ? (
                        <p className="text-xs text-muted">{log.actorEmail}</p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex rounded-full bg-primary-soft px-2.5 py-0.5 font-mono text-xs font-semibold text-primary-deep">
                        {log.action}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-ink">{log.entityType}</p>
                      {log.entityId ? (
                        <p className="max-w-40 truncate font-mono text-xs text-muted" title={log.entityId}>
                          {log.entityId}
                        </p>
                      ) : null}
                    </td>
                    <td className="max-w-72 px-4 py-3 text-xs leading-relaxed text-muted">
                      <p className="break-words">{summarizeMetadata(log.metadata)}</p>
                      {log.ipHash ? (
                        <p className="mt-1 font-mono text-[0.68rem] text-muted/80">
                          IP hash {log.ipHash.slice(0, 12)}…
                        </p>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm text-muted">
        <p>
          Showing {logs.length} of {total} {total === 1 ? "entry" : "entries"}
        </p>
        {totalPages > 1 ? (
          <nav aria-label="Audit log pages" className="flex items-center gap-2">
            {page > 1 ? (
              <Link href={buildHref(page - 1)} className={buttonStyles("secondary", "sm")}>
                Previous
              </Link>
            ) : null}
            <span className="px-2 text-sm font-medium">
              Page {page} of {totalPages}
            </span>
            {page < totalPages ? (
              <Link href={buildHref(page + 1)} className={buttonStyles("secondary", "sm")}>
                Next
              </Link>
            ) : null}
          </nav>
        ) : null}
      </div>
    </>
  );
}
