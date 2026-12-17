"use server";

import { randomBytes } from "node:crypto";
import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { db } from "@/db";
import {
  bookingStatusHistory,
  bookings,
  maintenanceEstimates,
  notifications,
  payments,
  priceEstimates,
  pricingPackages,
  profiles,
  serviceAreas,
  supportMessages,
  supportTickets,
  users,
  vehicleDocuments,
  vehicleHistoryRequests,
  vehicles,
  files as filesTable,
  inspectionAssignments,
} from "@/db/schema";
import { logAudit } from "@/lib/audit";
import { requireUser } from "@/lib/auth";
import { notifyAdmins, notifyUser } from "@/lib/notifications";
import { rateLimit } from "@/lib/rate-limit";
import { saveUploadedFile } from "@/lib/uploads";
import { evaluateMaintenance, evaluatePrice } from "@/lib/estimate";
import {
  bookingSchema,
  firstIssue,
  fieldErrors,
  maintenanceSchema,
  priceEstimateSchema,
  profileSchema,
  supportTicketSchema,
  ticketReplySchema,
  type ActionState,
} from "@/lib/validation";

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

/* ---------------------------------------------------------------- bookings */

export async function createBookingAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser("/dashboard/new-booking");
  const parsed = bookingSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { ok: false, message: firstIssue(parsed.error), fieldErrors: fieldErrors(parsed.error) };
  }

  const limit = rateLimit(`booking:${user.id}`, 8, 30 * 60 * 1000);
  if (!limit.ok) {
    return { ok: false, message: `Too many booking attempts. Try again in ${limit.retryAfterSeconds} seconds.` };
  }

  if (parsed.data.scheduledDate < todayIso()) {
    return { ok: false, message: "Inspection date cannot be in the past. Choose today or a later date." };
  }

  const pkgRows = await db
    .select()
    .from(pricingPackages)
    .where(and(eq(pricingPackages.id, parsed.data.packageId), eq(pricingPackages.isActive, true)))
    .limit(1);
  const pkg = pkgRows[0];
  if (!pkg) return { ok: false, message: "That inspection package is not available. Choose another package." };

  const areaRows = await db
    .select()
    .from(serviceAreas)
    .where(eq(serviceAreas.city, parsed.data.city))
    .limit(1);
  const area = areaRows[0];
  if (!area || !area.isActive) {
    return {
      ok: false,
      message: `${parsed.data.city} is not in our live service area yet. Belagavi is live today — please choose Belagavi or contact us about other cities.`,
      fieldErrors: { city: "Not in a live service area" },
    };
  }

  const year = new Date().getFullYear();
  const counterResult = await db.execute(sql`
    insert into booking_counters (year, last_number) values (${year}, 1)
    on conflict (year) do update set last_number = booking_counters.last_number + 1
    returning last_number
  `);
  const sequence = Number(counterResult.rows[0]?.last_number ?? 1);
  const reference = `CT-${year}-${String(sequence).padStart(4, "0")}`;
  const travelSurcharge = area.travelSurchargeInr ?? 0;
  const total = pkg.priceInr + travelSurcharge;

  const [vehicle] = await db
    .insert(vehicles)
    .values({
      ownerUserId: user.id,
      make: parsed.data.make,
      model: parsed.data.model,
      variant: parsed.data.variant || null,
      year: parsed.data.year,
      registrationNumber: parsed.data.registrationNumber ? parsed.data.registrationNumber.toUpperCase() : null,
      fuelType: parsed.data.fuelType || null,
      transmission: parsed.data.transmission || null,
      kilometres: parsed.data.kilometres,
      colour: parsed.data.colour || null,
      ownerCount: typeof parsed.data.ownerCount === "number" ? parsed.data.ownerCount : null,
      locationCity: parsed.data.city,
      locationState: parsed.data.state,
      sellerName: parsed.data.sellerName,
      sellerPhone: parsed.data.sellerPhone || null,
      sellerRelationship: parsed.data.sellerRelationship || null,
      askingPriceInr: typeof parsed.data.askingPriceInr === "number" ? parsed.data.askingPriceInr : null,
    })
    .returning();

  const [booking] = await db
    .insert(bookings)
    .values({
      reference,
      userId: user.id,
      vehicleId: vehicle.id,
      packageId: pkg.id,
      status: "new",
      scheduledDate: parsed.data.scheduledDate,
      timeSlot: parsed.data.timeSlot,
      inspectionType: parsed.data.inspectionType,
      addressLine: parsed.data.addressLine,
      city: parsed.data.city,
      state: parsed.data.state,
      pincode: parsed.data.pincode || null,
      basePriceInr: pkg.priceInr,
      travelSurchargeInr: travelSurcharge,
      totalInr: total,
      paymentStatus: "not_configured",
      consentHistoryCheck: Boolean(parsed.data.consentHistoryCheck),
      consentGivenAt: parsed.data.consentHistoryCheck ? new Date() : null,
      customerNotes: parsed.data.customerNotes || null,
    })
    .returning();

  await db.insert(bookingStatusHistory).values({
    bookingId: booking.id,
    fromStatus: null,
    toStatus: "new",
    note: "Booking created by customer.",
    changedByUserId: user.id,
  });

  await db.insert(payments).values({
    bookingId: booking.id,
    userId: user.id,
    provider: "not_configured",
    amountInr: total,
    status: "not_configured",
  });

  if (parsed.data.consentHistoryCheck) {
    await db.insert(vehicleHistoryRequests).values({
      bookingId: booking.id,
      userId: user.id,
      provider: "not_configured",
      status: "not_configured",
      consentGivenAt: new Date(),
      limitations:
        "Consent recorded. No authorised vehicle-history provider is connected in this environment, so ownership, accident, loan and service-history data cannot be retrieved and will be shown as unavailable.",
    });
  }

  await notifyUser({
    userId: user.id,
    type: "booking_confirmed_request",
    title: `Booking ${reference} received`,
    body: `Your inspection request for the ${vehicle.make} ${vehicle.model} is with our Belagavi team. We confirm slots within one working hour during business hours.`,
    link: `/dashboard/bookings/${booking.id}`,
  });

  await notifyAdmins({
    type: "new_booking",
    title: `New booking ${reference}`,
    body: `${user.fullName} requested a ${pkg.name} inspection in ${parsed.data.city} on ${parsed.data.scheduledDate} (${parsed.data.timeSlot}).`,
    link: `/admin/bookings`,
  });

  await logAudit({
    actorUserId: user.id,
    action: "booking.created",
    entityType: "booking",
    entityId: booking.id,
    metadata: { reference, package: pkg.slug, city: parsed.data.city, totalInr: total },
  });

  redirect(`/dashboard/bookings/${booking.id}?created=1`);
}

