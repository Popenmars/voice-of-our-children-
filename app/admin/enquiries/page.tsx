import type { Metadata } from "next";
import Link from "next/link";
import { Mail, Reply } from "lucide-react";
import type { Prisma } from "@/lib/generated/prisma/client";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { cn, formatDateTime } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/feedback";
import { AdminPageHeader } from "@/components/admin/page-header";
import { EnquiryControls } from "@/components/admin/enquiry-controls";

export const metadata: Metadata = {
  title: "Enquiries",
};

const PAGE_SIZE = 15;

type Props = {
  searchParams: Promise<{ status?: string; page?: string }>;
};

export default async function AdminEnquiriesPage({ searchParams }: Props) {
  await requireAdmin();
  const params = await searchParams;

  const status =
    params.status === "NEW" || params.status === "READ" || params.status === "ARCHIVED"
      ? params.status
      : undefined;
  const requestedPage = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);

  const where: Prisma.ContactEnquiryWhereInput = status ? { status } : {};

  const total = await prisma.contactEnquiry.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(requestedPage, totalPages);

  const enquiries = await prisma.contactEnquiry.findMany({
    where,
    orderBy: { createdAt: "desc" },
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
  });

  const buildHref = (overrides: Record<string, string | undefined>) => {
    const merged: Record<string, string | undefined> = { status, page: undefined, ...overrides };
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(merged)) {
      if (value) search.set(key, value);
    }
    const queryString = search.toString();
    return queryString ? `/admin/enquiries?${queryString}` : "/admin/enquiries";
  };

  const statusTabs: { label: string; value: string | undefined }[] = [
    { label: "All enquiries", value: undefined },
    { label: "New", value: "NEW" },
    { label: "Read", value: "READ" },
    { label: "Archived", value: "ARCHIVED" },
  ];

  return (
    <>
      <AdminPageHeader
        title="Enquiries"
        description="Messages sent through the public contact form. Reply by email when an address was provided, then mark the enquiry as read or archived."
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
        </div>
      </Card>

      <div className="mt-5">
        {enquiries.length === 0 ? (
          <EmptyState
            icon={<Mail className="h-5 w-5" aria-hidden="true" />}
            title="No enquiries found"
            description="Messages sent through the contact form will appear here."
          />
        ) : (
          <ul className="space-y-4">
            {enquiries.map((enquiry) => (
              <li key={enquiry.id}>
                <Card className="p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-display text-lg font-semibold text-primary-deep">
                          {enquiry.subject}
                        </h2>
                        <StatusBadge status={enquiry.status} />
                      </div>
                      <p className="mt-1 text-sm text-muted">
                        From <span className="font-semibold text-ink">{enquiry.name || "Anonymous"}</span>
                        {enquiry.email ? (
                          <>
                            {" "}
                            ·{" "}
                            <a
                              href={`mailto:${enquiry.email}`}
                              className="font-medium text-primary underline hover:text-primary-dark"
                            >
                              {enquiry.email}
                            </a>
                          </>
                        ) : (
                          " · no email address provided"
                        )}
                      </p>
                    </div>
                    <span className="shrink-0 text-xs text-muted">
                      {formatDateTime(enquiry.createdAt)}
                    </span>
                  </div>

                  <p className="mt-3 whitespace-pre-line rounded-xl border border-line bg-cream/40 px-4 py-3 text-sm leading-relaxed text-ink">
                    {enquiry.message}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center gap-3">
                    <EnquiryControls enquiryId={enquiry.id} status={enquiry.status} />
                    {enquiry.email ? (
                      <a
                        href={`mailto:${enquiry.email}?subject=${encodeURIComponent(`Re: ${enquiry.subject}`)}`}
                        className={buttonStyles("secondary", "sm")}
                      >
                        <Reply className="h-3.5 w-3.5" aria-hidden="true" />
                        Reply by email
                      </a>
                    ) : null}
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm text-muted">
        <p>
          Showing {enquiries.length} of {total} {total === 1 ? "enquiry" : "enquiries"}
        </p>
        {totalPages > 1 ? (
          <nav aria-label="Enquiry pages" className="flex items-center gap-2">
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
