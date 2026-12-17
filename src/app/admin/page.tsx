import Link from "next/link";
import type { Metadata } from "next";
import { and, count, desc, eq, sql } from "drizzle-orm";

import { Alert, Badge, PageHeader, SectionHeading, StatCard, StatusBadge } from "@/components/ui";
import { db } from "@/db";
import { auditLogs, bookings, payments, reports, supportTickets, users } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { formatDateTime, formatInr } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin overview",
  description: "Operational metrics for CarTrust Belagavi.",
};

export default async function AdminOverviewPage() {
  await requireAdmin("/admin");

  const [bookingStats, userStats, revenue, openTickets, pendingReports, recentBookings, recentAudit] = await Promise.all([
    db.select({ status: bookings.status, total: count() }).from(bookings).groupBy(bookings.status),
    db.select({ role: users.role, total: count() }).from(users).groupBy(users.role),
    db
      .select({ total: sql<string>`coalesce(sum(${payments.amountInr}), 0)` })
      .from(payments)
      .where(eq(payments.status, "paid")),
    db
      .select({ total: count() })
      .from(supportTickets)
      .where(eq(supportTickets.status, "open")),
    db.select({ total: count() }).from(reports).where(eq(reports.status, "submitted")),
    db.select().from(bookings).orderBy(desc(bookings.createdAt)).limit(6),
    db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(8),
  ]);

  const totalBookings = bookingStats.reduce((sum, row) => sum + Number(row.total), 0);
  const activeBookings = bookingStats
    .filter((row) => !["completed", "cancelled"].includes(row.status))
    .reduce((sum, row) => sum + Number(row.total), 0);
  const completed = bookingStats.find((row) => row.status === "completed")?.total ?? 0;

  return (
    <>
      <PageHeader
        eyebrow="Admin console"
        title="Operations overview"
        description="Live metrics for inspections, revenue, reports and support in Belagavi. Every administrative action is written to the audit log."
      >
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/bookings" className="btn-primary btn-sm">Manage bookings</Link>
          <Link href="/admin/reports" className="btn-secondary btn-sm">Report queue</Link>
        </div>
      </PageHeader>

      <div className="container-page space-y-6 py-8">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Total bookings" value={totalBookings} hint={`${activeBookings} active`} />
          <StatCard label="Completed inspections" value={completed} hint="Reports approved" />
          <StatCard label="Reports awaiting review" value={Number(pendingReports[0]?.total ?? 0)} hint="Quality queue" />
          <StatCard label="Payments recorded" value={formatInr(Number(revenue[0]?.total ?? 0))} hint="Manual + provider" />
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Customers" value={userStats.find((row) => row.role === "customer")?.total ?? 0} />
          <StatCard label="Inspectors" value={userStats.find((row) => row.role === "inspector")?.total ?? 0} />
          <StatCard label="Admins" value={userStats.find((row) => row.role === "admin")?.total ?? 0} />
          <StatCard label="Open tickets" value={Number(openTickets[0]?.total ?? 0)} hint="Support queue" />
        </div>

        <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <section className="card p-6">
            <SectionHeading
              eyebrow="Latest"
              title="Recent bookings"
              action={<Link href="/admin/bookings" className="btn-ghost btn-sm">View all</Link>}
            />
            <div className="mt-4 overflow-x-auto">
              <table className="table-base min-w-[600px]">
                <thead>
                  <tr>
                    <th scope="col">Reference</th>
                    <th scope="col">Scheduled</th>
                    <th scope="col">Status</th>
                    <th scope="col">Payment</th>
                  </tr>
                </thead>
                <tbody>
                  {recentBookings.map((booking) => (
                    <tr key={booking.id}>
                      <td className="font-medium text-navy-950">{booking.reference}</td>
                      <td>{booking.scheduledDate}</td>
                      <td><StatusBadge status={booking.status} /></td>
                      <td className="capitalize">{booking.paymentStatus.replaceAll("_", " ")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="card p-6">
            <SectionHeading eyebrow="Audit" title="Recent admin activity" />
            <ul className="mt-4 space-y-3 text-sm">
              {recentAudit.map((entry) => (
                <li key={entry.id} className="border-b border-slate-100 pb-2 last:border-0 last:pb-0">
                  <p className="font-medium text-navy-950">{entry.action}</p>
                  <p className="text-xs text-slate-500">
                    {entry.entityType} · {formatDateTime(entry.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
            <Link href="/admin/audit" className="btn-ghost btn-sm mt-3">Full audit log</Link>
          </section>
        </div>

        <Alert tone="warning" title="Demo data present">
          Seeded customers, vehicles, bookings and reports are fictional demo records and labelled as such. Delete or replace
          them before operating with real customer data.
        </Alert>

        <div className="flex flex-wrap gap-3">
          <Link href="/admin/settings" className="btn-secondary">Integration status</Link>
          <Badge tone="blue">Belagavi launch</Badge>
        </div>
      </div>
    </>
  );
}