/* ------------------------------------------------------------ file uploads */

export async function uploadBookingFileAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser("/dashboard/bookings");
  const bookingId = String(formData.get("bookingId") ?? "");
  const kind = String(formData.get("kind") ?? "photo") === "document" ? "document" : "photo";
  const docType = String(formData.get("docType") ?? "other");
  const file = formData.get("file");

  if (!(file instanceof File)) return { ok: false, message: "Choose a file to upload." };

  const rows = await db.select().from(bookings).where(eq(bookings.id, bookingId)).limit(1);
  const booking = rows[0];
  if (!booking || (booking.userId !== user.id && user.role !== "admin")) {
    return { ok: false, message: "You do not have access to this booking." };
  }

  const limit = rateLimit(`upload:${user.id}`, 25, 15 * 60 * 1000);
  if (!limit.ok) return { ok: false, message: `Upload limit reached. Try again in ${limit.retryAfterSeconds} seconds.` };

  const saved = await saveUploadedFile({
    file,
    uploadedByUserId: user.id,
    bookingId,
    kind,
    label: kind === "document" ? docType : "Customer photo",
  });
  if (saved.error || !saved.file) return { ok: false, message: saved.error ?? "Upload failed." };

  if (kind === "document") {
    await db.insert(vehicleDocuments).values({
      bookingId,
      vehicleId: booking.vehicleId,
      fileId: saved.file.id,
      docType,
      status: "submitted",
      remarks: "Uploaded by customer. Awaiting review.",
    });
  }

  await logAudit({
    actorUserId: user.id,
    action: "file.uploaded",
    entityType: "file",
    entityId: saved.file.id,
    metadata: { bookingId, kind, docType, sizeBytes: saved.file.sizeBytes, mimeType: saved.file.mimeType },
  });

  revalidatePath(`/dashboard/bookings/${bookingId}`);
  return { ok: true, message: `${kind === "document" ? "Document" : "Photo"} uploaded successfully.` };
}

