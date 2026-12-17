import type { Metadata } from "next";
import { ActionForm, SelectField, TextField } from "@/components/forms/action-form";
import { Alert, Badge, PageHeader, SectionHeading, StatCard } from "@/components/ui";
import { recordPaymentAction } from "@/app/admin/actions";
import { db } from "@/db";
import { bookings, payments, users } from "@/db/schema";
import { desc, eq, sql } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";
import { paymentIntegrationStatus } from "@/lib/email";
import { formatDateTime, formatInr } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Payments",
  description: "Payment records, provider status and manual receipting.",
};

export default async function AdminPaymentsPage() {
  await requireAdmin("/admin/payments");
  const integration = paymentIntegrationStatus();

  const [rows, pendingBookings, totals] = await Promise.all([
    db
      .select({ payment: payments, booking: bookings, customer: users.fullName })
      .from(payments)
      .innerJoin(bookings, eq(bookings.id, payments.bookingId))
      .leftJoin(users, eq(users.id, payments.userId))
      .orderBy(desc(payments.createdAt))
      .limit(80),
    db.select().from(bookings).where(eq(bookings.paymentStatus, "not_configured")).orderBy(desc(bookings.createdAt)).limit(40),
    db
      .select({ status: payments.status, total: sql<string>`coalesce(sum(${payments.amountInr}), 0)`, count: sql<number>`count(*)` })
      .from(payments)
      .groupBy(payments.status),
  ]);

  const paidTotal = Number(totals.find((row) => row.status === "paid")?.total ?? 0);
  const pendingCount = Number(totals.find((row) => row.status === "pending")?.count ?? 0);

  return (
    <>
      <PageHeader
        eyebrow="Admin"
        title="Payments"
        description="Payment provider status, recorded payments and manual receipting for cash or UPI collected at the inspection."
      />
      <div className="container-page space-y-6 py-8">
        <Alert tone={integration.configured ? "success" : "warning"} title="Payment provider">
          {integration.note}
        </Alert>

        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard label="Recorded revenue" value={formatInr(paidTotal)} hint="All paid records" />
          <StatCard label="Pending payments" value={pendingCount} hint="Awaiting collection" />
          <StatCard label="Provider" value={integration.configured ? "Connected" : "Not configured"} hint={integration.provider} />
        </div>

        <section className="card p-6">
          <SectionHeading
            eyebrow="Manual receipt"
            title="Record a payment"
            description="Use this when payment is collected in cash or UPI. A receipt number is generated and the customer is notified in-app."
          />
          <div className="mt-4 max-w-2xl">
            <ActionForm action={recordPaymentAction} submitLabel="Record payment" pendingLabel="Recording…" resetOnSuccess>
              <SelectField
                name="bookingId"
                label="Booking"
                required
                options={pendingBookings.map((booking) => ({
                  value: booking.id,
                  label: `${booking.reference} — ${formatInr(booking.totalInr)}`,
                }))}
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField name="amountInr" label="Amount (₹)" type="number" required placeholder="1999" />
                <SelectField
                  name="mode"
                  label="Payment mode"
                  required
                  options={[
                    { value: "cash", label: "Cash" },
                    { value: "upi", label: "UPI" },
                    { value: "bank_transfer", label: "Bank transfer" },
                    { value: "card", label: "Card" },
                  ]}
                />
              </div>
              <TextField name="reference" label="Transaction reference (optional)" placeholder="UPI ref / receipt no." />
            </ActionForm>
          </div>
        </section>

        <section className="card p-6">
          <SectionHeading eyebrow="Ledger" title="Recent payment records" />
          <div className="mt-4 overflow-x-auto">
            <table className="table-base min-w-[760px]">
              <thead>
                <tr>
                  <th scope="col">Booking</th>
                  <th scope="col">Customer</th>
                  <th scope="col">Amount</th>
                  <th scope="col">Mode</th>
                  <th scope="col">Status</th>
                  <th scope="col">Receipt</th>
                  <th scope="col">Recorded</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ payment, booking, customer }) => (
                  <tr key={payment.id}>
                    <td className="font-medium text-navy-950">{booking.reference}</td>
                    <td>{customer ?? "Customer"}</td>
                    <td>{formatInr(payment.amountInr)}</td>
                    <td className="capitalize">{payment.provider.replaceAll("_", " ")}</td>
                    <td>
                      <Badge tone={payment.status === "paid" ? "green" : payment.status === "pending" ? "amber" : "slate"}>
                        {payment.status.replaceAll("_", " ")}
                      </Badge>
                    </td>
                    <td className="font-mono text-xs">{payment.receiptNumber ?? "—"}</td>
                    <td className="text-xs">
                      {payment.paidAt ? formatDateTime(payment.paidAt) : formatDateTime(payment.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </>
  );
}
