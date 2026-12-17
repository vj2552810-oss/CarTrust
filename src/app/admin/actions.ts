"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { db } from "@/db";
import {
  auditLogs,
  bookingStatusHistory,
  bookings,
  inspectionAssignments,
  notifications,
  payments,
  pricingPackages,
  profiles,
  reports,
  serviceAreas,
  settings,
  supportMessages,
  supportTickets,
  users,
} from "@/db/schema";
import { logAudit } from "@/lib/audit";
import { hashPassword, requireAdmin } from "@/lib/auth";
import { notifyUser } from "@/lib/notifications";
import { rateLimit } from "@/lib/rate-limit";
import { canTransition } from "@/lib/status";
import {
  adminBookingUpdateSchema,
  assignmentSchema,
  firstIssue,
  packageSchema,
  paymentRecordSchema,
  reportReviewSchema,
  type ActionState,
} from "@/lib/validation";

export async function updateBookingStatusAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requireAdmin("/admin/bookings");
  const parsed = adminBookingUpdateSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) return { ok: false, message: firstIssue(parsed.error) };

  const rows = await db.select().from(bookings).where(eq(bookings.id, parsed.data.bookingId)).limit(1);
  const booking = rows[0];
  if (!booking) return { ok: false, message: "Booking not found." };
  if (!canTransition(booking.status, parsed.data.status)) {
    return {
      ok: false,
      message: `Cannot move from "${booking.status}" to "${parsed.data.status}". Follow the workflow order.`,
    };
  }

  await db
    .update(bookings)
    .set({
      status: parsed.data.status,
      statusReason: parsed.data.note || null,
      scheduledDate: parsed.data.scheduledDate || booking.scheduledDate,
      timeSlot: parsed.data.timeSlot || booking.timeSlot,
      updatedAt: new Date(),
      ...(parsed.data.status === "completed" ? { completedAt: new Date() } : {}),
      ...(parsed.data.status === "cancelled" ? { cancelledAt: new Date() } : {}),
    })
    .where(eq(bookings.id, booking.id));

  await db.insert(bookingStatusHistory).values({
    bookingId: booking.id,
    fromStatus: booking.status,
    toStatus: parsed.data.status,
    note: parsed.data.note || "Status updated by admin.",
    changedByUserId: admin.id,
  });

  await notifyUser({
    userId: booking.userId,
    type: "booking_status_updated",
    title: `Booking ${booking.reference} updated`,
    body: `Status is now ${parsed.data.status.replaceAll("_", " ")}${parsed.data.note ? `. Note: ${parsed.data.note}` : ""}.`,
    link: `/dashboard/bookings/${booking.id}`,
  });

  await logAudit({
    actorUserId: admin.id,
    action: "booking.status_updated",
    entityType: "booking",
    entityId: booking.id,
    metadata: { from: booking.status, to: parsed.data.status, note: parsed.data.note || null },
  });

  revalidatePath("/admin/bookings");
  revalidatePath(`/dashboard/bookings/${booking.id}`);
  return { ok: true, message: `Booking ${booking.reference} moved to ${parsed.data.status.replaceAll("_", " ")}.` };
}

