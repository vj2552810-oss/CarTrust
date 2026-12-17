import Link from "next/link";
import type { Metadata } from "next";
import { and, count, desc, eq } from "drizzle-orm";

import { CancelBookingForm, HistoryConsentForm } from "@/components/customer/booking-actions";
import { UploadForm } from "@/components/customer/booking-form";
import {
  Alert,
  Badge,
  DemoBanner,
  InspectionStatusBadge,
  KeyValue,
  PageHeader,
  RiskBadge,
  SectionHeading,
  StatusBadge,
} from "@/components/ui";
import { db } from "@/db";
import {
  bookingStatusHistory,
  bookings,
  files,
  inspections,
  inspectionAssignments,
  inspectionResults,
  maintenanceEstimates,
  payments,
  priceEstimates,
  pricingPackages,
  reports,
  supportTickets,
  users,
  vehicleDocuments,
  vehicleHistoryRequests,
  vehicles,
} from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { evaluateMaintenance, evaluatePrice } from "@/lib/estimate";
import { formatDate, formatDateTime, formatInr, km } from "@/lib/format";
import { BOOKING_STATUS_DESCRIPTIONS, DOCUMENT_STATUS_LABELS, DOCUMENT_TYPES, REPORT_STATUS_LABELS } from "@/lib/status";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Booking details",
  description: "Inspection booking status, documents, estimates and report.",
};

