"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { db } from "@/db";
import {
  bookingStatusHistory,
  bookings,
  files,
  inspectionAssignments,
  inspectionItems,
  inspectionResults,
  inspections,
  reports,
  users,
} from "@/db/schema";
import { logAudit } from "@/lib/audit";
import { requireInspector } from "@/lib/auth";
import { notifyAdmins, notifyUser } from "@/lib/notifications";
import { rateLimit } from "@/lib/rate-limit";
import { canTransition } from "@/lib/status";
import { saveUploadedFile } from "@/lib/uploads";
import { inspectionSubmitSchema, firstIssue, type ActionState } from "@/lib/validation";

async function assertAssigned(bookingId: string, userId: string, role: string) {
  if (role === "admin") return true;
  const rows = await db
    .select({ id: inspectionAssignments.id })
    .from(inspectionAssignments)
    .where(and(eq(inspectionAssignments.bookingId, bookingId), eq(inspectionAssignments.inspectorId, userId)))
    .limit(1);
  return rows.length > 0;
}

async function ensureInspection(bookingId: string, inspectorId: string) {
  const existing = await db.select().from(inspections).where(eq(inspections.bookingId, bookingId)).limit(1);
  if (existing[0]) return existing[0];
  const [created] = await db
    .insert(inspections)
    .values({ bookingId, inspectorId, status: "in_progress" })
    .returning();
  return created;
}

export async function startInspectionAction(formData: FormData): Promise<void> {
  const user = await requireInspector("/inspector");
  const bookingId = String(formData.get("bookingId") ?? "");
  if (!(await assertAssigned(bookingId, user.id, user.role))) redirect("/inspector?error=not-assigned");

  const bookingRows = await db.select().from(bookings).where(eq(bookings.id, bookingId)).limit(1);
  const booking = bookingRows[0];
  if (!booking) redirect("/inspector");

  await ensureInspection(bookingId, user.id);

  if (canTransition(booking.status, "inspection_in_progress")) {
    await db
      .update(bookings)
      .set({ status: "inspection_in_progress", updatedAt: new Date() })
      .where(eq(bookings.id, bookingId));
    await db.insert(bookingStatusHistory).values({
      bookingId,
      fromStatus: booking.status,
      toStatus: "inspection_in_progress",
      note: "Inspection started by inspector.",
      changedByUserId: user.id,
    });
    await notifyUser({
      userId: booking.userId,
      type: "inspection_started",
      title: "Your inspection has started",
      body: `The inspector has started the on-site inspection for booking ${booking.reference}.`,
      link: `/dashboard/bookings/${bookingId}`,
    });
    await logAudit({
      actorUserId: user.id,
      action: "inspection.started",
      entityType: "booking",
      entityId: bookingId,
      metadata: { reference: booking.reference },
    });
  }

  revalidatePath(`/inspector/jobs/${bookingId}`);
}

