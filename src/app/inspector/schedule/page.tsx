import Link from "next/link";
import type { Metadata } from "next";
import { and, asc, eq } from "drizzle-orm";

import { Badge, EmptyState, PageHeader } from "@/components/ui";
import { db } from "@/db";
import { bookings, inspectionAssignments, users, vehicles } from "@/db/schema";
import { requireInspector } from "@/lib/auth";
import { formatDate, km } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Inspector schedule",
  description: "Upcoming inspection appointments assigned to you.",
};

export default async function InspectorSchedulePage() {
  const user = await requireInspector("/inspector/schedule");

  const rows = await db
    .select({ assignment: inspectionAssignments, booking: bookings, vehicle: vehicles, customer: users.fullName })
    .from(inspectionAssignments)
    .innerJoin(bookings, eq(bookings.id, inspectionAssignments.bookingId))
    .innerJoin(vehicles, eq(vehicles.id, bookings.vehicleId))
    .leftJoin(users, eq(users.id, bookings.userId))
    .where(
      user.role === "admin"
        ? eq(inspectionAssignments.status, "assigned")
        : and(eq(inspectionAssignments.inspectorId, user.id), eq(inspectionAssignments.status, "assigned")),
    )
    .orderBy(asc(bookings.scheduledDate));

  return (
    <>
      <PageHeader
        eyebrow="Schedule"
        title="Upcoming inspection appointments"
        description="Your assigned appointments in date order. Contact support if a slot conflicts with another job."
      />
      <div className="container-page py-8">
        {rows.length === 0 ? (
          <EmptyState title="No upcoming appointments" description="Assigned inspections appear here with the address and customer details." />
        ) : (
          <div className="space-y-3">
            {rows.map(({ assignment, booking, vehicle, customer }) => (
              <div key={assignment.id} className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="blue">{formatDate(booking.scheduledDate)}</Badge>
                    <span className="text-xs font-semibold text-slate-500">{booking.timeSlot}</span>
                    <Badge tone="slate">{booking.inspectionType.replaceAll("_", " ")}</Badge>
                  </div>
                  <h2 className="mt-2 text-base font-semibold">
                    {vehicle.year} {vehicle.make} {vehicle.model} {vehicle.variant ?? ""}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {booking.reference} · {customer ?? "Customer"} · {km(vehicle.kilometres)}
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    {booking.addressLine}, {booking.city}, {booking.state} {booking.pincode ?? ""}
                  </p>
                </div>
                <Link href={`/inspector/jobs/${booking.id}`} className="btn-primary btn-sm shrink-0">
                  Open job
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
