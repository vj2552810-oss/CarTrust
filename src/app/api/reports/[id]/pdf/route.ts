import { db } from "@/db";
import { bookings, inspectionAssignments, reports } from "@/db/schema";
import { logAudit } from "@/lib/audit";
import { getSessionUser } from "@/lib/auth";
import { generateReportPdf, loadReportBundle } from "@/lib/report";
import { and, eq, ne } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: any }) {
  const user = await getSessionUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const { id } = await context.params;
  const reportRows = await db.select().from(reports).where(eq(reports.id, id)).limit(1);
  const report = reportRows[0];
  if (!report) return new Response("Report not found", { status: 404 });

  const isAdmin = user.role === "admin";
  if (!isAdmin && user.role === "inspector") {
    const assignmentRows = await db.select({ id: inspectionAssignments.id })
      .from(inspectionAssignments)
      .where(and(
        eq(inspectionAssignments.bookingId, report.bookingId),
        eq(inspectionAssignments.inspectorId, user.id),
        ne(inspectionAssignments.status, "released"),
      )).limit(1);
    if (assignmentRows.length === 0) return new Response("Forbidden", { status: 403 });
  } else if (!isAdmin) {
    const bookingRows = await db.select({ id: bookings.id }).from(bookings)
      .where(and(eq(bookings.id, report.bookingId), eq(bookings.userId, user.id))).limit(1);
    if (bookingRows.length === 0) return new Response("Forbidden", { status: 403 });
    if (report.status !== "approved") return new Response("This report is not approved yet.", { status: 403 });
  }

  const bundle = await loadReportBundle(id);
  if (!bundle) return new Response("Report data unavailable", { status: 404 });
  const pdf = await generateReportPdf(bundle);
  await logAudit({
    actorUserId: user.id,
    action: "report.pdf_downloaded",
    entityType: "report",
    entityId: id,
    metadata: { bookingId: report.bookingId },
  });
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="CarTrust-${bundle.booking.reference}-report.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
