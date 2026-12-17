import Link from "next/link";
import type { Metadata } from "next";
import { and, desc, eq } from "drizzle-orm";

import { Badge, EmptyState, PageHeader } from "@/components/ui";
import { db } from "@/db";
import { bookings, inspections, pricingPackages, reports, vehicles } from "@/db/schema";
import { requireInspector } from "@/lib/auth";
import { formatDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Completed inspections",
  description: "Inspection jobs you have submitted for review.",
};

export default async function InspectorCompletedPage() {
  const user = await requireInspector("/inspector/completed");

  const rows = await db
    .select({ inspection: inspections, booking: bookings, vehicle: vehicles, pkg: pricingPackages })
    .from(inspections)
    .innerJoin(bookings, eq(bookings.id, inspections.bookingId))
    .innerJoin(vehicles, eq(vehicles.id, bookings.vehicleId))
    .innerJoin(pricingPackages, eq(pricingPackages.id, bookings.packageId))
    .where(
      user.role === "admin"
        ? eq(inspections.status, "report_ready")
        : and(eq(inspections.inspectorId, user.id), eq(inspections.status, "report_ready")),
    )
    .orderBy(desc(inspections.updatedAt));

  const reportRows = rows.length
    ? await db.select().from(reports)
    : [];

  return (
    <>
      <PageHeader
        eyebrow="Completed"
        title="Inspections submitted for review"
        description="Jobs where the checklist is complete and the draft report has been sent to the quality team."
      />
      <div className="container-page py-8">
        {rows.length === 0 ? (
          <EmptyState
            title="No submitted inspections yet"
            description="Complete a job's checklist and submit the report to see it here."
            icon="✓"
          />
        ) : (
          <div className="space-y-3">
            {rows.map(({ inspection, booking, vehicle, pkg }) => {
              const report = reportRows.find((row) => row.bookingId === booking.id);
              return (
                <div key={inspection.id} className="card flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="slate">{booking.reference}</Badge>
                      <Badge tone={report?.status === "approved" ? "green" : report?.status === "rejected" ? "rose" : "amber"}>
                        {report?.status ?? "pending review"}
                      </Badge>
                    </div>
                    <h2 className="mt-2 text-base font-semibold">
                      {vehicle.year} {vehicle.make} {vehicle.model}
                    </h2>
                    <p className="text-xs text-slate-500">
                      {pkg.name} · inspection date {formatDate(booking.scheduledDate)} · submitted{" "}
                      {inspection.completedAt ? formatDate(inspection.completedAt) : "—"}
                    </p>
                  </div>
                  <Link href={`/inspector/jobs/${booking.id}`} className="btn-secondary btn-sm shrink-0">
                    View job
                  </Link>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
