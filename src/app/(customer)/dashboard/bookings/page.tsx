import Link from "next/link";
import type { Metadata } from "next";
import { desc, eq } from "drizzle-orm";

import { Alert, Badge, EmptyState, PageHeader, StatusBadge } from "@/components/ui";
import { db } from "@/db";
import { bookings, pricingPackages, vehicles } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { formatDate, formatInr } from "@/lib/format";
import { BOOKING_STATUS_LABELS } from "@/lib/status";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "My bookings",
  description: "View and manage your CarTrust inspection bookings.",
};

export default async function BookingsPage() {
  const user = await requireUser("/dashboard/bookings");

  const rows = await db
    .select({ booking: bookings, vehicle: vehicles, pkg: pricingPackages })
    .from(bookings)
    .innerJoin(vehicles, eq(vehicles.id, bookings.vehicleId))
    .innerJoin(pricingPackages, eq(pricingPackages.id, bookings.packageId))
    .where(eq(bookings.userId, user.id))
    .orderBy(desc(bookings.createdAt));

  const groups = [
    { key: "active", label: "Active inspections", filter: (status: string) => !["completed", "cancelled"].includes(status) },
    { key: "completed", label: "Completed", filter: (status: string) => status === "completed" },
    { key: "cancelled", label: "Cancelled", filter: (status: string) => status === "cancelled" },
  ];

  return (
    <>
      <PageHeader
        eyebrow="My bookings"
        title="Inspection history and status"
        description="Every booking shows its current workflow status, assigned inspector, documents, estimates and report availability."
      >
        <Link href="/dashboard/new-booking" className="btn-primary">New inspection booking</Link>
      </PageHeader>

      <div className="container-page space-y-8 py-10">
        {rows.length === 0 ? (
          <EmptyState
            title="No bookings yet"
            description="Create your first inspection booking and it will appear here with a reference number and status timeline."
            actionLabel="Book an inspection"
            actionHref="/dashboard/new-booking"
          />
        ) : (
          groups.map((group) => {
            const items = rows.filter((row) => group.filter(row.booking.status));
            if (!items.length) return null;
            return (
              <section key={group.key}>
                <h2 className="text-lg font-semibold">{group.label}</h2>
                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  {items.map(({ booking, vehicle, pkg }) => (
                    <Link key={booking.id} href={`/dashboard/bookings/${booking.id}`} className="card p-5 hover:border-brand-300">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">{booking.reference}</p>
                          <h3 className="mt-1 text-base font-semibold">
                            {vehicle.make} {vehicle.model} {vehicle.variant ?? ""}
                          </h3>
                          <p className="text-xs text-slate-500">
                            {vehicle.year} · {vehicle.registrationNumber ?? "Registration pending"}
                            {vehicle.kilometres ? ` · ${vehicle.kilometres.toLocaleString("en-IN")} km` : ""}
                          </p>
                        </div>
                        <StatusBadge status={booking.status} />
                      </div>
                      <dl className="mt-4 grid grid-cols-2 gap-3 text-xs">
                        <div>
                          <dt className="text-slate-500 uppercase">Scheduled</dt>
                          <dd className="mt-0.5 font-medium text-navy-950">
                            {formatDate(booking.scheduledDate)} · {booking.timeSlot}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-slate-500 uppercase">Package</dt>
                          <dd className="mt-0.5 font-medium text-navy-950">{pkg.name}</dd>
                        </div>
                        <div>
                          <dt className="text-slate-500 uppercase">Amount</dt>
                          <dd className="mt-0.5 font-medium text-navy-950">{formatInr(booking.totalInr)}</dd>
                        </div>
                        <div>
                          <dt className="text-slate-500 uppercase">Payment</dt>
                          <dd className="mt-0.5">
                            <Badge tone={booking.paymentStatus === "paid" ? "green" : "amber"}>
                              {booking.paymentStatus.replaceAll("_", " ")}
                            </Badge>
                          </dd>
                        </div>
                      </dl>
                      <p className="mt-3 text-xs font-semibold text-brand-600">Open booking →</p>
                    </Link>
                  ))}
                </div>
              </section>
            );
          })
        )}

        <Alert tone="info" title="Statuses explained">
          New → Confirmed → Inspector assigned → Inspection scheduled → Inspection in progress → Report under review →
          Completed. Cancelled and Rescheduled are also supported. Status transitions are enforced on the server.
        </Alert>
        <p className="text-xs text-slate-500">
          Status labels in use: {Object.values(BOOKING_STATUS_LABELS).join(" · ")}
        </p>
      </div>
    </>
  );
}
