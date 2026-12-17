import Link from "next/link";
import type { Metadata } from "next";
import { desc, eq } from "drizzle-orm";

import { Alert, Badge, EmptyState, PageHeader, RiskBadge } from "@/components/ui";
import { db } from "@/db";
import { bookings, pricingPackages, reports, users, vehicles } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { REPORT_STATUS_LABELS } from "@/lib/status";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Manage reports",
  description: "Review and approve inspection reports.",
};

export default async function AdminReportsPage() {
  await requireAdmin("/admin/reports");

  const rows = await db
    .select({
      report: reports,
      booking: bookings,
      vehicle: vehicles,
      pkg: pricingPackages,
      customer: users.fullName,
    })
    .from(reports)
    .innerJoin(bookings, eq(bookings.id, reports.bookingId))
    .innerJoin(vehicles, eq(vehicles.id, bookings.vehicleId))
    .innerJoin(pricingPackages, eq(pricingPackages.id, bookings.packageId))
    .leftJoin(users, eq(users.id, bookings.userId))
    .orderBy(desc(reports.createdAt))
    .limit(60);

  const queue = rows.filter((row) => row.report.status === "submitted");
  const rest = rows.filter((row) => row.report.status !== "submitted");

  return (
    <>
      <PageHeader
        eyebrow="Admin"
        title="Report review and approval"
        description="Check evidence, findings and buyer guidance before approving. Approval completes the booking and releases the report to the customer."
      />
      <div className="container-page space-y-6 py-8">
        <Alert tone="warning" title="Quality checklist">
          Every Attention or Fail finding should have a note and, where visible, photo evidence. Price and maintenance figures
          must be labelled as estimates with assumptions. History data must never be presented as verified when it is
          unavailable.
        </Alert>

        <section className="card p-6">
          <h2 className="text-lg font-semibold">Awaiting review ({queue.length})</h2>
          {queue.length === 0 ? (
            <p className="mt-3 text-sm text-slate-600">No reports are waiting for review.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {queue.map(({ report, booking, vehicle, pkg, customer }) => (
                <Link
                  key={report.id}
                  href={`/admin/reports/${report.id}`}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/60 p-4 hover:border-amber-300"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="slate">{booking.reference}</Badge>
                      <Badge tone="amber">{REPORT_STATUS_LABELS[report.status]}</Badge>
                      <RiskBadge level={report.riskLevel} />
                      {booking.isDemo ? <Badge tone="blue">Demo</Badge> : null}
                    </div>
                    <p className="mt-1 text-sm font-semibold text-navy-950">
                      {vehicle.year} {vehicle.make} {vehicle.model}
                    </p>
                    <p className="text-xs text-slate-600">
                      {customer ?? "Customer"} · {pkg.name} · submitted{" "}
                      {report.submittedAt ? formatDate(report.submittedAt) : "—"} · v{report.version}
                    </p>
                  </div>
                  <span className="btn-secondary btn-sm">Review report →</span>
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="card p-6">
          <h2 className="text-lg font-semibold">All reports</h2>
          {rest.length === 0 ? (
            <p className="mt-3 text-sm text-slate-600">No other reports yet.</p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="table-base min-w-[760px]">
                <thead>
                  <tr>
                    <th scope="col">Booking</th>
                    <th scope="col">Vehicle</th>
                    <th scope="col">Status</th>
                    <th scope="col">Risk</th>
                    <th scope="col">Version</th>
                    <th scope="col">Created</th>
                    <th scope="col" />
                  </tr>
                </thead>
                <tbody>
                  {rest.map(({ report, booking, vehicle }) => (
                    <tr key={report.id}>
                      <td className="font-medium text-navy-950">{booking.reference}</td>
                      <td>
                        {vehicle.year} {vehicle.make} {vehicle.model}
                      </td>
                      <td>
                        <Badge tone={report.status === "approved" ? "green" : report.status === "rejected" ? "rose" : "amber"}>
                          {REPORT_STATUS_LABELS[report.status]}
                        </Badge>
                      </td>
                      <td><RiskBadge level={report.riskLevel} /></td>
                      <td>v{report.version}</td>
                      <td className="text-xs">{formatDate(report.createdAt)}</td>
                      <td>
                        <Link href={`/admin/reports/${report.id}`} className="text-xs font-semibold text-brand-600 hover:underline">
                          Open
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
