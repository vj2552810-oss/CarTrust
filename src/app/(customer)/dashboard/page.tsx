import Link from "next/link";
import { and, count, desc, eq, isNull } from "drizzle-orm";

import { markNotificationsReadAction } from "@/app/(customer)/dashboard/actions";
import { Alert, Badge, EmptyState, SectionHeading, StatCard, StatusBadge } from "@/components/ui";
import { db } from "@/db";
import { bookings, notifications, pricingPackages, vehicles } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { formatDate, formatDateTime, formatInr } from "@/lib/format";
import { BOOKING_STATUS_DESCRIPTIONS } from "@/lib/status";

export const dynamic = "force-dynamic";

export default async function CustomerDashboardPage() {
  const user = await requireUser("/dashboard");

  const [bookingRows, stats, unread] = await Promise.all([
    db
      .select({ booking: bookings, vehicle: vehicles, pkg: pricingPackages })
      .from(bookings)
      .innerJoin(vehicles, eq(vehicles.id, bookings.vehicleId))
      .innerJoin(pricingPackages, eq(pricingPackages.id, bookings.packageId))
      .where(eq(bookings.userId, user.id))
      .orderBy(desc(bookings.createdAt))
      .limit(6),
    db
      .select({ status: bookings.status, total: count() })
      .from(bookings)
      .where(eq(bookings.userId, user.id))
      .groupBy(bookings.status),
    db
      .select()
      .from(notifications)
      .where(and(eq(notifications.userId, user.id), isNull(notifications.readAt)))
      .orderBy(desc(notifications.createdAt))
      .limit(5),
  ]);

  const total = stats.reduce((sum, row) => sum + Number(row.total), 0);
  const active = stats
    .filter((row) => !["completed", "cancelled"].includes(row.status))
    .reduce((sum, row) => sum + Number(row.total), 0);
  const completed = stats.find((row) => row.status === "completed")?.total ?? 0;
  const nextBooking = bookingRows.find((row) => !["completed", "cancelled"].includes(row.booking.status));

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Overview</p>
          <h1 className="mt-1 text-2xl font-semibold">Welcome back, {user.fullName.split(" ")[0]}</h1>
          <p className="mt-1 text-sm text-slate-600">
            Track inspections, download approved reports and manage your vehicle documents.
          </p>
        </div>
        <div className="flex gap-3">
          <Link href="/dashboard/new-booking" className="btn-primary">New inspection booking</Link>
          <Link href="/dashboard/bookings" className="btn-secondary">All bookings</Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total bookings" value={total} hint="All inspection requests" />
        <StatCard label="In progress" value={active} hint="Active or scheduled" />
        <StatCard label="Reports ready" value={completed} hint="Approved and downloadable" />
        <StatCard
          label="Next appointment"
          value={nextBooking ? formatDate(nextBooking.booking.scheduledDate) : "—"}
          hint={nextBooking ? nextBooking.booking.timeSlot : "No upcoming appointment"}
        />
      </div>

      {nextBooking ? (
        <div className="card p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="eyebrow">Next appointment</p>
              <h2 className="mt-1 text-lg font-semibold">
                {nextBooking.vehicle.make} {nextBooking.vehicle.model} {nextBooking.vehicle.variant ?? ""}
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                {nextBooking.booking.reference} · {formatDate(nextBooking.booking.scheduledDate)} · {nextBooking.booking.timeSlot}
              </p>
              <p className="mt-2 text-sm text-slate-600">{nextBooking.booking.addressLine}, {nextBooking.booking.city}</p>
            </div>
            <div className="flex flex-col items-start gap-2 sm:items-end">
              <StatusBadge status={nextBooking.booking.status} />
              <p className="max-w-sm text-xs leading-relaxed text-slate-500">
                {BOOKING_STATUS_DESCRIPTIONS[nextBooking.booking.status]}
              </p>
              <Link href={`/dashboard/bookings/${nextBooking.booking.id}`} className="btn-secondary btn-sm">
                Open booking
              </Link>
            </div>
          </div>
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <section className="card p-6">
          <SectionHeading
            eyebrow="Recent activity"
            title="Your bookings"
            action={<Link href="/dashboard/bookings" className="btn-ghost btn-sm">View all</Link>}
          />
          {bookingRows.length === 0 ? (
            <div className="mt-6">
              <EmptyState
                title="No inspections booked yet"
                description="Create your first booking to get a structured, evidence-backed inspection of the car you are considering."
                actionLabel="Book an inspection"
                actionHref="/dashboard/new-booking"
              />
            </div>
          ) : (
            <div className="mt-5 overflow-x-auto">
              <table className="table-base min-w-[640px]">
                <thead>
                  <tr>
                    <th scope="col">Reference</th>
                    <th scope="col">Vehicle</th>
                    <th scope="col">Date</th>
                    <th scope="col">Status</th>
                    <th scope="col">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {bookingRows.map(({ booking, vehicle }) => (
                    <tr key={booking.id}>
                      <td>
                        <Link href={`/dashboard/bookings/${booking.id}`} className="font-medium text-brand-600 hover:underline">
                          {booking.reference}
                        </Link>
                      </td>
                      <td>
                        <span className="font-medium text-navy-950">
                          {vehicle.make} {vehicle.model}
                        </span>
                        <span className="block text-xs text-slate-500">
                          {vehicle.year} · {vehicle.registrationNumber ?? "Registration pending"}
                        </span>
                      </td>
                      <td>{formatDate(booking.scheduledDate)}</td>
                      <td><StatusBadge status={booking.status} /></td>
                      <td>{formatInr(booking.totalInr)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="card p-6">
          <SectionHeading eyebrow="Notifications" title="Latest updates" />
          {unread.length === 0 ? (
            <p className="mt-5 text-sm text-slate-600">You are all caught up. Booking and report notifications appear here.</p>
          ) : (
            <ul className="mt-5 space-y-3">
              {unread.map((notification) => (
                <li key={notification.id} className="rounded-xl border border-slate-200 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-semibold text-navy-950">{notification.title}</p>
                    <Badge tone="blue">{notification.type.replaceAll("_", " ")}</Badge>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">{notification.body}</p>
                  <p className="mt-2 text-[11px] text-slate-400">{formatDateTime(notification.createdAt)}</p>
                  {notification.link ? (
                    <Link href={notification.link} className="mt-2 inline-block text-xs font-semibold text-brand-600 hover:underline">
                      View →
                    </Link>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
          <form action={markNotificationsReadAction} className="mt-4">
            <button type="submit" className="btn-ghost btn-sm">Mark all as read</button>
          </form>
        </section>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Link href="/dashboard/estimates" className="card p-5 hover:border-brand-300">
          <h2 className="text-base font-semibold">Price & maintenance estimates</h2>
          <p className="mt-1 text-sm text-slate-600">
            Generate an indicative price range and a 12/36-month maintenance estimate with assumptions attached.
          </p>
        </Link>
        <Link href="/dashboard/support" className="card p-5 hover:border-brand-300">
          <h2 className="text-base font-semibold">Support</h2>
          <p className="mt-1 text-sm text-slate-600">
            Raise a ticket about a booking, a report or a document and track the reply here.
          </p>
        </Link>
        <Link href="/dashboard/profile" className="card p-5 hover:border-brand-300">
          <h2 className="text-base font-semibold">Profile & security</h2>
          <p className="mt-1 text-sm text-slate-600">
            Update your contact details and review how your information is used.
          </p>
        </Link>
      </div>

      <Alert tone="info" title="Demo environment">
        Bookings and reports you create here are stored in the demo database. The seeded customer, vehicle and report records
        are fictional and labelled as demo data.
      </Alert>
      <p className="text-xs text-slate-400">Rendered at {formatDateTime(new Date())}</p>
    </div>
  );
}
