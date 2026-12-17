import Link from "next/link";
import type { Metadata } from "next";
import { and, asc, eq } from "drizzle-orm";

import { saveChecklistBatchAction, saveInspectionMetaAction, startInspectionAction, submitInspectionAction, uploadInspectionPhotoAction } from "@/app/inspector/actions";
import { ChecklistForm } from "@/components/inspector/checklist-form";
import { ActionForm, FileField, SelectField, TextAreaField, TextField } from "@/components/forms/action-form";
import {
  Alert,
  Badge,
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
  inspectionAssignments,
  inspectionCategories,
  inspectionItems,
  inspectionResults,
  inspections,
  pricingPackages,
  reports,
  users,
  vehicleDocuments,
  vehicles,
} from "@/db/schema";
import { requireInspector } from "@/lib/auth";
import { INSPECTION_LIMITATIONS } from "@/lib/checklist";
import { formatDate, formatDateTime, km } from "@/lib/format";
import { DOCUMENT_TYPES, REPORT_STATUS_LABELS } from "@/lib/status";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Inspection job",
  description: "Complete the inspection checklist and submit the report.",
};

export default async function InspectorJobPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireInspector("/inspector/jobs");
  const { id } = await params;

  const rows = await db
    .select({ booking: bookings, vehicle: vehicles, pkg: pricingPackages, customerName: users.fullName, customerEmail: users.email })
    .from(bookings)
    .innerJoin(vehicles, eq(vehicles.id, bookings.vehicleId))
    .innerJoin(pricingPackages, eq(pricingPackages.id, bookings.packageId))
    .leftJoin(users, eq(users.id, bookings.userId))
    .where(eq(bookings.id, id))
    .limit(1);
  const row = rows[0];
  if (!row) {
    return (
      <div className="card p-8">
        <h1 className="text-xl font-semibold">Job not found</h1>
        <Link href="/inspector" className="btn-secondary mt-4">Back to my jobs</Link>
      </div>
    );
  }

  const assignmentRows = await db
    .select()
    .from(inspectionAssignments)
    .where(eq(inspectionAssignments.bookingId, id))
    .limit(1);
  const assignment = assignmentRows[0];

  if (!assignment || (assignment.inspectorId !== user.id && user.role !== "admin")) {
    return (
      <div className="card p-8">
        <h1 className="text-xl font-semibold">Not assigned to this job</h1>
        <p className="mt-2 text-sm text-slate-600">
          Inspectors can only access jobs assigned to them. Ask the operations team if you believe this is an error.
        </p>
        <Link href="/inspector" className="btn-secondary mt-4">Back to my jobs</Link>
      </div>
    );
  }

  const [inspectionRows, categoryRows, itemRows, documentRows, photoRows, reportRows, history] = await Promise.all([
    db.select().from(inspections).where(eq(inspections.bookingId, id)).limit(1),
    db.select().from(inspectionCategories).orderBy(asc(inspectionCategories.sortOrder)),
    db.select().from(inspectionItems).where(eq(inspectionItems.isActive, true)).orderBy(asc(inspectionItems.sortOrder)),
    db.select().from(vehicleDocuments).where(eq(vehicleDocuments.bookingId, id)),
    db.select().from(files).where(and(eq(files.bookingId, id), eq(files.kind, "photo"))).orderBy(asc(files.createdAt)),
    db.select().from(reports).where(eq(reports.bookingId, id)).limit(1),
    db
      .select()
      .from(bookingStatusHistory)
      .where(eq(bookingStatusHistory.bookingId, id))
      .orderBy(asc(bookingStatusHistory.createdAt)),
  ]);

  const inspection = inspectionRows[0];
  const report = reportRows[0];

  const resultRows = inspection
    ? await db.select().from(inspectionResults).where(eq(inspectionResults.inspectionId, inspection.id))
    : [];
  const results: Record<string, { status: string; notes: string | null; hasEvidence: boolean }> = {};
  for (const result of resultRows) {
    results[result.itemId] = {
      status: result.status,
      notes: result.notes,
      hasEvidence: Boolean(result.evidenceFileId),
    };
  }

  const checked = resultRows.filter((result) => result.status !== "not_checked").length;
  const attention = resultRows.filter((result) => result.status === "attention").length;
  const fail = resultRows.filter((result) => result.status === "fail").length;
  const { booking, vehicle, pkg } = row;

  return (
    <>
      <PageHeader
        eyebrow={`Job ${booking.reference}`}
        title={`${vehicle.year} ${vehicle.make} ${vehicle.model} ${vehicle.variant ?? ""}`}
        description={`${vehicle.registrationNumber ?? "Registration pending"} · ${km(vehicle.kilometres)} · ${pkg.name} · ${formatDate(booking.scheduledDate)} ${booking.timeSlot}`}
      >
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={booking.status} />
          <Badge tone="blue">{checked}/{itemRows.length} items recorded</Badge>
          <Badge tone="amber">{attention} attention</Badge>
          <Badge tone="rose">{fail} fail</Badge>
          {inspection ? <RiskBadge level={inspection.overallRiskLevel} /> : null}
          <Link href="/inspector" className="btn-secondary btn-sm">All jobs</Link>
        </div>
      </PageHeader>

      <div className="container-page space-y-6 py-8">
        {booking.status === "inspection_scheduled" ? (
          <div className="card border-brand-200 bg-brand-50 p-5">
            <h2 className="text-base font-semibold text-brand-900">Start the inspection</h2>
            <p className="mt-1 text-sm text-brand-900">
              Starting records the timestamp, moves the booking to Inspection in progress and notifies the customer.
            </p>
            <form action={startInspectionAction} className="mt-3">
              <input type="hidden" name="bookingId" value={booking.id} />
              <button type="submit" className="btn-dark btn-sm">Start inspection now</button>
            </form>
          </div>
        ) : null}

        <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
          <div className="space-y-6">
            <section className="card p-6">
              <SectionHeading eyebrow="Job" title="Customer & vehicle" />
              <dl className="mt-4 grid gap-4 sm:grid-cols-2">
                <KeyValue label="Customer" value={row.customerName ?? "Customer"} />
                <KeyValue label="Customer email" value={row.customerEmail ?? "—"} />
                <KeyValue label="Seller" value={`${vehicle.sellerName ?? "—"}${vehicle.sellerPhone ? ` · ${vehicle.sellerPhone}` : ""}`} />
                <KeyValue label="Registration" value={vehicle.registrationNumber ?? "Pending"} />
                <KeyValue label="Fuel / transmission" value={`${vehicle.fuelType ?? "—"} / ${vehicle.transmission ?? "—"}`} />
                <KeyValue label="Colour" value={vehicle.colour ?? "—"} />
                <KeyValue label="Owners (stated)" value={vehicle.ownerCount ?? "—"} />
                <KeyValue label="Odometer (customer)" value={km(vehicle.kilometres)} />
                <KeyValue label="Asking price" value={vehicle.askingPriceInr ? `₹${vehicle.askingPriceInr.toLocaleString("en-IN")}` : "—"} />
                <KeyValue label="Inspection type" value={booking.inspectionType.replaceAll("_", " ")} />
              </dl>
              <p className="mt-4 rounded-lg bg-slate-50 p-3 text-xs leading-relaxed text-slate-600">
                <strong className="text-navy-950">Address:</strong> {booking.addressLine}, {booking.city}, {booking.state}{" "}
                {booking.pincode ?? ""}
              </p>
              {booking.customerNotes ? (
                <p className="mt-2 rounded-lg bg-amber-50 p-3 text-xs leading-relaxed text-amber-900">
                  <strong>Customer focus:</strong> {booking.customerNotes}
                </p>
              ) : null}
            </section>

            <section className="card p-6">
              <SectionHeading eyebrow="Documents" title="Submitted documents" />
              <ul className="mt-4 space-y-2 text-sm">
                {documentRows.length ? (
                  documentRows.map((doc) => (
                    <li key={doc.id} className="rounded-xl border border-slate-200 p-3">
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-medium text-navy-950">
                          {DOCUMENT_TYPES.find((type) => type.value === doc.docType)?.label ?? doc.docType}
                        </span>
                        <Badge tone={doc.status === "verified" ? "green" : "amber"}>{doc.status}</Badge>
                      </div>
                      {doc.fileId ? (
                        <a href={`/api/files/${doc.fileId}`} target="_blank" rel="noreferrer" className="mt-1 inline-block text-xs font-semibold text-brand-600 hover:underline">
                          Open document
                        </a>
                      ) : (
                        <p className="mt-1 text-xs text-slate-500">No file attached — mark Not checked with a note.</p>
                      )}
                      {doc.remarks ? <p className="mt-1 text-xs text-slate-500">{doc.remarks}</p> : null}
                    </li>
                  ))
                ) : (
                  <li className="text-sm text-slate-600">No documents submitted yet.</li>
                )}
              </ul>
            </section>

            <section className="card p-6">
              <SectionHeading eyebrow="Evidence" title="Photo upload" />
              <div className="mt-4">
                <ActionForm action={uploadInspectionPhotoAction} submitLabel="Upload photo" pendingLabel="Uploading…" resetOnSuccess>
                  <input type="hidden" name="bookingId" value={booking.id} />
                  <TextField name="caption" label="Caption" placeholder="Rear left door refinish" />
                  <FileField name="file" label="Photo (JPG, PNG or WEBP, max 6 MB)" accept="image/jpeg,image/png,image/webp" required />
                </ActionForm>
              </div>
              {photoRows.length ? (
                <div className="mt-4 grid grid-cols-2 gap-2">
                  {photoRows.map((photo) => (
                    <figure key={photo.id} className="overflow-hidden rounded-lg border border-slate-200">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={`/api/files/${photo.id}`} alt={photo.label ?? "Evidence"} className="h-24 w-full object-cover" width={300} height={200} />
                      <figcaption className="truncate px-2 py-1 text-[10px] text-slate-500">{photo.label ?? "Photo"}</figcaption>
                    </figure>
                  ))}
                </div>
              ) : null}
            </section>

            <section className="card p-6">
              <SectionHeading eyebrow="Report" title="Submit for review" />
              {report ? (
                <p className="mt-3 text-sm text-slate-600">
                  Report status: <strong>{REPORT_STATUS_LABELS[report.status]}</strong>. Resubmitting creates a new version.
                </p>
              ) : (
                <p className="mt-3 text-sm text-slate-600">
                  Submit once the checklist is complete. Every Attention or Fail item needs a note.
                </p>
              )}
              <div className="mt-4">
                <ActionForm action={submitInspectionAction} submitLabel="Submit report for review" pendingLabel="Submitting…" successMessage="Submitted.">
                  <input type="hidden" name="bookingId" value={booking.id} />
                  <TextAreaField
                    name="summary"
                    label="Inspection summary"
                    rows={4}
                    required
                    defaultValue={inspection?.summary ?? ""}
                    placeholder="Overall condition, key findings and what could not be checked."
                  />
                  <TextAreaField
                    name="buyerGuidance"
                    label="Buyer guidance"
                    rows={3}
                    defaultValue={report?.buyerGuidance ?? ""}
                    placeholder="What should the buyer do next? Be direct and evidence-based."
                  />
                  <div className="grid gap-4 sm:grid-cols-2">
                    <SelectField
                      name="overallRiskLevel"
                      label="Overall risk"
                      required
                      defaultValue={inspection?.overallRiskLevel ?? "unknown"}
                      options={[
                        { value: "low", label: "Low risk" },
                        { value: "medium", label: "Medium risk" },
                        { value: "high", label: "High risk" },
                        { value: "unknown", label: "Not assessed" },
                      ]}
                    />
                    <TextField
                      name="odometerReading"
                      label="Odometer recorded on site (km)"
                      type="number"
                      min={0}
                      defaultValue={inspection?.odometerReading ?? ""}
                      inputMode="numeric"
                    />
                  </div>
                  <TextAreaField
                    name="repairItems"
                    label="Estimated repair items"
                    rows={4}
                    placeholder={"Front tyre pair | attention | 11000 | 16000\nRear left door refinish | attention | 3500 | 6000"}
                    hint="One item per line: description | severity | min ₹ | max ₹. These are estimates, not quotes."
                  />
                  <TextAreaField
                    name="limitations"
                    label="Limitations for this inspection"
                    rows={3}
                    defaultValue={INSPECTION_LIMITATIONS.join(" ")}
                  />
                </ActionForm>
              </div>
            </section>
          </div>

          <div className="space-y-6">
            <section className="card p-6">
              <SectionHeading
                eyebrow="Checklist"
                title="Inspection checklist"
                description="Mark every item you actually looked at. Attention and Fail require a note; photo evidence is expected for visible findings."
              />
              <div className="mt-5">
                <ChecklistForm
                  bookingId={booking.id}
                  categories={categoryRows}
                  items={itemRows}
                  results={results}
                  action={saveChecklistBatchAction}
                />
              </div>
            </section>

            <section className="card p-6">
              <SectionHeading eyebrow="Notes" title="Inspection summary" />
              <div className="mt-4">
                <ActionForm action={saveInspectionMetaAction} submitLabel="Save summary" pendingLabel="Saving…" resetOnSuccess={false}>
                  <input type="hidden" name="bookingId" value={booking.id} />
                  <TextAreaField
                    name="summary"
                    label="Summary"
                    rows={4}
                    required
                    defaultValue={inspection?.summary ?? ""}
                    placeholder="Describe the overall condition and the most important findings."
                  />
                  <div className="grid gap-4 sm:grid-cols-2">
                    <SelectField
                      name="riskLevel"
                      label="Overall risk"
                      defaultValue={inspection?.overallRiskLevel ?? "unknown"}
                      options={[
                        { value: "low", label: "Low risk" },
                        { value: "medium", label: "Medium risk" },
                        { value: "high", label: "High risk" },
                        { value: "unknown", label: "Not assessed" },
                      ]}
                    />
                    <TextField
                      name="odometerReading"
                      label="Odometer (km)"
                      type="number"
                      min={0}
                      defaultValue={inspection?.odometerReading ?? ""}
                      inputMode="numeric"
                    />
                  </div>
                  <TextAreaField
                    name="limitations"
                    label="Limitations"
                    rows={2}
                    defaultValue={inspection?.limitations ?? INSPECTION_LIMITATIONS.join(" ")}
                  />
                </ActionForm>
              </div>
            </section>

            <section className="card p-6">
              <SectionHeading eyebrow="Timeline" title="Booking status history" />
              <ol className="mt-4 space-y-3 border-l border-slate-200 pl-4 text-sm">
                {history.map((entry) => (
                  <li key={entry.id} className="relative">
                    <span className="absolute -left-[21px] top-1.5 h-2 w-2 rounded-full bg-brand-500" />
                    <p className="font-medium text-navy-950">{entry.toStatus.replaceAll("_", " ")}</p>
                    <p className="text-xs text-slate-500">{formatDateTime(entry.createdAt)}</p>
                    {entry.note ? <p className="text-xs text-slate-600">{entry.note}</p> : null}
                  </li>
                ))}
              </ol>
            </section>

            <Alert tone="warning" title="Do not overstate findings">
              Record only what you observed. If something could not be checked, mark it Not Checked and explain why. Never
              present a visual inspection as a mechanical diagnosis.
            </Alert>
          </div>
        </div>
      </div>
    </>
  );
}
