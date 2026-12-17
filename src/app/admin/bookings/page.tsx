import type { Metadata } from "next";
import { ActionForm, SelectField, TextAreaField } from "@/components/forms/action-form";
import { Alert, Badge, EmptyState, PageHeader, SectionHeading, StatusBadge } from "@/components/ui";
import { assignInspectorAction, updateBookingStatusAction } from "@/app/admin/actions";
import { db } from "@/db";
import { bookings, inspectionAssignments, pricingPackages, users, vehicles } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";
import { formatDate, formatInr, km } from "@/lib/format";
import { BOOKING_STATUS_LABELS, nextStatuses } from "@/lib/status";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Manage bookings",
  description: "Admin booking management, inspector assignment and status control.",
};

export default async function AdminBookingsPage() {
  await requireAdmin("/admin/bookings");

  const [rows, inspectors, assignments] = await Promise.all([
    db
      .select({ booking: bookings, vehicle: vehicles, pkg: pricingPackages, customer: users.fullName, email: users.email })
      .from(bookings)
      .innerJoin(vehicles, eq(vehicles.id, bookings.vehicleId))
      .innerJoin(pricingPackages, eq(pricingPackages.id, bookings.packageId))
      .leftJoin(users, eq(users.id, bookings.userId))
      .orderBy(desc(bookings.createdAt))
      .limit(60),
    db.select({ id: users.id, name: users.fullName }).from(users).where(eq(users.role, "inspector")),
    db.select().from(inspectionAssignments),
  ]);

  return (
    <>
      <PageHeader
        eyebrow="Admin"
        title="Manage bookings"
        description="Confirm slots, assign inspectors and move bookings through the enforced workflow. Every change notifies the customer and is audit-logged."
      />
      <div className="container-page space-y-5 py-8">
        <Alert tone="info" title="Workflow enforcement">
          Status changes are validated against the booking workflow. To skip ahead you must first complete the intermediate
          steps — this keeps customer communication and inspector records consistent.
        </Alert>

        {rows.length === 0 ? (
          <EmptyState title="No bookings yet" description="Customer bookings appear here as soon as they are created." />
        ) : (
          rows.map(({ booking, vehicle, pkg, customer, email }) => {
            const assignment = assignments.find((row) => row.bookingId === booking.id);
            const inspector = assignment ? inspectors.find((row) => row.id === assignment.inspectorId) : null;
            return (
              <section key={booking.id} className="card p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="slate">{booking.reference}</Badge>
                      <StatusBadge status={booking.status} />
                      <Badge tone={booking.paymentStatus === "paid" ? "green" : "amber"}>
                        {booking.paymentStatus.replaceAll("_", " ")}
                      </Badge>
                      {booking.isDemo ? <Badge tone="blue">Demo</Badge> : null}
                    </div>
                    <h2 className="mt-2 text-lg font-semibold">
                      {vehicle.year} {vehicle.make} {vehicle.model} {vehicle.variant ?? ""}
                    </h2>
                    <p className="text-sm text-slate-600">
                      {customer ?? "Customer"} ({email ?? "—"}) · {vehicle.registrationNumber ?? "No registration"}
                    </p>
                    <p className="text-xs text-slate-500">
                      {formatDate(booking.scheduledDate)} · {booking.timeSlot} · {booking.addressLine}, {booking.city} ·{" "}
                      {km(vehicle.kilometres)} · {formatInr(booking.totalInr)}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Inspector: {inspector?.name ?? "Not assigned"} · Package: {pkg.name}
                    </p>
                    {booking.customerNotes ? (
                      <p className="mt-2 max-w-2xl rounded-lg bg-slate-50 p-3 text-xs text-slate-600">{booking.customerNotes}</p>
                    ) : null}
                  </div>
                </div>

                <div className="mt-5 grid gap-6 lg:grid-cols-2">
                  <div className="rounded-xl border border-slate-200 p-4">
                    <h3 className="text-sm font-semibold">Update status</h3>
                    <div className="mt-3">
                      <ActionForm action={updateBookingStatusAction} submitLabel="Update status" pendingLabel="Updating…">
                        <input type="hidden" name="bookingId" value={booking.id} />
                        <SelectField
                          name="status"
                          label="New status"
                          required
                          options={nextStatuses(booking.status).map((status) => ({
                            value: status,
                            label: BOOKING_STATUS_LABELS[status],
                          }))}
                          placeholder="Select next status"
                        />
                        <TextAreaField name="note" label="Note for the timeline" rows={2} />
                      </ActionForm>
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200 p-4">
                    <h3 className="text-sm font-semibold">Assign inspector</h3>
                    <div className="mt-3">
                      <ActionForm action={assignInspectorAction} submitLabel="Assign inspector" pendingLabel="Assigning…">
                        <input type="hidden" name="bookingId" value={booking.id} />
                        <SelectField
                          name="inspectorId"
                          label="Inspector"
                          required
                          defaultValue={assignment?.inspectorId ?? ""}
                          options={inspectors.map((row) => ({ value: row.id, label: row.name }))}
                        />
                        <div className="grid gap-4 sm:grid-cols-2">
                          <SelectField
                            name="timeSlot"
                            label="Time slot"
                            defaultValue={booking.timeSlot}
                            options={["09:00 – 11:00", "11:00 – 13:00", "14:00 – 16:00", "16:00 – 18:00"].map((slot) => ({
                              value: slot,
                              label: slot,
                            }))}
                          />
                          <label className="block text-sm font-medium text-slate-800">
                            Date
                            <input
                              type="date"
                              name="scheduledDate"
                              defaultValue={booking.scheduledDate}
                              className="field mt-1.5"
                              required
                            />
                          </label>
                        </div>
                        <TextAreaField name="notes" label="Assignment notes" rows={2} />
                      </ActionForm>
                    </div>
                  </div>
                </div>
              </section>
            );
          })
        )}
      </div>
    </>
  );
}
