import Link from "next/link";
import type { Metadata } from "next";
import { and, desc, eq, inArray } from "drizzle-orm";

import { Alert, Badge, EmptyState, PageHeader, SectionHeading, StatCard, StatusBadge } from "@/components/ui";
import { db } from "@/db";
import {
  bookings,
  inspectionAssignments,
  inspections,
  pricingPackages,
  reports,
  users,
  vehicles,
} from "@/db/schema";
import { requireInspector } from "@/lib/auth";
import { formatDate, formatDateTime, formatInr, km } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Inspector workspace",
  description: "Assigned inspection jobs, schedule and report submission.",
};

export default async function InspectorJobsPage() {
  const user = await requireInspector("/inspector");

  const assignments = await db
    .select({
      assignment: inspectionAssignments,
      booking: bookings,
      vehicle: vehicles,
      customer: users.fullName,
      pkg: pricingPackages,
    })
    .from(inspectionAssignments)
    .innerJoin(bookings, eq(bookings.id, inspectionAssignments.bookingId))
    .innerJoin(vehicles, eq(vehicles.id, bookings.vehicleId))
    .innerJoin(pricingPackages, eq(pricingPackages.id, bookings.packageId))
    .leftJoin(users, eq(users.id, bookings.userId))
    .where(
      user.role === "admin"
        ? eq(inspectionAssignments.status, "assigned")
        : and(eq(inspectionAssignments.inspectorId, user.id), eq(inspectionAssignments.status, "assigned")),
    )
    .orderBy(desc(bookings.scheduledDate));

  const bookingIds = assignments.map((row) => row.booking.id);
  const [inspectionRows, reportRows] = await Promise.all([
    bookingIds.length
      ? db.select().from(inspections).where(inArray(inspections.bookingId, bookingIds))
      : Promise.resolve([]),
    bookingIds.length ? db.select().from(reports).where(inArray(reports.bookingId, bookingIds)) : Promise.resolve([]),
  ]);

  const today = new Date().toISOString().slice(0, 10);
  const todayCount = assignments.filter((row) => row.booking.scheduledDate === today).length;
  const inProgress = inspectionRows.filter((row) => row.status === "in_progress").length;
  const readyForReview = reportRows.filter((row) => row.status === "submitted").length;

  return (
    <>
      <PageHeader
        eyebrow="Inspector workspace"
        title={`Hello, ${user.fullName.split(" ")[0]}`}
        description="You can only see jobs assigned to you. Complete the checklist, attach evidence and submit the draft report for quality review."
      >
        <div className="flex flex-wrap gap-2">
          <Badge tone="blue">Assigned jobs: {assignments.length}</Badge>
          <Badge tone="amber">Today: {todayCount}</Badge>
        </div>
      </PageHeader>

      <div className="container-page space-y-6 py-8">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Assigned jobs" value={assignments.length} hint="Active assignments" />
          <StatCard label="Today" value={todayCount} hint="Scheduled today" />
          <StatCard label="In progress" value={inProgress} hint="Checklist underway" />
          <StatCard label="Under review" value={readyForReview} hint="Awaiting approval" />
        </div>

        <Alert tone="info" title="Inspector scope">
          You can open only jobs assigned to you. Visual inspection findings are recorded per item — never present them as a
          mechanical diagnosis or a guarantee.
        </Alert>

        {assignments.length === 0 ? (
          <EmptyState
            title="No assigned jobs"
            description="When the operations team assigns an inspection to you, it will appear here with the customer and vehicle details."
            icon="✓"
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {assignments.map(({ assignment, booking, vehicle, customer, pkg }) => {
              const inspection = inspectionRows.find((row) => row.bookingId === booking.id);
              const report = reportRows.find((row) => row.bookingId === booking.id);
              return (
                <div key={assignment.id} className="card p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">{booking.reference}</p>
                      <h2 className="mt-1 text-base font-semibold">
                        {vehicle.year} {vehicle.make} {vehicle.model} {vehicle.variant ?? ""}
                      </h2>
                      <p className="text-xs text-slate-500">
                        {vehicle.registrationNumber ?? "Registration pending"} · {km(vehicle.kilometres)}
                      </p>
                    </div>
                    <StatusBadge status={booking.status} />
                  </div>

                  <dl className="mt-4 grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <dt className="text-slate-500 uppercase">Appointment</dt>
                      <dd className="mt-0.5 font-medium text-navy-950">
                        {formatDate(booking.scheduledDate)} · {booking.timeSlot}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500 uppercase">Customer</dt>
                      <dd className="mt-0.5 font-medium text-navy-950">{customer ?? "Customer"}</dd>
                    </div>
                    <div>
                      <dt className="text-slate-500 uppercase">Package</dt>
                      <dd className="mt-0.5 font-medium text-navy-950">{pkg.name}</dd>
                    </div>
                    <div>
                      <dt className="text-slate-500 uppercase">Value</dt>
                      <dd className="mt-0.5 font-medium text-navy-950">{formatInr(booking.totalInr)}</dd>
                    </div>
                  </dl>

                  <p className="mt-3 text-xs leading-relaxed text-slate-600">
                    {booking.addressLine}, {booking.city}, {booking.state} {booking.pincode ?? ""}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Scheduled at {assignment.scheduledAt ? formatDateTime(assignment.scheduledAt) : "to be confirmed"}
                  </p>

                  {booking.customerNotes ? (
                    <p className="mt-3 rounded-lg bg-slate-50 p-3 text-xs leading-relaxed text-slate-600">
                      <strong className="text-navy-950">Customer note:</strong> {booking.customerNotes}
                    </p>
                  ) : null}

                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <Link href={`/inspector/jobs/${booking.id}`} className="btn-primary btn-sm">
                      {inspection?.status === "in_progress" ? "Continue checklist" : "Open job"}
                    </Link>
                    {inspection ? (
                      <Badge tone={inspection.status === "report_ready" ? "blue" : "slate"}>{inspection.status.replaceAll("_", " ")}</Badge>
                    ) : null}
                    {report ? <Badge tone={report.status === "approved" ? "green" : "amber"}>{report.status}</Badge> : null}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <section className="card p-6">
          <SectionHeading eyebrow="Reference" title="What to record" />
          <ul className="mt-3 grid gap-2 text-sm text-slate-700 sm:grid-cols-2">
            <li>• Photograph anything marked Attention or Fail.</li>
            <li>• Never mark Pass without looking at the item.</li>
            <li>• Record test-drive observations only when permitted and lawful.</li>
            <li>• State limitations clearly — do not imply a mechanical diagnosis.</li>
            <li>• Review documents for visible consistency only.</li>
            <li>• Submit the draft promptly so the customer is not left waiting.</li>
          </ul>
        </section>
      </div>
    </>
  );
}
