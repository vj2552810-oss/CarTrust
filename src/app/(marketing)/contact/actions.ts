"use server";

import { randomBytes } from "node:crypto";

import { db } from "@/db";
import { supportMessages, supportTickets } from "@/db/schema";
import { logAudit } from "@/lib/audit";
import { rateLimit } from "@/lib/rate-limit";
import { contactSchema, firstIssue, fieldErrors, type ActionState } from "@/lib/validation";

export async function contactAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = contactSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { ok: false, message: firstIssue(parsed.error), fieldErrors: fieldErrors(parsed.error) };
  }

  const limit = rateLimit(`contact:${parsed.data.email}`, 4, 15 * 60 * 1000);
  if (!limit.ok) {
    return { ok: false, message: `Too many messages from this address. Try again in ${limit.retryAfterSeconds} seconds.` };
  }

  const reference = `CT-SUP-WEB-${randomBytes(3).toString("hex").toUpperCase()}`;
  const [ticket] = await db
    .insert(supportTickets)
    .values({
      reference,
      subject: parsed.data.message.slice(0, 120),
      category: "general",
      message: parsed.data.message,
      status: "open",
      priority: "normal",
      contactName: parsed.data.name,
      contactEmail: parsed.data.email,
      contactPhone: parsed.data.phone || null,
    })
    .returning();

  await db.insert(supportMessages).values({
    ticketId: ticket.id,
    message: parsed.data.message,
    isStaff: false,
  });

  await logAudit({
    actorUserId: null,
    action: "support.ticket_created_public",
    entityType: "support_ticket",
    entityId: ticket.id,
    metadata: { reference, email: parsed.data.email, topic: parsed.data.topic ?? null },
  });

  return {
    ok: true,
    message: `Thank you — your message is recorded as ticket ${reference}. Our Belagavi team replies within one working day. Email delivery is not configured in this environment, so replies appear in the support dashboard once the ticket is answered.`,
  };
}
