import type { ReactNode } from "react";
import { and, count, eq, isNull } from "drizzle-orm";

import { DashboardShell } from "@/components/dashboard/shell";
import { db } from "@/db";
import { notifications } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";

const nav = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/bookings", label: "Bookings" },
  { href: "/admin/users", label: "Users" },
  { href: "/admin/inspectors", label: "Inspectors" },
  { href: "/admin/reports", label: "Reports" },
  { href: "/admin/services", label: "Services & pricing" },
  { href: "/admin/payments", label: "Payments" },
  { href: "/admin/support", label: "Support" },
  { href: "/admin/audit", label: "Audit log" },
  { href: "/admin/settings", label: "Settings" },
];

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const user = await requireAdmin("/admin");
  const [unread] = await db
    .select({ total: count() })
    .from(notifications)
    .where(and(eq(notifications.userId, user.id), isNull(notifications.readAt)));

  return (
    <DashboardShell
      name={user.fullName}
      role="admin"
      nav={unread && Number(unread.total) > 0 ? [{ href: "/admin", label: "Overview", badge: String(unread.total) }] : nav}
      context="Admin console"
    >
      {children}
    </DashboardShell>
  );
}