export default async function BookingDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ created?: string }>;
}) {
  const user = await requireUser("/dashboard/bookings");
  const { id } = await params;
  const query = await searchParams;

  const rows = await db
    .select({ booking: bookings, vehicle: vehicles, pkg: pricingPackages })
    .from(bookings)
    .innerJoin(vehicles, eq(vehicles.id, bookings.vehicleId))
    .innerJoin(pricingPackages, eq(pricingPackages.id, bookings.packageId))
    .where(eq(bookings.id, id))
    .limit(1);
  const row = rows[0];
  if (!row || (row.booking.userId !== user.id && user.role !== "admin")) {
    return (
      <div className="card p-8">
        <h1 className="text-xl font-semibold">Booking not found</h1>
        <p className="mt-2 text-sm text-slate-600">
          This booking does not exist, or it belongs to another customer. If you need help, contact support.
        </p>
        <Link href="/dashboard/bookings" className="btn-secondary mt-4">Back to bookings</Link>
      </div>
    );
  }

  const { booking, vehicle, pkg } = row;

  const [inspectionRows, history, assignmentRows, documentRows, photoRows] = await Promise.all([
    db.select().from(inspections).where(eq(inspections.bookingId, booking.id)).limit(1),
    db
      .select({ entry: bookingStatusHistory, actor: users.fullName })
      .from(bookingStatusHistory)
      .leftJoin(users, eq(users.id, bookingStatusHistory.changedByUserId))
      .where(eq(bookingStatusHistory.bookingId, booking.id))
      .orderBy(desc(bookingStatusHistory.createdAt)),
    db
      .select({ assignment: inspectionAssignments, inspectorName: users.fullName, inspectorEmail: users.email })
      .from(inspectionAssignments)
      .leftJoin(users, eq(users.id, inspectionAssignments.inspectorId))
      .where(eq(inspectionAssignments.bookingId, booking.id))
      .limit(1),
    db.select().from(vehicleDocuments).where(eq(vehicleDocuments.bookingId, booking.id)).orderBy(desc(vehicleDocuments.createdAt)),
    db
      .select()
      .from(files)
      .where(and(eq(files.bookingId, booking.id), eq(files.kind, "photo")))
      .orderBy(desc(files.createdAt)),
  ]);

  const [resultCounts, reportRows, historyRows, priceRows, maintenanceRows, paymentRows, ticketRows] = await Promise.all([
    inspectionRows[0]
      ? db
          .select({ status: inspectionResults.status, total: count() })
          .from(inspectionResults)
          .where(eq(inspectionResults.inspectionId, inspectionRows[0].id))
          .groupBy(inspectionResults.status)
      : Promise.resolve([] as { status: string; total: number }[]),
    db.select().from(reports).where(eq(reports.bookingId, booking.id)).orderBy(desc(reports.createdAt)).limit(1),
    db.select().from(vehicleHistoryRequests).where(eq(vehicleHistoryRequests.bookingId, booking.id)).limit(1),
    db.select().from(priceEstimates).where(eq(priceEstimates.bookingId, booking.id)).orderBy(desc(priceEstimates.createdAt)).limit(1),
    db
      .select()
      .from(maintenanceEstimates)
      .where(eq(maintenanceEstimates.bookingId, booking.id))
      .orderBy(desc(maintenanceEstimates.createdAt))
      .limit(1),
    db.select().from(payments).where(eq(payments.bookingId, booking.id)).orderBy(desc(payments.createdAt)).limit(1),
    db.select().from(supportTickets).where(eq(supportTickets.bookingId, booking.id)).orderBy(desc(supportTickets.createdAt)).limit(3),
  ]);

  const assignment = assignmentRows[0];
  const inspection = inspectionRows[0];
  const report = reportRows[0];
  const historyRequest = historyRows[0];
  const savedPrice = priceRows[0];
  const savedMaintenance = maintenanceRows[0];
  const payment = paymentRows[0];

  const findings = [
    { status: "attention", count: Number(resultCounts.find((row) => row.status === "attention")?.total ?? 0) },
    { status: "fail", count: Number(resultCounts.find((row) => row.status === "fail")?.total ?? 0) },
  ];

  const priceEvaluation = evaluatePrice({
    make: vehicle.make,
    model: vehicle.model,
    variant: vehicle.variant,
    year: vehicle.year,
    kilometres: vehicle.kilometres,
    city: booking.city,
    condition: findings[1].count > 0 ? "Below average" : findings[0].count > 0 ? "Average" : "Good",
    askingPriceInr: vehicle.askingPriceInr,
  });

  const maintenanceEvaluation = evaluateMaintenance({
    year: vehicle.year,
    kilometres: vehicle.kilometres ?? 60000,
    serviceHistory: "unknown",
    findings,
    make: vehicle.make,
  });

  const canCancel = !["completed", "cancelled", "inspection_in_progress"].includes(booking.status);

  return (
    <>
      <PageHeader
        eyebrow={`Booking ${booking.reference}`}
        title={`${vehicle.year} ${vehicle.make} ${vehicle.model} ${vehicle.variant ?? ""}`}
        description={`${vehicle.registrationNumber ?? "Registration pending"} · ${km(vehicle.kilometres)} · ${pkg.name}`}
      >
        <div className="flex flex-wrap items-center gap-3">
          <StatusBadge status={booking.status} />
          <Badge tone="slate">{formatDate(booking.scheduledDate)} · {booking.timeSlot}</Badge>
          <Link href="/dashboard/bookings" className="btn-secondary btn-sm">All bookings</Link>
          {report && report.status === "approved" ? (
            <>
              <Link href={`/dashboard/bookings/${booking.id}/report`} className="btn-primary btn-sm">View report</Link>
              <a href={`/api/reports/${report.id}/pdf`} className="btn-secondary btn-sm">Download PDF</a>
            </>
          ) : null}
        </div>
      </PageHeader>

      <div className="container-page space-y-6 py-8">
        {query.created ? (
          <Alert tone="success" title="Booking created">
            Your booking reference is <strong>{booking.reference}</strong>. Our Belagavi team will confirm the slot and assign an
            inspector. Upload any documents you already have below — it speeds up the review.
          </Alert>
        ) : null}

        <DemoBanner />

        <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
          <div className="space-y-6">
            <section className="card p-6">
              <SectionHeading eyebrow="Status" title="Inspection workflow" />
              <p className="mt-2 text-sm text-slate-600">{BOOKING_STATUS_DESCRIPTIONS[booking.status]}</p>
              <ol className="mt-5 space-y-4 border-l border-slate-200 pl-5">
                {history.map(({ entry, actor }) => (
                  <li key={entry.id} className="relative">
                    <span className="absolute -left-[27px] top-1.5 h-2.5 w-2.5 rounded-full bg-brand-500 ring-4 ring-white" />
                    <p className="text-sm font-semibold text-navy-950">{entry.toStatus.replaceAll("_", " ")}</p>
                    <p className="text-xs text-slate-500">
                      {formatDateTime(entry.createdAt)}
                      {actor ? ` · ${actor}` : ""}
                    </p>
                    {entry.note ? <p className="mt-1 text-xs leading-relaxed text-slate-600">{entry.note}</p> : null}
                  </li>
                ))}
              </ol>
            </section>

            <section className="card p-6">
              <SectionHeading eyebrow="Vehicle" title="Vehicle & seller details" />
              <dl className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                <KeyValue label="Make / model" value={`${vehicle.make} ${vehicle.model}`} />
                <KeyValue label="Variant" value={vehicle.variant ?? "—"} />
                <KeyValue label="Year" value={vehicle.year} />
                <KeyValue label="Registration" value={vehicle.registrationNumber ?? "Pending"} />
                <KeyValue label="Fuel / transmission" value={`${vehicle.fuelType ?? "—"} / ${vehicle.transmission ?? "—"}`} />
                <KeyValue label="Odometer (displayed)" value={km(vehicle.kilometres)} />
                <KeyValue label="Colour" value={vehicle.colour ?? "—"} />
                <KeyValue label="Owners (stated)" value={vehicle.ownerCount ?? "—"} />
                <KeyValue label="Seller" value={`${vehicle.sellerName ?? "—"}${vehicle.sellerPhone ? ` · ${vehicle.sellerPhone}` : ""}`} />
                <KeyValue label="Asking price" value={formatInr(vehicle.askingPriceInr)} />
                <KeyValue label="Inspection address" value={`${booking.addressLine}, ${booking.city}, ${booking.state} ${booking.pincode ?? ""}`} />
                <KeyValue label="Inspection type" value={booking.inspectionType.replaceAll("_", " ")} />
              </dl>
            </section>

            <section className="card p-6">
              <SectionHeading eyebrow="Evidence" title="Photos" description="Photos uploaded by you. Inspector evidence photos are attached to the report." />
              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {photoRows.map((photo) => (
                  <figure key={photo.id} className="overflow-hidden rounded-xl border border-slate-200">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/api/files/${photo.id}`} alt={photo.label ?? "Vehicle photo"} className="h-32 w-full object-cover" width={400} height={300} />
                    <figcaption className="truncate px-2 py-1.5 text-[11px] text-slate-500">{photo.fileName}</figcaption>
                  </figure>
                ))}
                {photoRows.length === 0 ? (
                  <p className="col-span-full text-sm text-slate-600">No photos uploaded yet.</p>
                ) : null}
              </div>
              <div className="mt-5 border-t border-slate-200 pt-5">
                <UploadForm bookingId={booking.id} kind="photo" />
              </div>
            </section>

            <section className="card p-6">
              <SectionHeading eyebrow="Documents" title="Document status" description="We review documents for visible consistency only. We do not access restricted government systems." />
              <div className="mt-5 space-y-3">
                {documentRows.map((doc) => (
                  <div key={doc.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4">
                    <div>
                      <p className="text-sm font-semibold text-navy-950">
                        {DOCUMENT_TYPES.find((type) => type.value === doc.docType)?.label ?? doc.docType}
                      </p>
                      <p className="text-xs text-slate-500">
                        {DOCUMENT_STATUS_LABELS[doc.status]}
                        {doc.remarks ? ` · ${doc.remarks}` : ""}
                      </p>
                    </div>
                    {doc.fileId ? (
                      <a href={`/api/files/${doc.fileId}`} className="btn-ghost btn-sm" target="_blank" rel="noreferrer">
                        View file
                      </a>
                    ) : (
                      <Badge tone="slate">No file</Badge>
                    )}
                  </div>
                ))}
                {documentRows.length === 0 ? <p className="text-sm text-slate-600">No documents submitted yet.</p> : null}
              </div>
              <div className="mt-5 border-t border-slate-200 pt-5">
                <UploadForm bookingId={booking.id} kind="document" />
              </div>
            </section>

            <section className="card p-6">
              <SectionHeading
                eyebrow="Estimates"
                title="Price & maintenance (indicative)"
                description="Generated from the vehicle details, your city and the inspection findings available so far. Always labelled as estimates."
              />
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 p-4">
                  <p className="text-xs tracking-wide text-slate-500 uppercase">Indicative price range</p>
                  <p className="mt-2 text-xl font-semibold text-navy-950">
                    {formatInr(priceEvaluation.estimatedMinInr)} – {formatInr(priceEvaluation.estimatedMaxInr)}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Confidence {priceEvaluation.confidence} · seller asking {formatInr(vehicle.askingPriceInr)}
                  </p>
                  <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
                    Not an appraisal. Based on age, kilometres, condition and Belagavi location factor.
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 p-4">
                  <p className="text-xs tracking-wide text-slate-500 uppercase">Maintenance estimate</p>
                  <p className="mt-2 text-xl font-semibold text-navy-950">
                    {formatInr(maintenanceEvaluation.yearOneMinInr)} – {formatInr(maintenanceEvaluation.yearOneMaxInr)}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Next 12 months · 36 months {formatInr(maintenanceEvaluation.threeYearMinInr)} –{" "}
                    {formatInr(maintenanceEvaluation.threeYearMaxInr)}
                  </p>
                  <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
                    Planning estimate only. Excludes accident repair, insurance and fuel.
                  </p>
                </div>
              </div>
              <details className="mt-4 rounded-xl border border-slate-200 p-4">
                <summary className="cursor-pointer text-sm font-semibold text-navy-950">Assumptions & sources</summary>
                <ul className="mt-3 space-y-1.5 text-xs leading-relaxed text-slate-600">
                  {[...priceEvaluation.assumptions, ...maintenanceEvaluation.assumptions].map((assumption) => (
                    <li key={assumption}>• {assumption}</li>
                  ))}
                </ul>
                <p className="mt-3 text-xs font-semibold text-slate-500 uppercase">Sources</p>
                <ul className="mt-1 space-y-1 text-xs text-slate-600">
                  {priceEvaluation.sources.map((source) => (
                    <li key={source.label}>
                      <strong className="text-navy-950">{source.label}:</strong> {source.detail}
                    </li>
                  ))}
                </ul>
              </details>
            </section>

            <section className="card p-6">
              <SectionHeading eyebrow="Report" title="Inspection report" />
              {report ? (
                <div className="mt-4 space-y-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <Badge tone={report.status === "approved" ? "green" : report.status === "rejected" ? "rose" : "amber"}>
                      {REPORT_STATUS_LABELS[report.status]}
                    </Badge>
                    <RiskBadge level={report.riskLevel} />
                    <span className="text-xs text-slate-500">Version {report.version}</span>
                  </div>
                  {report.status === "approved" ? (
                    <div className="flex flex-wrap gap-3">
                      <Link href={`/dashboard/bookings/${booking.id}/report`} className="btn-primary btn-sm">Open full report</Link>
                      <a href={`/api/reports/${report.id}/pdf`} className="btn-secondary btn-sm">Download PDF</a>
                    </div>
                  ) : (
                    <p className="text-sm leading-relaxed text-slate-600">
                      The report becomes available after quality review and approval. Status: {REPORT_STATUS_LABELS[report.status]}.
                    </p>
                  )}
                </div>
              ) : (
                <p className="mt-3 text-sm leading-relaxed text-slate-600">
                  The report is generated after the inspection is completed. Current booking status:{" "}
                  {booking.status.replaceAll("_", " ")}.
                </p>
              )}
            </section>
          </div>

          <aside className="space-y-5">
            <section className="card p-5">
              <h2 className="text-base font-semibold">Inspector</h2>
              {assignment ? (
                <div className="mt-3 space-y-1 text-sm text-slate-600">
                  <p className="font-medium text-navy-950">{assignment.inspectorName}</p>
                  <p className="text-xs">{assignment.inspectorEmail}</p>
                  <p className="text-xs">Scheduled: {assignment.assignment.scheduledAt ? formatDateTime(assignment.assignment.scheduledAt) : "—"}</p>
                  <p className="text-xs capitalize">Assignment status: {assignment.assignment.status}</p>
                  {assignment.assignment.notes ? <p className="text-xs text-slate-500">{assignment.assignment.notes}</p> : null}
                </div>
              ) : (
                <p className="mt-2 text-sm text-slate-600">An inspector will be assigned after your slot is confirmed.</p>
              )}
            </section>

            <section className="card p-5">
              <h2 className="text-base font-semibold">Payment</h2>
              <div className="mt-3 space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Amount</span>
                  <span className="font-semibold text-navy-950">{formatInr(booking.totalInr)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Status</span>
                  <Badge tone={booking.paymentStatus === "paid" ? "green" : "amber"}>
                    {booking.paymentStatus.replaceAll("_", " ")}
                  </Badge>
                </div>
                {payment?.receiptNumber ? (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">Receipt</span>
                    <span className="font-mono text-xs text-navy-950">{payment.receiptNumber}</span>
                  </div>
                ) : null}
                <p className="text-[11px] leading-relaxed text-slate-500">
                  Online payment is not configured in this environment. No card details are collected. Our team records payment
                  (cash or UPI) at the inspection.
                </p>
              </div>
            </section>

            <section className="card p-5">
              <h2 className="text-base font-semibold">Vehicle history</h2>
              <div className="mt-3 space-y-2 text-sm text-slate-600">
                <div className="flex items-center justify-between">
                  <span>Status</span>
                  <Badge tone={historyRequest?.consentGivenAt ? "blue" : "slate"}>
                    {historyRequest?.status === "not_configured" ? "Not available" : "Consent required"}
                  </Badge>
                </div>
                <p className="text-xs leading-relaxed">
                  {historyRequest?.limitations ??
                    "No history request recorded yet. History data is only requested with your explicit consent through authorised providers."}
                </p>
                <p className="text-xs text-slate-500">
                  Consent: {historyRequest?.consentGivenAt ? formatDateTime(historyRequest.consentGivenAt) : "not given"}
                </p>
              </div>
              <div className="mt-4 border-t border-slate-200 pt-4">
                <HistoryConsentForm bookingId={booking.id} consented={Boolean(historyRequest?.consentGivenAt)} />
              </div>
            </section>

            {inspection ? (
              <section className="card p-5">
                <h2 className="text-base font-semibold">Inspection progress</h2>
                <div className="mt-3 space-y-2 text-sm text-slate-600">
                  <p className="flex items-center justify-between">
                    <span>Status</span>
                    <Badge tone="blue">{inspection.status.replaceAll("_", " ")}</Badge>
                  </p>
                  <p>Odometer recorded: {inspection.odometerReading ? km(inspection.odometerReading) : "—"}</p>
                  <p className="flex items-center gap-2">
                    <span>Risk</span> <RiskBadge level={inspection.overallRiskLevel} />
                  </p>
                  {resultCounts.length ? (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {resultCounts.map((result) => (
                        <InspectionStatusBadge key={result.status} status={result.status} />
                      ))}
                    </div>
                  ) : null}
                </div>
              </section>
            ) : null}

            <section className="card p-5">
              <h2 className="text-base font-semibold">Support</h2>
              <p className="mt-2 text-sm text-slate-600">
                Questions about this booking, a document or a report? Raise a ticket and our team will reply.
              </p>
              <Link href={`/dashboard/support?booking=${booking.id}`} className="btn-secondary btn-sm mt-3 w-full">
                Contact support
              </Link>
              {ticketRows.length ? (
                <ul className="mt-3 space-y-1 text-xs text-slate-500">
                  {ticketRows.map((ticket) => (
                    <li key={ticket.id}>
                      {ticket.reference} · {ticket.status}
                    </li>
                  ))}
                </ul>
              ) : null}
            </section>

            {canCancel ? (
              <section className="card border-rose-200 p-5">
                <h2 className="text-base font-semibold text-rose-800">Cancel this booking</h2>
                <p className="mt-1 text-xs text-slate-600">
                  Cancelling records a reason and releases the slot. Support is notified.
                </p>
                <div className="mt-3">
                  <CancelBookingForm bookingId={booking.id} />
                </div>
              </section>
            ) : null}
          </aside>
        </div>
      </div>
    </>
  );
}