export async function assignInspectorAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requireAdmin("/admin/bookings");
  const parsed = assignmentSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) return { ok: false, message: firstIssue(parsed.error) };

  const inspectorRows = await db
    .select({ id: users.id, name: users.fullName })
    .from(users)
    .where(and(eq(users.id, parsed.data.inspectorId), eq(users.role, "inspector"), eq(users.isActive, true)))
    .limit(1);
  const inspector = inspectorRows[0];
  if (!inspector) return { ok: false, message: "That inspector account is not active." };

  const bookingRows = await db.select().from(bookings).where(eq(bookings.id, parsed.data.bookingId)).limit(1);
  const booking = bookingRows[0];
  if (!booking) return { ok: false, message: "Booking not found." };

  const scheduledAt = new Date(`${parsed.data.scheduledDate}T09:00:00+05:30`);
  const existing = await db
    .select()
    .from(inspectionAssignments)
    .where(eq(inspectionAssignments.bookingId, booking.id))
    .limit(1);

  if (existing[0]) {
    await db
      .update(inspectionAssignments)
      .set({
        inspectorId: inspector.id,
        assignedByUserId: admin.id,
        scheduledAt,
        status: "assigned",
        notes: parsed.data.notes || null,
        updatedAt: new Date(),
      })
      .where(eq(inspectionAssignments.id, existing[0].id));
  } else {
    await db.insert(inspectionAssignments).values({
      bookingId: booking.id,
      inspectorId: inspector.id,
      assignedByUserId: admin.id,
      scheduledAt,
      status: "assigned",
      notes: parsed.data.notes || null,
    });
  }

  const nextStatus = booking.status === "confirmed" || booking.status === "new" ? "inspector_assigned" : booking.status;
  if (nextStatus !== booking.status && canTransition(booking.status, nextStatus)) {
    await db.update(bookings).set({ status: nextStatus, updatedAt: new Date() }).where(eq(bookings.id, booking.id));
    await db.insert(bookingStatusHistory).values({
      bookingId: booking.id,
      fromStatus: booking.status,
      toStatus: nextStatus,
      note: `Assigned to ${inspector.name}.`,
      changedByUserId: admin.id,
    });
  }

  await notifyUser({
    userId: inspector.id,
    type: "new_assignment",
    title: "New inspection assigned",
    body: `Booking ${booking.reference} has been assigned to you for ${parsed.data.scheduledDate} (${parsed.data.timeSlot}).`,
    link: `/inspector/jobs/${booking.id}`,
  });
  await notifyUser({
    userId: booking.userId,
    type: "inspector_assigned",
    title: "Inspector assigned",
    body: `${inspector.name} has been assigned to your ${parsed.data.scheduledDate} appointment (${parsed.data.timeSlot}).`,
    link: `/dashboard/bookings/${booking.id}`,
  });

  await logAudit({
    actorUserId: admin.id,
    action: "inspection.assigned",
    entityType: "booking",
    entityId: booking.id,
    metadata: { inspectorId: inspector.id, scheduledDate: parsed.data.scheduledDate, timeSlot: parsed.data.timeSlot },
  });

  revalidatePath("/admin/bookings");
  revalidatePath("/inspector");
  return { ok: true, message: `${inspector.name} assigned to ${booking.reference}.` };
}