export async function saveChecklistBatchAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireInspector("/inspector");
  const bookingId = String(formData.get("bookingId") ?? "");
  if (!(await assertAssigned(bookingId, user.id, user.role))) {
    return { ok: false, message: "You are not assigned to this job." };
  }

  const limit = rateLimit(`checklist:${user.id}`, 20, 5 * 60 * 1000);
  if (!limit.ok) return { ok: false, message: `Too many saves. Try again in ${limit.retryAfterSeconds} seconds.` };

  const inspection = await ensureInspection(bookingId, user.id);
  const items = await db
    .select()
    .from(inspectionItems)
    .where(eq(inspectionItems.isActive, true));

  let saved = 0;
  const missingNotes: string[] = [];

  for (const item of items) {
    const status = String(formData.get(`status:${item.id}`) ?? "not_checked");
    if (!["pass", "attention", "fail", "not_checked"].includes(status)) continue;
    const notes = String(formData.get(`notes:${item.id}`) ?? "").trim();
    if ((status === "attention" || status === "fail") && !notes) {
      missingNotes.push(item.code);
      continue;
    }

    let evidenceFileId: string | null = null;
    const file = formData.get(`evidence:${item.id}`);
    if (file instanceof File && file.size > 0) {
      const savedFile = await saveUploadedFile({
        file,
        uploadedByUserId: user.id,
        bookingId,
        kind: "photo",
        label: `Evidence for ${item.code}`,
      });
      if (savedFile.file) evidenceFileId = savedFile.file.id;
    }

    const existing = await db
      .select()
      .from(inspectionResults)
      .where(and(eq(inspectionResults.inspectionId, inspection.id), eq(inspectionResults.itemId, item.id)))
      .limit(1);

    if (existing[0]) {
      await db
        .update(inspectionResults)
        .set({
          status: status as "pass" | "attention" | "fail" | "not_checked",
          notes: notes || null,
          evidenceFileId: evidenceFileId ?? existing[0].evidenceFileId,
          updatedByUserId: user.id,
          updatedAt: new Date(),
        })
        .where(eq(inspectionResults.id, existing[0].id));
    } else {
      await db.insert(inspectionResults).values({
        inspectionId: inspection.id,
        itemId: item.id,
        status: status as "pass" | "attention" | "fail" | "not_checked",
        notes: notes || null,
        evidenceFileId,
        updatedByUserId: user.id,
      });
    }
    saved += 1;
  }

  await db
    .update(inspections)
    .set({ updatedAt: new Date() })
    .where(eq(inspections.id, inspection.id));

  await logAudit({
    actorUserId: user.id,
    action: "inspection.checklist_saved",
    entityType: "inspection",
    entityId: inspection.id,
    metadata: { bookingId, saved, missingNotes },
  });

  revalidatePath(`/inspector/jobs/${bookingId}`);

  if (missingNotes.length) {
    return {
      ok: true,
      message: `${saved} item(s) saved. Add a note to ${missingNotes.slice(0, 5).join(", ")} before submitting — Attention and Fail items need an explanation.`,
    };
  }

  return { ok: true, message: `${saved} checklist item(s) saved.` };
}

export async function saveInspectionMetaAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireInspector("/inspector");
  const bookingId = String(formData.get("bookingId") ?? "");
  if (!(await assertAssigned(bookingId, user.id, user.role))) {
    return { ok: false, message: "You are not assigned to this job." };
  }

  const summary = String(formData.get("summary") ?? "").trim();
  const riskLevel = String(formData.get("riskLevel") ?? "unknown");
  const odometer = Number(formData.get("odometerReading") ?? 0);
  const limitations = String(formData.get("limitations") ?? "").trim();

  if (summary.length < 20) return { ok: false, message: "Add a summary of at least 20 characters." };

  const inspection = await ensureInspection(bookingId, user.id);
  await db
    .update(inspections)
    .set({
      summary,
      overallRiskLevel: riskLevel as "low" | "medium" | "high" | "unknown",
      odometerReading: Number.isFinite(odometer) && odometer > 0 ? odometer : null,
      limitations: limitations || null,
      updatedAt: new Date(),
    })
    .where(eq(inspections.id, inspection.id));

  await logAudit({
    actorUserId: user.id,
    action: "inspection.meta_saved",
    entityType: "inspection",
    entityId: inspection.id,
    metadata: { bookingId, riskLevel },
  });

  revalidatePath(`/inspector/jobs/${bookingId}`);
  return { ok: true, message: "Inspection summary saved." };
}

export async function uploadInspectionPhotoAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireInspector("/inspector");
  const bookingId = String(formData.get("bookingId") ?? "");
  const caption = String(formData.get("caption") ?? "").trim();
  if (!(await assertAssigned(bookingId, user.id, user.role))) {
    return { ok: false, message: "You are not assigned to this job." };
  }

  const file = formData.get("file");
  if (!(file instanceof File)) return { ok: false, message: "Choose a photo to upload." };

  const saved = await saveUploadedFile({
    file,
    uploadedByUserId: user.id,
    bookingId,
    kind: "photo",
    label: caption || "Inspection photo",
  });
  if (saved.error || !saved.file) return { ok: false, message: saved.error ?? "Upload failed." };

  await logAudit({
    actorUserId: user.id,
    action: "inspection.photo_uploaded",
    entityType: "file",
    entityId: saved.file.id,
    metadata: { bookingId, caption },
  });

  revalidatePath(`/inspector/jobs/${bookingId}`);
  return { ok: true, message: "Photo uploaded and attached to the report evidence." };
}

