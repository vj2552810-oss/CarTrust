import Link from "next/link";
import type { Metadata } from "next";
import { desc, eq } from "drizzle-orm";

import { Alert, Badge, InspectionStatusBadge, KeyValue, PageHeader, RiskBadge, SectionHeading } from "@/components/ui";
import { db } from "@/db";
import { bookings, reports } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { formatDate, formatDateTime, formatInr, km } from "@/lib/format";
import { loadReportBundle } from "@/lib/report";
import { INSPECTION_LIMITATIONS } from "@/lib/checklist";
import { REPORT_STATUS_LABELS } from "@/lib/status";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Inspection report",
  description: "Full CarTrust vehicle condition report with checklist results, risk flags, estimates and limitations.",
};

export default async function ReportPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser("/dashboard/bookings");
  const { id } = await params;

  const bookingRows = await db.select().from(bookings).where(eq(bookings.id, id)).limit(1);
  const booking = bookingRows[0];
  if (!booking || (booking.userId !== user.id && user.role !== "admin")) {
    return (
      <div className="card p-8">
        <h1 className="text-xl font-semibold">Booking not found</h1>
        <Link href="/dashboard/bookings" className="btn-secondary mt-4">Back to bookings</Link>
      </div>
    );
  }

  const reportRows = await db.select().from(reports).where(eq(reports.bookingId, id)).orderBy(desc(reports.createdAt)).limit(1);
  const report = reportRows[0];
  if (!report) {
    return (
      <div className="card p-8">
        <h1 className="text-xl font-semibold">Report not available yet</h1>
        <p className="mt-2 text-sm text-slate-600">
          The report is created after the inspection is completed and reviewed. Current booking status:{" "}
          {booking.status.replaceAll("_", " ")}.
        </p>
        <Link href={`/dashboard/bookings/${id}`} className="btn-secondary mt-4">Back to booking</Link>
      </div>
    );
  }

  const bundle = await loadReportBundle(report.id);
  if (!bundle) {
    return (
      <div className="card p-8">
        <h1 className="text-xl font-semibold">Report data unavailable</h1>
        <p className="mt-2 text-sm text-slate-600">We could not load the report content. Please contact support.</p>
      </div>
    );
  }

  const counts = ["pass", "attention", "fail", "not_checked"].map((status) => ({
    status,
    count: bundle.checklist.filter((row) => row.status === status).length,
  }));

  const isApproved = report.status === "approved";

  return (
    <>
      <PageHeader
        eyebrow={`Report ${bundle.booking.reference}`}
        title={`${bundle.vehicle.year} ${bundle.vehicle.make} ${bundle.vehicle.model}`}
        description={`${bundle.vehicle.registrationNumber ?? "Registration pending"} · ${km(bundle.vehicle.kilometres)} · ${bundle.package.name}`}
      >
        <div className="flex flex-wrap items-center gap-3">
          <Badge tone={isApproved ? "green" : "amber"}>{REPORT_STATUS_LABELS[report.status]}</Badge>
          <RiskBadge level={bundle.report.riskLevel} />
          {isApproved ? (
            <a href={`/api/reports/${report.id}/pdf`} className="btn-primary btn-sm">Download PDF</a>
          ) : (
            <span className="text-xs text-slate-500">PDF available after approval</span>
          )}
          <Link href={`/dashboard/bookings/${id}`} className="btn-secondary btn-sm">Back to booking</Link>
        </div>
      </PageHeader>

      <div className="container-page space-y-6 py-8">
        {!isApproved ? (
          <Alert tone="warning" title="Draft report">
            This report has not been approved by the quality team yet. Content may change, and the PDF is not available until
            approval.
          </Alert>
        ) : null}

        <Alert tone="info" title="How to read this report">
          <strong>Verified observations</strong> are what the inspector saw and recorded. <strong>Estimates</strong> (price, repair
          and maintenance ranges) are modelled figures with assumptions stated. <strong>Unknowns</strong> — including vehicle
          history data — are listed explicitly and are never invented.
        </Alert>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {counts.map((item) => (
            <div key={item.status} className="card p-5">
              <p className="text-xs tracking-wide text-slate-500 uppercase">{item.status.replace("_", " ")}</p>
              <p className="mt-2 text-2xl font-semibold text-navy-950">{item.count}</p>
            </div>
          ))}
        </div>

        <section className="card p-6">
          <SectionHeading eyebrow="Summary" title="Inspector summary" />
          <p className="mt-3 text-sm leading-relaxed text-slate-700">{bundle.report.summary ?? "No summary recorded."}</p>
          <dl className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <KeyValue label="Inspection date" value={formatDate(bundle.booking.scheduledDate)} />
            <KeyValue label="Inspector" value={bundle.inspector?.name ?? "Field inspector"} />
            <KeyValue label="Odometer recorded" value={bundle.inspection?.odometerReading ? km(bundle.inspection.odometerReading) : "—"} />
            <KeyValue label="Approved" value={bundle.report.approvedAt ? formatDateTime(bundle.report.approvedAt) : "Pending"} />
          </dl>
        </section>

        <section className="card p-6">
          <SectionHeading eyebrow="Checklist" title="Item-by-item results" description="Every item is recorded as Pass, Attention, Fail or Not Checked. Items with photo evidence are marked." />
          <div className="mt-5 overflow-x-auto">
            <table className="table-base min-w-[760px]">
              <thead>
                <tr>
                  <th scope="col">Code</th>
                  <th scope="col">Item</th>
                  <th scope="col">Result</th>
                  <th scope="col">Observation</th>
                </tr>
              </thead>
              <tbody>
                {bundle.checklist.map((row) => (
                  <tr key={`${row.code}-${row.label}`}>
                    <td className="font-mono text-xs text-slate-500">{row.code}</td>
                    <td className="font-medium text-navy-950">{row.label}</td>
                    <td><InspectionStatusBadge status={row.status} /></td>
                    <td className="text-slate-600">
                      {row.notes ?? "No note recorded."}
                      {row.hasEvidence ? <span className="ml-1 text-xs text-brand-600">(evidence attached)</span> : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <div className="grid gap-6 lg:grid-cols-2">
          <section className="card p-6">
            <SectionHeading eyebrow="Documents" title="Document status" />
            <div className="mt-4 space-y-3">
              {bundle.documents.length ? (
                bundle.documents.map((doc) => (
                  <div key={doc.docType} className="rounded-xl border border-slate-200 p-4">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-sm font-semibold capitalize text-navy-950">{doc.docType.replaceAll("_", " ")}</p>
                      <Badge tone={doc.status === "verified" ? "green" : doc.status === "attention" ? "amber" : "slate"}>
                        {doc.status}
                      </Badge>
                    </div>
                    {doc.remarks ? <p className="mt-1 text-xs text-slate-600">{doc.remarks}</p> : null}
                  </div>
                ))
              ) : (
                <p className="text-sm text-slate-600">No documents were recorded for this inspection.</p>
              )}
            </div>
          </section>

          <section className="card p-6">
            <SectionHeading eyebrow="Estimates" title="Repair, price & maintenance" />
            <div className="mt-4 space-y-4">
              {bundle.report.repairItems.length ? (
                <div>
                  <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">Estimated repair items</p>
                  <ul className="mt-2 space-y-2 text-sm">
                    {bundle.report.repairItems.map((item) => (
                      <li key={item.label} className="flex items-start justify-between gap-3">
                        <span className="text-slate-700">{item.label}</span>
                        <span className="shrink-0 font-medium text-navy-950">
                          {formatInr(item.estimatedMinInr)} – {formatInr(item.estimatedMaxInr)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              <div className="rounded-xl border border-slate-200 p-4">
                <p className="text-xs tracking-wide text-slate-500 uppercase">Indicative price range</p>
                <p className="mt-1 text-lg font-semibold text-navy-950">
                  {formatInr(bundle.report.priceMinInr ?? bundle.priceEstimate?.min)} –{" "}
                  {formatInr(bundle.report.priceMaxInr ?? bundle.priceEstimate?.max)}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Confidence {bundle.report.priceConfidence ?? bundle.priceEstimate?.confidence ?? "Low"} · not an appraisal
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 p-4">
                <p className="text-xs tracking-wide text-slate-500 uppercase">Maintenance estimate</p>
                <p className="mt-1 text-lg font-semibold text-navy-950">
                  {formatInr(bundle.report.maintenanceYearOneMinInr)} – {formatInr(bundle.report.maintenanceYearOneMaxInr)}
                </p>
                <p className="mt-1 text-xs text-slate-500">Next 12 months · planning estimate, not a quote</p>
              </div>
            </div>
          </section>
        </div>

        {bundle.photos.length ? (
          <section className="card p-6">
            <SectionHeading eyebrow="Evidence" title="Photographic evidence" />
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {bundle.photos.map((photo) => (
                <figure key={photo.id} className="overflow-hidden rounded-xl border border-slate-200">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/api/files/${photo.id}`} alt={photo.caption ?? "Inspection evidence"} className="h-40 w-full object-cover" width={400} height={300} />
                  <figcaption className="px-2 py-1.5 text-[11px] text-slate-500">{photo.caption ?? "Inspection photo"}</figcaption>
                </figure>
              ))}
            </div>
          </section>
        ) : null}

        <section className="card border-emerald-200 bg-emerald-50 p-6">
          <h2 className="text-lg font-semibold text-emerald-900">Buyer guidance</h2>
          <p className="mt-2 text-sm leading-relaxed text-emerald-900">
            {bundle.report.buyerGuidance ?? "No buyer guidance recorded."}
          </p>
        </section>

        <section className="card border-amber-200 bg-amber-50 p-6">
          <h2 className="text-lg font-semibold text-amber-900">Limitations & data availability</h2>
          <ul className="mt-3 space-y-2 text-xs leading-relaxed text-amber-900">
            {INSPECTION_LIMITATIONS.map((limitation) => (
              <li key={limitation}>• {limitation}</li>
            ))}
          </ul>
          <p className="mt-3 text-xs font-semibold text-amber-900">
            Vehicle history: no authorised provider is connected in this environment, so ownership, accident, loan and
            insurance-claim data is unavailable and has not been estimated or invented.
          </p>
        </section>
      </div>
    </>
  );
}