export async function reviewReportAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requireAdmin("/admin/reports");
  const parsed = reportReviewSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) return { ok: false, message: firstIssue(parsed.error) };

  const rows = await db.select().from(reports).where(eq(reports.id, parsed.data.reportId)).limit(1);
  const report = rows[0];
  if (!report) return { ok: false, message: "Report not found." };

  const bookingRows = await db.select().from(bookings).where(eq(bookings.id, report.bookingId)).limit(1);
  const booking = bookingRows[0];
  if (!booking) return { ok: false, message: "Booking not found." };

  if (parsed.data.decision === "approve") {
    await db
      .update(reports)
      .set({ status: "approved", approvedByUserId: admin.id, approvedAt: new Date(), updatedAt: new Date() })
      .where(eq(reports.id, report.id));
    if (canTransition(booking.status, "completed")) {
      await db.update(bookings).set({ status: "completed", completedAt: new Date(), updatedAt: new Date() }).where(eq(bookings.id, booking.id));
      await db.insert(bookingStatusHistory).values({
        bookingId: booking.id,
        fromStatus: booking.status,
        toStatus: "completed",
        note: parsed.data.note || "Report approved by quality review.",
        changedByUserId: admin.id,
      });
    }
    await notifyUser({
      userId: booking.userId,
      type: "report_ready",
      title: "Your inspection report is ready",
      body: `Report for ${booking.reference} has been approved. Download it from your booking page.`,
      link: `/dashboard/bookings/${booking.id}/report`,
    });
  } else {
    await db.update(reports).set({ status: "rejected", updatedAt: new Date() }).where(eq(reports.id, report.id));
    if (canTransition(booking.status, "inspection_in_progress")) {
      await db.update(bookings).set({ status: "inspection_in_progress", updatedAt: new Date() }).where(eq(bookings.id, booking.id));
      await db.insert(bookingStatusHistory).values({
        bookingId: booking.id,
        fromStatus: booking.status,
        toStatus: "inspection_in_progress",
        note: parsed.data.note || "Report returned to inspector for changes.",
        changedByUserId: admin.id,
      });
    }
    const assignment = await db
      .select()
      .from(inspectionAssignments)
      .where(eq(inspectionAssignments.bookingId, booking.id))
      .limit(1);
    if (assignment[0]) {
      await notifyUser({
        userId: assignment[0].inspectorId,
        type: "report_changes_requested",
        title: "Report changes requested",
        body: `Booking ${booking.reference}: ${parsed.data.note || "Please update the report before resubmitting."}`,
        link: `/inspector/jobs/${booking.id}`,
      });
    }
  }

  await logAudit({
    actorUserId: admin.id,
    action: `report.${parsed.data.decision === "approve" ? "approved" : "rejected"}`,
    entityType: "report",
    entityId: report.id,
    metadata: { bookingId: booking.id, note: parsed.data.note || null },
  });

  revalidatePath("/admin/reports");
  revalidatePath(`/admin/reports/${report.id}`);
  revalidatePath(`/dashboard/bookings/${booking.id}`);
  return { ok: true, message: parsed.data.decision === "approve" ? "Report approved and customer notified." : "Report returned to the inspector." };
}

export async function savePackageAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requireAdmin("/admin/services");
  const parsed = packageSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) return { ok: false, message: firstIssue(parsed.error) };

  const features = String(formData.get("features") ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  const values = {
    name: parsed.data.name,
    tagline: parsed.data.tagline || null,
    description: parsed.data.description || null,
    checksCount: parsed.data.checksCount,
    priceInr: parsed.data.priceInr,
    turnaroundHours: parsed.data.turnaroundHours,
    includesHistory: Boolean(parsed.data.includesHistory),
    includesTestDrive: Boolean(parsed.data.includesTestDrive),
    includesDocumentReview: Boolean(parsed.data.includesDocumentReview),
    features,
    sortOrder: parsed.data.sortOrder ?? 0,
    updatedAt: new Date(),
  };

  const existing = await db.select().from(pricingPackages).where(eq(pricingPackages.slug, parsed.data.slug)).limit(1);
  if (existing[0]) {
    await db.update(pricingPackages).set(values).where(eq(pricingPackages.id, existing[0].id));
  } else {
    await db.insert(pricingPackages).values({ slug: parsed.data.slug, ...values });
  }

  await logAudit({
    actorUserId: admin.id,
    action: "pricing.package_saved",
    entityType: "pricing_package",
    entityId: parsed.data.slug,
    metadata: { priceInr: parsed.data.priceInr, checksCount: parsed.data.checksCount },
  });

  revalidatePath("/admin/services");
  revalidatePath("/pricing");
  return { ok: true, message: `Package "${parsed.data.name}" saved.` };
}

export async function togglePackageActiveAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin("/admin/services");
  const id = String(formData.get("packageId") ?? "");
  const rows = await db.select().from(pricingPackages).where(eq(pricingPackages.id, id)).limit(1);
  const pkg = rows[0];
  if (!pkg) return;
  await db.update(pricingPackages).set({ isActive: !pkg.isActive, updatedAt: new Date() }).where(eq(pricingPackages.id, id));
  await logAudit({
    actorUserId: admin.id,
    action: "pricing.package_toggled",
    entityType: "pricing_package",
    entityId: id,
    metadata: { isActive: !pkg.isActive },
  });
  revalidatePath("/admin/services");
  revalidatePath("/pricing");
}