export async function submitInspectionAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireInspector("/inspector");
  const bookingId = String(formData.get("bookingId") ?? "");
  if (!(await assertAssigned(bookingId, user.id, user.role))) {
    return { ok: false, message: "You are not assigned to this job." };
  }

  const parsed = inspectionSubmitSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) return { ok: false, message: firstIssue(parsed.error) };

  const inspection = await ensureInspection(bookingId, user.id);
  const results = await db.select().from(inspectionResults).where(eq(inspectionResults.inspectionId, inspection.id));
  if (results.length === 0) {
    return { ok: false, message: "Complete at least part of the checklist before submitting." };
  }
  const flaggedWithoutNotes = results.filter(
    (result) => (result.status === "attention" || result.status === "fail") && !result.notes,
  );
  if (flaggedWithoutNotes.length) {
    return { ok: false, message: `${flaggedWithoutNotes.length} flagged item(s) still need a note before submission.` };
  }

  const repairItems = String(parsed.data.repairItems ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [label, severity, min, max] = line.split("|").map((part) => part.trim());
      return {
        label: label ?? "Repair item",
        severity: severity || "attention",
        estimatedMinInr: Number(min ?? 0) || 0,
        estimatedMaxInr: Number(max ?? 0) || 0,
      };
    });

  await db
    .update(inspections)
    .set({
      status: "report_ready",
      summary: parsed.data.summary,
      overallRiskLevel: parsed.data.overallRiskLevel,
      completedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(inspections.id, inspection.id));

  const existingReport = await db.select().from(reports).where(eq(reports.bookingId, bookingId)).limit(1);
  const reportValues = {
    inspectionId: inspection.id,
    status: "submitted" as const,
    riskLevel: parsed.data.overallRiskLevel,
    summary: parsed.data.summary,
    buyerGuidance: parsed.data.buyerGuidance || null,
    limitations: String(formData.get("limitations") ?? "") || null,
    repairItems,
    submittedAt: new Date(),
    generatedByUserId: user.id,
    updatedAt: new Date(),
  };

  let reportId: string;
  if (existingReport[0]) {
    await db.update(reports).set({ ...reportValues, version: existingReport[0].version + 1 }).where(eq(reports.id, existingReport[0].id));
    reportId = existingReport[0].id;
  } else {
    const [created] = await db.insert(reports).values({ bookingId, ...reportValues }).returning();
    reportId = created.id;
  }

  const bookingRows = await db.select().from(bookings).where(eq(bookings.id, bookingId)).limit(1);
  const booking = bookingRows[0];
  if (booking && canTransition(booking.status, "report_under_review")) {
    await db
      .update(bookings)
      .set({ status: "report_under_review", updatedAt: new Date() })
      .where(eq(bookings.id, bookingId));
    await db.insert(bookingStatusHistory).values({
      bookingId,
      fromStatus: booking.status,
      toStatus: "report_under_review",
      note: "Draft report submitted by inspector for quality review.",
      changedByUserId: user.id,
    });
  }

  await notifyAdmins({
    type: "report_submitted",
    title: "Report submitted for review",
    body: `${user.fullName} submitted the report for booking ${booking?.reference ?? bookingId}.`,
    link: "/admin/reports",
  });

  await logAudit({
    actorUserId: user.id,
    action: "report.submitted",
    entityType: "report",
    entityId: reportId,
    metadata: { bookingId, repairItems: repairItems.length },
  });

  revalidatePath(`/inspector/jobs/${bookingId}`);
  return { ok: true, message: "Report submitted for quality review. The customer is notified once it is approved." };
}

export async function releaseJobAction(formData: FormData): Promise<void> {
  const user = await requireInspector("/inspector");
  const bookingId = String(formData.get("bookingId") ?? "");
  const rows = await db
    .select()
    .from(inspectionAssignments)
    .where(and(eq(inspectionAssignments.bookingId, bookingId), eq(inspectionAssignments.inspectorId, user.id)))
    .limit(1);
  if (!rows[0]) redirect("/inspector");
  await db
    .update(inspectionAssignments)
    .set({ status: "released", updatedAt: new Date() })
    .where(eq(inspectionAssignments.id, rows[0].id));
  await db.update(users).set({ updatedAt: new Date() }).where(eq(users.id, user.id));
  await notifyAdmins({
    type: "job_released",
    title: "Inspector released a job",
    body: `Booking ${bookingId} was released and needs reassignment.`,
    link: "/admin/bookings",
  });
  revalidatePath("/inspector");
  redirect("/inspector");
}