export async function deleteCustomerFileAction(formData: FormData): Promise<void> {
  const user = await requireUser("/dashboard/bookings");
  const fileId = String(formData.get("fileId") ?? "");
  const bookingId = String(formData.get("bookingId") ?? "");

  const fileRows = await db.select().from(filesTable).where(eq(filesTable.id, fileId)).limit(1);
  const file = fileRows[0];
  if (!file || file.uploadedByUserId !== user.id) return;

  await db.delete(filesTable).where(eq(filesTable.id, fileId));
  await logAudit({
    actorUserId: user.id,
    action: "file.deleted",
    entityType: "file",
    entityId: fileId,
    metadata: { bookingId, fileName: file.fileName },
  });
  revalidatePath(`/dashboard/bookings/${bookingId}`);
}

/* ---------------------------------------------------------------- estimates */

export async function savePriceEstimateAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser("/dashboard/estimates");
  const parsed = priceEstimateSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { ok: false, message: firstIssue(parsed.error), fieldErrors: fieldErrors(parsed.error) };
  }

  const evaluation = evaluatePrice({
    ...parsed.data,
    variant: parsed.data.variant || null,
    askingPriceInr: typeof parsed.data.askingPriceInr === "number" ? parsed.data.askingPriceInr : null,
  });

  await db.insert(priceEstimates).values({
    userId: user.id,
    make: parsed.data.make,
    model: parsed.data.model,
    variant: parsed.data.variant || null,
    year: parsed.data.year,
    kilometres: parsed.data.kilometres,
    city: parsed.data.city,
    condition: parsed.data.condition,
    askingPriceInr: typeof parsed.data.askingPriceInr === "number" ? parsed.data.askingPriceInr : null,
    estimatedMinInr: evaluation.estimatedMinInr,
    estimatedMaxInr: evaluation.estimatedMaxInr,
    confidence: evaluation.confidence,
    sources: evaluation.sources,
    assumptions: evaluation.assumptions,
  });

  await logAudit({
    actorUserId: user.id,
    action: "estimate.price_generated",
    entityType: "price_estimate",
    metadata: { make: parsed.data.make, model: parsed.data.model, confidence: evaluation.confidence },
  });

  revalidatePath("/dashboard/estimates");
  return {
    ok: true,
    message: `Indicative range generated: ${new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(evaluation.estimatedMinInr)} – ${new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(evaluation.estimatedMaxInr)}. Confidence ${evaluation.confidence}. This is not an appraisal.`,
  };
}

export async function saveMaintenanceEstimateAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser("/dashboard/estimates");
  const parsed = maintenanceSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { ok: false, message: firstIssue(parsed.error), fieldErrors: fieldErrors(parsed.error) };
  }

  const evaluation = evaluateMaintenance({
    year: parsed.data.year,
    kilometres: parsed.data.kilometres,
    serviceHistory: parsed.data.serviceHistory,
    make: parsed.data.make || undefined,
  });

  await db.insert(maintenanceEstimates).values({
    userId: user.id,
    year: parsed.data.year,
    kilometres: parsed.data.kilometres,
    serviceHistory: parsed.data.serviceHistory,
    yearOneMinInr: evaluation.yearOneMinInr,
    yearOneMaxInr: evaluation.yearOneMaxInr,
    threeYearMinInr: evaluation.threeYearMinInr,
    threeYearMaxInr: evaluation.threeYearMaxInr,
    findings: evaluation.findings,
    assumptions: evaluation.assumptions,
  });

  await logAudit({
    actorUserId: user.id,
    action: "estimate.maintenance_generated",
    entityType: "maintenance_estimate",
    metadata: { year: parsed.data.year, kilometres: parsed.data.kilometres },
  });

  revalidatePath("/dashboard/estimates");
  return {
    ok: true,
    message: `Maintenance estimate generated: 12 months ${new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(evaluation.yearOneMinInr)} – ${new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(evaluation.yearOneMaxInr)}. This is a planning estimate, not a quote.`,
  };
}