export async function recordPaymentAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requireAdmin("/admin/payments");
  const parsed = paymentRecordSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) return { ok: false, message: firstIssue(parsed.error) };

  const bookingRows = await db.select().from(bookings).where(eq(bookings.id, parsed.data.bookingId)).limit(1);
  const booking = bookingRows[0];
  if (!booking) return { ok: false, message: "Booking not found." };

  const receipt = `CT-RCPT-${new Date().getFullYear()}-${Math.floor(Math.random() * 9000 + 1000)}`;
  const [payment] = await db
    .insert(payments)
    .values({
      bookingId: booking.id,
      userId: booking.userId,
      provider: parsed.data.mode,
      providerPaymentId: parsed.data.reference || null,
      amountInr: parsed.data.amountInr,
      status: "paid",
      receiptNumber: receipt,
      recordedByUserId: admin.id,
      paidAt: new Date(),
    })
    .returning();

  await db.update(bookings).set({ paymentStatus: "paid", updatedAt: new Date() }).where(eq(bookings.id, booking.id));

  await notifyUser({
    userId: booking.userId,
    type: "payment_recorded",
    title: `Payment recorded for ${booking.reference}`,
    body: `${new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(parsed.data.amountInr)} recorded via ${parsed.data.mode.replaceAll("_", " ")}. Receipt ${receipt}.`,
    link: `/dashboard/bookings/${booking.id}`,
  });

  await logAudit({
    actorUserId: admin.id,
    action: "payment.recorded",
    entityType: "payment",
    entityId: payment.id,
    metadata: { bookingId: booking.id, amountInr: parsed.data.amountInr, mode: parsed.data.mode, receipt },
  });

  revalidatePath("/admin/payments");
  revalidatePath(`/dashboard/bookings/${booking.id}`);
  return { ok: true, message: `Payment recorded. Receipt ${receipt}.` };
}

export async function replyTicketAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requireAdmin("/admin/support");
  const ticketId = String(formData.get("ticketId") ?? "");
  const message = String(formData.get("message") ?? "").trim();
  const status = String(formData.get("status") ?? "in_progress");
  if (message.length < 2) return { ok: false, message: "Write a reply before sending." };

  const rows = await db.select().from(supportTickets).where(eq(supportTickets.id, ticketId)).limit(1);
  const ticket = rows[0];
  if (!ticket) return { ok: false, message: "Ticket not found." };

  await db.insert(supportMessages).values({
    ticketId: ticket.id,
    authorUserId: admin.id,
    message,
    isStaff: true,
  });
  await db
    .update(supportTickets)
    .set({
      status: status as "open" | "in_progress" | "resolved" | "closed",
      assignedToUserId: ticket.assignedToUserId ?? admin.id,
      updatedAt: new Date(),
    })
    .where(eq(supportTickets.id, ticket.id));

  if (ticket.userId) {
    await notifyUser({
      userId: ticket.userId,
      type: "support_reply",
      title: `Reply on ${ticket.reference}`,
      body: message.slice(0, 160),
      link: "/dashboard/support",
    });
  }

  await logAudit({
    actorUserId: admin.id,
    action: "support.replied",
    entityType: "support_ticket",
    entityId: ticket.id,
    metadata: { status },
  });

  revalidatePath("/admin/support");
  revalidatePath("/dashboard/support");
  return { ok: true, message: "Reply recorded and customer notified in-app." };
}

export async function toggleUserStatusAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin("/admin/users");
  const userId = String(formData.get("userId") ?? "");
  const rows = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  const user = rows[0];
  if (!user || user.id === admin.id) return;
  await db.update(users).set({ isActive: !user.isActive, updatedAt: new Date() }).where(eq(users.id, user.id));
  await logAudit({
    actorUserId: admin.id,
    action: "user.status_toggled",
    entityType: "user",
    entityId: user.id,
    metadata: { isActive: !user.isActive },
  });
  revalidatePath("/admin/users");
}

