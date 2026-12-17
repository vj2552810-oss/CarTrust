import type { Metadata } from "next";
import { ActionForm, SelectField, TextAreaField } from "@/components/forms/action-form";
import { Alert, Badge, EmptyState, PageHeader, SectionHeading } from "@/components/ui";
import { replyTicketAction } from "@/app/admin/actions";
import { db } from "@/db";
import { bookings, supportMessages, supportTickets, users } from "@/db/schema";
import { desc, eq, inArray } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Support tickets",
  description: "Customer support queue with replies and status control.",
};

export default async function AdminSupportPage() {
  await requireAdmin("/admin/support");

  const tickets = await db
    .select({ ticket: supportTickets, customer: users.fullName, email: users.email, booking: bookings.reference })
    .from(supportTickets)
    .leftJoin(users, eq(users.id, supportTickets.userId))
    .leftJoin(bookings, eq(bookings.id, supportTickets.bookingId))
    .orderBy(desc(supportTickets.createdAt))
    .limit(60);

  const messages = tickets.length
    ? await db
        .select()
        .from(supportMessages)
        .where(inArray(supportMessages.ticketId, tickets.map((row) => row.ticket.id)))
        .orderBy(desc(supportMessages.createdAt))
    : [];

  const open = tickets.filter((row) => row.ticket.status === "open").length;

  return (
    <>
      <PageHeader
        eyebrow="Admin"
        title="Support tickets"
        description="Respond to customer questions, update ticket status and keep the conversation attached to the right booking."
      />
      <div className="container-page space-y-5 py-8">
        <Alert tone="info" title="Notification delivery">
          Replies are recorded in-app and generate an in-app notification for the customer. Email and WhatsApp delivery are only
          attempted when the relevant provider credentials are configured.
        </Alert>

        {tickets.length === 0 ? (
          <EmptyState title="No support tickets" description="Customer and website enquiries appear here." />
        ) : (
          tickets.map(({ ticket, customer, email, booking }) => {
            const thread = messages.filter((message) => message.ticketId === ticket.id);
            return (
              <section key={ticket.id} className="card p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="slate">{ticket.reference}</Badge>
                      <Badge tone={ticket.status === "resolved" || ticket.status === "closed" ? "green" : "amber"}>
                        {ticket.status.replace("_", " ")}
                      </Badge>
                      <Badge tone="blue">{ticket.category}</Badge>
                      {ticket.priority !== "normal" ? <Badge tone="rose">{ticket.priority}</Badge> : null}
                    </div>
                    <h2 className="mt-2 text-base font-semibold">{ticket.subject}</h2>
                    <p className="text-xs text-slate-500">
                      {customer ?? ticket.contactName ?? "Website enquiry"} · {email ?? ticket.contactEmail ?? "—"}
                      {booking ? ` · booking ${booking}` : ""} · {formatDateTime(ticket.createdAt)}
                    </p>
                  </div>
                </div>

                <p className="mt-3 text-sm leading-relaxed text-slate-700">{ticket.message}</p>

                <div className="mt-4 space-y-2">
                  {thread.map((message) => (
                    <div
                      key={message.id}
                      className={`rounded-xl border px-4 py-3 text-sm ${
                        message.isStaff ? "border-brand-200 bg-brand-50" : "border-slate-200 bg-slate-50"
                      }`}
                    >
                      <p className="text-xs font-semibold text-slate-500">
                        {message.isStaff ? "CarTrust team" : "Customer"} · {formatDateTime(message.createdAt)}
                      </p>
                      <p className="mt-1 leading-relaxed text-slate-700">{message.message}</p>
                    </div>
                  ))}
                </div>

                <div className="mt-4 border-t border-slate-200 pt-4">
                  <ActionForm action={replyTicketAction} submitLabel="Send reply" pendingLabel="Sending…" resetOnSuccess>
                    <input type="hidden" name="ticketId" value={ticket.id} />
                    <div className="grid gap-4 sm:grid-cols-[220px_1fr]">
                      <SelectField
                        name="status"
                        label="Ticket status"
                        defaultValue={ticket.status}
                        options={[
                          { value: "open", label: "Open" },
                          { value: "in_progress", label: "In progress" },
                          { value: "resolved", label: "Resolved" },
                          { value: "closed", label: "Closed" },
                        ]}
                      />
                      <TextAreaField name="message" label="Reply" rows={3} required />
                    </div>
                  </ActionForm>
                </div>
              </section>
            );
          })
        )}
      </div>
    </>
  );
}