/* ------------------------------------------------------------------ profile */

export async function updateProfileAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser("/dashboard/profile");
  const parsed = profileSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { ok: false, message: firstIssue(parsed.error), fieldErrors: fieldErrors(parsed.error) };
  }

  await db
    .update(users)
    .set({ fullName: parsed.data.fullName, phone: parsed.data.phone || null, updatedAt: new Date() })
    .where(eq(users.id, user.id));

  const existing = await db.select().from(profiles).where(eq(profiles.userId, user.id)).limit(1);
  const values = {
    city: parsed.data.city || null,
    state: parsed.data.state || "Karnataka",
    addressLine: parsed.data.addressLine || null,
    pincode: parsed.data.pincode || null,
    marketingOptIn: Boolean(parsed.data.marketingOptIn),
    updatedAt: new Date(),
  };

  if (existing[0]) {
    await db.update(profiles).set(values).where(eq(profiles.userId, user.id));
  } else {
    await db.insert(profiles).values({ userId: user.id, ...values });
  }

  await logAudit({ actorUserId: user.id, action: "profile.updated", entityType: "user", entityId: user.id });
  revalidatePath("/dashboard/profile");
  return { ok: true, message: "Profile updated." };
}

/* ------------------------------------------------------------------ support */

export async function createTicketAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser("/dashboard/support");
  const parsed = supportTicketSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { ok: false, message: firstIssue(parsed.error), fieldErrors: fieldErrors(parsed.error) };
  }

  const limit = rateLimit(`ticket:${user.id}`, 6, 30 * 60 * 1000);
  if (!limit.ok) return { ok: false, message: `Too many tickets. Try again in ${limit.retryAfterSeconds} seconds.` };

  const reference = `CT-SUP-${new Date().getFullYear()}-${randomBytes(3).toString("hex").toUpperCase()}`;
  const [ticket] = await db
    .insert(supportTickets)
    .values({
      reference,
      userId: user.id,
      bookingId: parsed.data.bookingId || null,
      subject: parsed.data.subject,
      category: parsed.data.category,
      message: parsed.data.message,
      status: "open",
    })
    .returning();

  await db.insert(supportMessages).values({
    ticketId: ticket.id,
    authorUserId: user.id,
    message: parsed.data.message,
  });

  await notifyAdmins({
    type: "support_ticket",
    title: `New support ticket ${reference}`,
    body: `${user.fullName}: ${parsed.data.subject}`,
    link: `/admin/support`,
  });

  await logAudit({
    actorUserId: user.id,
    action: "support.ticket_created",
    entityType: "support_ticket",
    entityId: ticket.id,
    metadata: { reference, category: parsed.data.category },
  });

  revalidatePath("/dashboard/support");
  return { ok: true, message: `Support ticket ${reference} created. Our team replies within one working day.` };
}

export async function replyTicketAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser("/dashboard/support");
  const parsed = ticketReplySchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) return { ok: false, message: firstIssue(parsed.error) };

  const rows = await db.select().from(supportTickets).where(eq(supportTickets.id, parsed.data.ticketId)).limit(1);
  const ticket = rows[0];
  if (!ticket || ticket.userId !== user.id) return { ok: false, message: "Ticket not found." };

  await db.insert(supportMessages).values({
    ticketId: ticket.id,
    authorUserId: user.id,
    message: parsed.data.message,
  });
  await db.update(supportTickets).set({ status: "open", updatedAt: new Date() }).where(eq(supportTickets.id, ticket.id));

  revalidatePath("/dashboard/support");
  return { ok: true, message: "Reply added to your ticket." };
}

/* ------------------------------------------------------- booking lifecycle */