export async function createInspectorAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requireAdmin("/admin/inspectors");
  const fullName = String(formData.get("fullName") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const phone = String(formData.get("phone") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (fullName.length < 2) return { ok: false, message: "Enter the inspector's full name." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return { ok: false, message: "Enter a valid email address." };
  if (password.length < 8 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    return { ok: false, message: "Password must be at least 8 characters with a letter and a number." };
  }

  const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
  if (existing.length) return { ok: false, message: "An account with this email already exists." };

  const [created] = await db
    .insert(users)
    .values({
      email,
      fullName,
      phone: phone || null,
      passwordHash: await hashPassword(password),
      role: "inspector",
    })
    .returning();
  await db.insert(profiles).values({ userId: created.id, city: "Belagavi", state: "Karnataka" });

  await logAudit({
    actorUserId: admin.id,
    action: "inspector.created",
    entityType: "user",
    entityId: created.id,
    metadata: { email },
  });

  revalidatePath("/admin/inspectors");
  return { ok: true, message: `Inspector ${fullName} created. Share the password securely and ask them to reset it after first sign-in.` };
}

export async function updateSettingsAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requireAdmin("/admin/settings");
  const key = String(formData.get("key") ?? "");
  const allowed = ["business", "inspection", "features"];
  if (!allowed.includes(key)) return { ok: false, message: "Unknown settings group." };

  const existing = await db.select().from(settings).where(eq(settings.key, key)).limit(1);
  const current = (existing[0]?.value ?? {}) as Record<string, unknown>;

  let next: Record<string, unknown> = { ...current };
  if (key === "business") {
    next = {
      ...current,
      supportEmail: String(formData.get("supportEmail") ?? ""),
      supportPhone: String(formData.get("supportPhone") ?? ""),
      address: String(formData.get("address") ?? ""),
      hours: String(formData.get("hours") ?? ""),
    };
  } else if (key === "inspection") {
    next = {
      ...current,
      radiusKm: Number(formData.get("radiusKm") ?? 25),
      maxJobsPerInspectorPerDay: Number(formData.get("maxJobsPerInspectorPerDay") ?? 4),
      reportSlaHours: Number(formData.get("reportSlaHours") ?? 24),
    };
  } else {
    next = {
      ...current,
      allowNewRegistrations: formData.get("allowNewRegistrations") === "on",
      onlinePaymentsEnabled: formData.get("onlinePaymentsEnabled") === "on",
      whatsappEnabled: formData.get("whatsappEnabled") === "on",
      emailEnabled: formData.get("emailEnabled") === "on",
      historyProviderConfigured: formData.get("historyProviderConfigured") === "on",
    };
  }

  if (existing[0]) {
    await db
      .update(settings)
      .set({ value: next, updatedByUserId: admin.id, updatedAt: new Date() })
      .where(eq(settings.key, key));
  } else {
    await db.insert(settings).values({ key, value: next, updatedByUserId: admin.id });
  }

  await logAudit({
    actorUserId: admin.id,
    action: "settings.updated",
    entityType: "settings",
    entityId: key,
    metadata: { keys: Object.keys(next) },
  });

  revalidatePath("/admin/settings");
  return { ok: true, message: "Settings saved." };
}

export async function toggleServiceAreaAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin("/admin/services");
  const id = String(formData.get("areaId") ?? "");
  const rows = await db.select().from(serviceAreas).where(eq(serviceAreas.id, id)).limit(1);
  const area = rows[0];
  if (!area) return;
  await db.update(serviceAreas).set({ isActive: !area.isActive }).where(eq(serviceAreas.id, id));
  await logAudit({
    actorUserId: admin.id,
    action: "service_area.toggled",
    entityType: "service_area",
    entityId: id,
    metadata: { isActive: !area.isActive },
  });
  revalidatePath("/admin/services");
}

export async function markNotificationReadAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin("/admin");
  const id = String(formData.get("notificationId") ?? "");
  await db.update(notifications).set({ readAt: new Date() }).where(and(eq(notifications.id, id), eq(notifications.userId, admin.id)));
  revalidatePath("/admin");
}
