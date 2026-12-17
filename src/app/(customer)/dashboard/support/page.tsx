import type { Metadata } from "next";
import { ActionForm, SelectField, TextAreaField, TextField } from "@/components/forms/action-form";
import { Badge, EmptyState, SectionHeading } from "@/components/ui";
import { createTicketAction, replyTicketAction } from "@/app/(customer)/dashboard/actions";
import { requireUser } from "@/lib/auth";
import { db } from "@/db";
import { bookings, supportMessages, supportTickets } from "@/db/schema";
import { desc, eq, inArray } from "drizzle-orm";
import { formatDateTime } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Support",
  description: "Raise and track CarTrust support tickets.",
};

const categories = [
  { value: "general", label: "General question" },
  { value: "booking", label: "Booking or scheduling" },
  { value: "inspection", label: "Inspection or inspector" },
  { value: "report", label: "Report content" },
  { value: "payment", label: "Payment or refund" },
  { value: "technical", label: "Technical issue" },
];

export default async function SupportPage({ searchParams }: { searchParams: Promise<{ booking?: string }> }) {
  const user = await requireUser("/dashboard/support");
  const params = await searchParams;

  const [tickets, bookingRows] = await Promise.all([
    db.select().from(supportTickets).where(eq(supportTickets.userId, user.id)).orderBy(desc(supportTickets.createdAt)),
    db.select({ id: bookings.id, reference: bookings.reference }).from(bookings).where(eq(bookings.userId, user.id)),
  ]);

  const messages = tickets.length
    ? await db
        .select()
        .from(supportMessages)
        .where(inArray(supportMessages.ticketId, tickets.map((ticket) => ticket.id)))
        .orderBy(desc(supportMessages.createdAt))
    : [];

  return (
    <div className="space-y-8">
      <div>
        <p className="eyebrow">Support</p>
        <h1 className="mt-1 text-2xl font-semibold">Help with your inspection</h1>
        <p className="mt-1 max-w-2xl text-sm text-slate-600">
          Raise a ticket for booking changes, report questions or technical issues. Our Belagavi team replies within one
          working day.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.3fr]">
        <section className="card p-6">
          <SectionHeading eyebrow="New ticket" title="Tell us what you need" />
          <div className="mt-5">
            <ActionForm action={createTicketAction} submitLabel="Create ticket" pendingLabel="Creating…" resetOnSuccess>
              <TextField name="subject" label="Subject" required placeholder="Can the inspection move to the seller's location?" />
              <SelectField name="category" label="Category" required defaultValue="general" options={categories} />
              <SelectField
                name="bookingId"
                label="Related booking (optional)"
                options={bookingRows.map((booking) => ({ value: booking.id, label: booking.reference }))}
                defaultValue={params.booking ?? ""}
                placeholder="No specific booking"
              />
              <TextAreaField
                name="message"
                label="Message"
                required
                rows={5}
                placeholder="Describe the issue and what you have already tried."
              />
            </ActionForm>
          </div>
        </section>

        <section className="space-y-4">
          <SectionHeading eyebrow="Your tickets" title="History" />
          {tickets.length === 0 ? (
            <EmptyState
              title="No support tickets"
              description="When you raise a ticket it appears here with the full conversation and status."
            />
          ) : (
            tickets.map((ticket) => (
              <div key={ticket.id} className="card p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">{ticket.reference}</p>
                    <h3 className="mt-1 text-base font-semibold">{ticket.subject}</h3>
                    <p className="mt-1 text-xs text-slate-500">
                      {ticket.category} · opened {formatDateTime(ticket.createdAt)}
                    </p>
                  </div>
                  <Badge tone={ticket.status === "resolved" || ticket.status === "closed" ? "green" : "amber"}>
                    {ticket.status.replace("_", " ")}
                  </Badge>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-slate-700">{ticket.message}</p>

                <div className="mt-4 space-y-2">
                  {messages
                    .filter((message) => message.ticketId === ticket.id)
                    .map((message) => (
                      <div
                        key={message.id}
                        className={`rounded-xl border px-4 py-3 text-sm ${
                          message.isStaff ? "border-brand-200 bg-brand-50" : "border-slate-200 bg-slate-50"
                        }`}
                      >
                        <p className="text-xs font-semibold text-slate-500">
                          {message.isStaff ? "CarTrust team" : "You"} · {formatDateTime(message.createdAt)}
                        </p>
                        <p className="mt-1 leading-relaxed text-slate-700">{message.message}</p>
                      </div>
                    ))}
                </div>

                {ticket.status !== "closed" ? (
                  <div className="mt-4 border-t border-slate-200 pt-4">
                    <ActionForm action={replyTicketAction} submitLabel="Send reply" pendingLabel="Sending…" resetOnSuccess>
                      <input type="hidden" name="ticketId" value={ticket.id} />
                      <TextAreaField name="message" label="Add to this ticket" rows={2} required />
                    </ActionForm>
                  </div>
                ) : null}
              </div>
            ))
          )}
        </section>
      </div>
    </div>
  );
}
