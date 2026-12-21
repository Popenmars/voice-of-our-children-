import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { AdminShell } from "@/components/admin/admin-shell";

export const metadata: Metadata = {
  title: {
    default: "Admin dashboard",
    template: "%s · Admin · Voice of Our Children",
  },
  robots: { index: false, follow: false },
};

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await requireAdmin();

  const [unreadConversations, deletedConversations, newEnquiries] = await Promise.all([
    prisma.conversation.count({ where: { adminUnreadCount: { gt: 0 } } }),
    prisma.conversation.count({
      where: { userDeletedAt: { not: null }, adminDeletionNoticeReadAt: null },
    }),
    prisma.contactEnquiry.count({ where: { status: "NEW" } }),
  ]);

  return (
    <AdminShell
      admin={{
        name: admin.name,
        email: admin.email,
        role: admin.role === "SUPER_ADMIN" ? "SUPER_ADMIN" : "ADMIN",
      }}
      unreadConversations={unreadConversations}
      deletedConversations={deletedConversations}
      newEnquiries={newEnquiries}
    >
      {children}
    </AdminShell>
  );
}