export async function cancelBookingAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser("/dashboard/bookings");
  const bookingId = String(formData.get("bookingId") ?? "");
  const reason = String(formData.get("reason") ?? "").trim();

  const rows = await db.select().from(bookings).where(eq(bookings.id, bookingId)).limit(1);
  const booking = rows[0];
  if (!booking || booking.userId !== user.id) return { ok: false, message: "Booking not found." };
  if (["completed", "cancelled"].includes(booking.status)) {
    return { ok: false, message: `This booking is already ${booking.status}.` };
  }
  if (booking.status === "inspection_in_progress") {
    return { ok: false, message: "The inspection has already started. Contact support to cancel." };
  }

  await db
    .update(bookings)
    .set({ status: "cancelled", statusReason: reason || "Cancelled by customer", cancelledAt: new Date(), updatedAt: new Date() })
    .where(eq(bookings.id, booking.id));

  await db.insert(bookingStatusHistory).values({
    bookingId: booking.id,
    fromStatus: booking.status,
    toStatus: "cancelled",
    note: reason || "Cancelled by customer",
    changedByUserId: user.id,
  });

  const assignment = await db
    .select()
    .from(inspectionAssignments)
    .where(eq(inspectionAssignments.bookingId, booking.id))
    .limit(1);
  if (assignment[0]) {
    await notifyUser({
      userId: assignment[0].inspectorId,
      type: "booking_cancelled",
      title: `Booking ${booking.reference} cancelled`,
      body: reason || "Cancelled by the customer. The slot has been released.",
      link: `/inspector/jobs/${booking.id}`,
    });
  }

  await notifyAdmins({
    type: "booking_cancelled",
    title: `Booking ${booking.reference} cancelled`,
    body: reason || "Cancelled by the customer.",
    link: "/admin/bookings",
  });

  await logAudit({
    actorUserId: user.id,
    action: "booking.cancelled",
    entityType: "booking",
    entityId: booking.id,
    metadata: { reason: reason || null },
  });

  revalidatePath(`/dashboard/bookings/${booking.id}`);
  return { ok: true, message: "Booking cancelled. Support has been notified." };
}

export async function requestHistoryCheckAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser("/dashboard/bookings");
  const bookingId = String(formData.get("bookingId") ?? "");
  const consent = formData.get("consent") === "on";

  const rows = await db.select().from(bookings).where(eq(bookings.id, bookingId)).limit(1);
  const booking = rows[0];
  if (!booking || booking.userId !== user.id) return { ok: false, message: "Booking not found." };

  const existing = await db
    .select()
    .from(vehicleHistoryRequests)
    .where(eq(vehicleHistoryRequests.bookingId, booking.id))
    .limit(1);

  const values = {
    provider: "not_configured",
    status: "not_configured" as const,
    consentGivenAt: consent ? new Date() : null,
    limitations:
      "No authorised vehicle-history provider is connected in this environment. Ownership, accident, loan and insurance-claim data cannot be retrieved and will not be estimated or invented.",
    updatedAt: new Date(),
  };

  if (existing[0]) {
    await db.update(vehicleHistoryRequests).set(values).where(eq(vehicleHistoryRequests.id, existing[0].id));
  } else {
    await db.insert(vehicleHistoryRequests).values({
      bookingId: booking.id,
      userId: user.id,
      ...values,
    });
  }

  if (consent) {
    await db
      .update(bookings)
      .set({ consentHistoryCheck: true, consentGivenAt: new Date() })
      .where(eq(bookings.id, booking.id));
  }

  await logAudit({
    actorUserId: user.id,
    action: "history.consent_recorded",
    entityType: "booking",
    entityId: booking.id,
    metadata: { consent, provider: "not_configured" },
  });

  revalidatePath(`/dashboard/bookings/${booking.id}`);
  return {
    ok: true,
    message:
      "Consent recorded. No authorised vehicle-history provider is connected yet, so this booking will show history data as unavailable rather than fabricated.",
  };
}

export async function markNotificationsReadAction(): Promise<void> {
  const user = await requireUser("/dashboard");
  await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(and(eq(notifications.userId, user.id), sql`${notifications.readAt} is null`));
  revalidatePath("/dashboard");
}
