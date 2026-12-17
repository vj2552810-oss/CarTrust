import Link from "next/link";
import type { Metadata } from "next";
import { eq } from "drizzle-orm";

import { ActionForm, SelectField, TextAreaField } from "@/components/forms/action-form";
import { Alert, Badge, InspectionStatusBadge, KeyValue, PageHeader, RiskBadge, SectionHeading } from "@/components/ui";
import { reviewReportAction } from "@/app/admin/actions";
import { db } from "@/db";
import { bookings, reports } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { formatDate, formatDateTime, formatInr } from "@/lib/format";
import { loadReportBundle } from "@/lib/report";
import { REPORT_STATUS_LABELS } from "@/lib/status";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Review report",
  description: "Quality review of a submitted inspection report.",
};

export default async function AdminReportReviewPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin("/admin/reports");
  const { id } = await params;

  const rows = await db.select().from(reports).where(eq(reports.id, id)).limit(1);
  const report = rows[0];
  if (!report) {
    return (
      <div className="card p-8">
        <h1 className="text-xl font-semibold">Report not found</h1>
        <Link href="/admin/reports" className="btn-secondary mt-4">Back to reports</Link>
      </div>
    );
  }

  const bundle = await loadReportBundle(report.id);
  const bookingRows = await db.select().from(bookings).where(eq(bookings.id, report.bookingId)).limit(1);
  const booking = bookingRows[0];

  const flagged = bundle?.checklist.filter((row) => row.status === "attention" || row.status === "fail") ?? [];

  return (
    <>
      <PageHeader
        eyebrow={`Report review · ${booking?.reference ?? ""}`}
        title={bundle ? `${bundle.vehicle.year} ${bundle.vehicle.make} ${bundle.vehicle.model}` : "Report"}
        description={bundle ? `${bundle.vehicle.registrationNumber ?? "No registration"} · ${bundle.package.name} · ${formatDate(bundle.booking.scheduledDate)}` : ""}
      >
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={report.status === "approved" ? "green" : report.status === "rejected" ? "rose" : "amber"}>
            {REPORT_STATUS_LABELS[report.status]}
          </Badge>
          <RiskBadge level={report.riskLevel} />
          <span className="text-xs text-slate-500">Version {report.version}</span>
          <Link href="/admin/reports" className="btn-secondary btn-sm">All reports</Link>
        </div>
      </PageHeader>

      <div className="container-page grid gap-6 py-8 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          <section className="card p-6">
            <SectionHeading eyebrow="Quality" title="Review focus" />
            <ul className="mt-3 grid gap-2 text-sm text-slate-700 sm:grid-cols-2">
              <li>• Every Attention/Fail item has a factual note.</li>
              <li>• Photo evidence exists for visible findings.</li>
              <li>• Risk rating matches the findings.</li>
              <li>• Estimates are labelled with assumptions.</li>
              <li>• History data is marked unavailable, not invented.</li>
              <li>• Buyer guidance is actionable and honest.</li>
            </ul>
          </section>

          <section className="card p-6">
            <SectionHeading eyebrow="Findings" title={`Flagged items (${flagged.length})`} />
            <div className="mt-4 space-y-2">
              {flagged.length === 0 ? (
                <p className="text-sm text-slate-600">No Attention or Fail items recorded.</p>
              ) : (
                flagged.map((row) => (
                  <div key={`${row.code}-${row.label}`} className="rounded-xl border border-slate-200 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-navy-950">
                        <span className="mr-2 font-mono text-xs text-slate-400">{row.code}</span>
                        {row.label}
                      </p>
                      <div className="flex items-center gap-2">
                        <InspectionStatusBadge status={row.status} />
                        {row.hasEvidence ? <Badge tone="green">Evidence</Badge> : <Badge tone="amber">No evidence</Badge>}
                      </div>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">{row.notes ?? "No note recorded."}</p>
                  </div>
                ))
              )}
            </div>
          </section>

          <section className="card p-6">
            <SectionHeading eyebrow="Content" title="Summary, guidance and estimates" />
            <div className="mt-4 space-y-4 text-sm leading-relaxed text-slate-700">
              <div>
                <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">Inspector summary</p>
                <p className="mt-1">{bundle?.report.summary ?? "—"}</p>
              </div>
              <div>
                <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">Buyer guidance</p>
                <p className="mt-1">{bundle?.report.buyerGuidance ?? "—"}</p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 p-3">
                  <p className="text-xs tracking-wide text-slate-500 uppercase">Indicative price</p>
                  <p className="mt-1 font-semibold text-navy-950">
                    {formatInr(report.priceMinInr)} – {formatInr(report.priceMaxInr)}
                  </p>
                  <p className="text-xs text-slate-500">Confidence {report.priceConfidence ?? "—"}</p>
                </div>
                <div className="rounded-xl border border-slate-200 p-3">
                  <p className="text-xs tracking-wide text-slate-500 uppercase">Maintenance (12 mo)</p>
                  <p className="mt-1 font-semibold text-navy-950">
                    {formatInr(report.maintenanceYearOneMinInr)} – {formatInr(report.maintenanceYearOneMaxInr)}
                  </p>
                </div>
              </div>
              <div>
                <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">Repair items</p>
                <ul className="mt-1 space-y-1 text-sm">
                  {(report.repairItems ?? []).map((item) => (
                    <li key={item.label} className="flex justify-between gap-3">
                      <span>{item.label}</span>
                      <span className="font-medium text-navy-950">
                        {formatInr(item.estimatedMinInr)} – {formatInr(item.estimatedMaxInr)}
                      </span>
                    </li>
                  ))}
                  {(report.repairItems ?? []).length === 0 ? <li className="text-slate-500">None recorded.</li> : null}
                </ul>
              </div>
            </div>
          </section>
        </div>

        <aside className="space-y-5">
          <section className="card p-6">
            <SectionHeading eyebrow="Decision" title="Approve or return" />
            <p className="mt-2 text-xs text-slate-600">
              Approving marks the report approved, completes the booking and notifies the customer. Returning sends it back to
              the inspector for changes.
            </p>
            <div className="mt-4">
              <ActionForm
                action={reviewReportAction}
                submitLabel="Submit review decision"
                pendingLabel="Saving…"
                resetOnSuccess={false}
              >
                <input type="hidden" name="reportId" value={report.id} />
                <SelectField
                  name="decision"
                  label="Decision"
                  required
                  options={[
                    { value: "approve", label: "Approve report" },
                    { value: "reject", label: "Return to inspector" },
                  ]}
                  defaultValue="approve"
                />
                <TextAreaField name="note" label="Review note" rows={3} placeholder="Required when returning the report." />
              </ActionForm>
            </div>
          </section>

          <section className="card p-6">
            <h2 className="text-base font-semibold">Booking context</h2>
            <dl className="mt-3 space-y-3 text-sm">
              <KeyValue label="Reference" value={booking?.reference ?? "—"} />
              <KeyValue label="Inspection date" value={booking ? formatDate(booking.scheduledDate) : "—"} />
              <KeyValue label="Booking status" value={booking?.status.replaceAll("_", " ") ?? "—"} />
              <KeyValue label="Approved" value={report.approvedAt ? formatDateTime(report.approvedAt) : "Not approved"} />
              <KeyValue label="Generated by" value={report.generatedByUserId ? "Inspector" : "—"} />
            </dl>
            {bundle?.photos.length ? (
              <div className="mt-4 grid grid-cols-2 gap-2">
                {bundle.photos.slice(0, 4).map((photo) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={photo.id}
                    src={`/api/files/${photo.id}`}
                    alt={photo.caption ?? "Evidence"}
                    className="h-24 w-full rounded-lg border border-slate-200 object-cover"
                    width={300}
                    height={200}
                  />
                ))}
              </div>
            ) : null}
          </section>

          <Alert tone="info" title="PDF generation">
            The customer PDF is generated on demand from this report data, so it always matches the approved content. It is
            available at <code>/api/reports/{report.id}/pdf</code> after approval.
          </Alert>
        </aside>
      </div>
    </>
  );
}
