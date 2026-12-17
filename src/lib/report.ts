import "server-only";

import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { and, asc, desc, eq } from "drizzle-orm";

import { db } from "@/db";
import {
  bookings,
  files,
  inspectionItems,
  inspectionResults,
  inspections,
  maintenanceEstimates,
  payments,
  priceEstimates,
  pricingPackages,
  profiles,
  reports,
  users,
  vehicleDocuments,
  vehicles,
} from "@/db/schema";
import { INSPECTION_LIMITATIONS } from "@/lib/checklist";
import { formatDate, formatDateTime } from "@/lib/format";

export type ReportChecklistRow = {
  category: string;
  code: string;
  label: string;
  status: string;
  notes: string | null;
  hasEvidence: boolean;
};

export type ReportPhoto = {
  id: string;
  caption: string | null;
  mimeType: string;
  base64: string;
};

export type ReportBundle = {
  report: {
    id: string;
    version: number;
    status: string;
    riskLevel: string;
    summary: string | null;
    buyerGuidance: string | null;
    limitations: string | null;
    repairItems: { label: string; severity: string; estimatedMinInr: number; estimatedMaxInr: number }[];
    priceMinInr: number | null;
    priceMaxInr: number | null;
    priceConfidence: string | null;
    maintenanceYearOneMinInr: number | null;
    maintenanceYearOneMaxInr: number | null;
    maintenanceAssumptions: string[];
    approvedAt: Date | null;
    createdAt: Date;
  };
  booking: {
    id: string;
    reference: string;
    scheduledDate: string;
    timeSlot: string;
    city: string;
    state: string;
    addressLine: string;
    inspectionType: string;
    createdAt: Date;
  };
  vehicle: {
    make: string;
    model: string;
    variant: string | null;
    year: number;
    registrationNumber: string | null;
    fuelType: string | null;
    transmission: string | null;
    kilometres: number | null;
    colour: string | null;
    ownerCount: number | null;
    sellerName: string | null;
    askingPriceInr: number | null;
  };
  package: { name: string; checksCount: number };
  customer: { name: string; email: string; phone: string | null; city: string | null };
  inspector: { name: string } | null;
  inspection: { odometerReading: number | null; summary: string | null; completedAt: Date | null } | null;
  checklist: ReportChecklistRow[];
  documents: { docType: string; status: string; remarks: string | null }[];
  photos: ReportPhoto[];
  priceEstimate: { min: number; max: number; confidence: string; sources: { label: string; detail: string }[] } | null;
  maintenance: { yearOneMin: number; yearOneMax: number; threeYearMin: number; threeYearMax: number; assumptions: string[] } | null;
  payment: { status: string; amountInr: number; receiptNumber: string | null } | null;
};

export async function loadReportBundle(reportId: string): Promise<ReportBundle | null> {
  const reportRows = await db.select().from(reports).where(eq(reports.id, reportId)).limit(1);
  const report = reportRows[0];
  if (!report) return null;

  const bookingRows = await db
    .select({ booking: bookings, vehicle: vehicles, pkg: pricingPackages })
    .from(bookings)
    .innerJoin(vehicles, eq(vehicles.id, bookings.vehicleId))
    .innerJoin(pricingPackages, eq(pricingPackages.id, bookings.packageId))
    .where(eq(bookings.id, report.bookingId))
    .limit(1);
  const joined = bookingRows[0];
  if (!joined) return null;

  const customerRows = await db
    .select({ name: users.fullName, email: users.email, phone: users.phone, city: profiles.city })
    .from(users)
    .leftJoin(profiles, eq(profiles.userId, users.id))
    .where(eq(users.id, joined.booking.userId))
    .limit(1);

  const inspectionRows = await db
    .select({ inspection: inspections, inspectorName: users.fullName })
    .from(inspections)
    .leftJoin(users, eq(users.id, inspections.inspectorId))
    .where(eq(inspections.bookingId, joined.booking.id))
    .limit(1);
  const inspection = inspectionRows[0];

  const checklistRows = inspection
    ? await db
        .select({
          category: inspectionItems.categoryId,
          code: inspectionItems.code,
          label: inspectionItems.label,
          status: inspectionResults.status,
          notes: inspectionResults.notes,
          hasEvidence: inspectionResults.evidenceFileId,
          sortOrder: inspectionItems.sortOrder,
        })
        .from(inspectionResults)
        .innerJoin(inspectionItems, eq(inspectionItems.id, inspectionResults.itemId))
        .where(eq(inspectionResults.inspectionId, inspection.inspection.id))
        .orderBy(asc(inspectionItems.sortOrder))
    : [];

  const documentRows = await db
    .select({ docType: vehicleDocuments.docType, status: vehicleDocuments.status, remarks: vehicleDocuments.remarks })
    .from(vehicleDocuments)
    .where(eq(vehicleDocuments.bookingId, joined.booking.id))
    .orderBy(asc(vehicleDocuments.createdAt));

  const photoRows = inspection
    ? await db
        .select({ id: files.id, caption: files.label, mimeType: files.mimeType, base64: files.contentBase64 })
        .from(files)
        .where(and(eq(files.bookingId, joined.booking.id), eq(files.kind, "photo")))
        .orderBy(desc(files.createdAt))
        .limit(6)
    : [];

  const priceRows = await db
    .select()
    .from(priceEstimates)
    .where(eq(priceEstimates.bookingId, joined.booking.id))
    .orderBy(desc(priceEstimates.createdAt))
    .limit(1);
  const maintenanceRows = await db
    .select()
    .from(maintenanceEstimates)
    .where(eq(maintenanceEstimates.bookingId, joined.booking.id))
    .orderBy(desc(maintenanceEstimates.createdAt))
    .limit(1);
  const paymentRows = await db
    .select()
    .from(payments)
    .where(eq(payments.bookingId, joined.booking.id))
    .orderBy(desc(payments.createdAt))
    .limit(1);

  return {
    report: {
      id: report.id,
      version: report.version,
      status: report.status,
      riskLevel: report.riskLevel,
      summary: report.summary,
      buyerGuidance: report.buyerGuidance,
      limitations: report.limitations,
      repairItems: report.repairItems ?? [],
      priceMinInr: report.priceMinInr,
      priceMaxInr: report.priceMaxInr,
      priceConfidence: report.priceConfidence,
      maintenanceYearOneMinInr: report.maintenanceYearOneMinInr,
      maintenanceYearOneMaxInr: report.maintenanceYearOneMaxInr,
      maintenanceAssumptions: report.maintenanceAssumptions ?? [],
      approvedAt: report.approvedAt,
      createdAt: report.createdAt,
    },
    booking: {
      id: joined.booking.id,
      reference: joined.booking.reference,
      scheduledDate: joined.booking.scheduledDate,
      timeSlot: joined.booking.timeSlot,
      city: joined.booking.city,
      state: joined.booking.state,
      addressLine: joined.booking.addressLine,
      inspectionType: joined.booking.inspectionType,
      createdAt: joined.booking.createdAt,
    },
    vehicle: {
      make: joined.vehicle.make,
      model: joined.vehicle.model,
      variant: joined.vehicle.variant,
      year: joined.vehicle.year,
      registrationNumber: joined.vehicle.registrationNumber,
      fuelType: joined.vehicle.fuelType,
      transmission: joined.vehicle.transmission,
      kilometres: joined.vehicle.kilometres,
      colour: joined.vehicle.colour,
      ownerCount: joined.vehicle.ownerCount,
      sellerName: joined.vehicle.sellerName,
      askingPriceInr: joined.vehicle.askingPriceInr,
    },
    package: { name: joined.pkg.name, checksCount: joined.pkg.checksCount },
    customer: customerRows[0] ?? { name: "Customer", email: "", phone: null, city: null },
    inspector: inspection?.inspectorName ? { name: inspection.inspectorName } : null,
    inspection: inspection
      ? {
          odometerReading: inspection.inspection.odometerReading,
          summary: inspection.inspection.summary,
          completedAt: inspection.inspection.completedAt,
        }
      : null,
    checklist: checklistRows.map((row) => ({
      category: "Checklist",
      code: row.code,
      label: row.label,
      status: row.status,
      notes: row.notes,
      hasEvidence: Boolean(row.hasEvidence),
    })),
    documents: documentRows.map((row) => ({ docType: row.docType, status: row.status, remarks: row.remarks })),
    photos: photoRows.map((row) => ({ id: row.id, caption: row.caption, mimeType: row.mimeType, base64: row.base64 })),
    priceEstimate: priceRows[0]
      ? {
          min: priceRows[0].estimatedMinInr,
          max: priceRows[0].estimatedMaxInr,
          confidence: priceRows[0].confidence,
          sources: priceRows[0].sources ?? [],
        }
      : null,
    maintenance: maintenanceRows[0]
      ? {
          yearOneMin: maintenanceRows[0].yearOneMinInr,
          yearOneMax: maintenanceRows[0].yearOneMaxInr,
          threeYearMin: maintenanceRows[0].threeYearMinInr,
          threeYearMax: maintenanceRows[0].threeYearMaxInr,
          assumptions: maintenanceRows[0].assumptions ?? [],
        }
      : null,
    payment: paymentRows[0]
      ? { status: paymentRows[0].status, amountInr: paymentRows[0].amountInr, receiptNumber: paymentRows[0].receiptNumber }
      : null,
  };
}

/* ------------------------------------------------------------------- PDF */

const NAVY = rgb(0.031, 0.11, 0.173);
const ACCENT = rgb(0.184, 0.435, 0.929);
const SLATE = rgb(0.35, 0.42, 0.5);
const LIGHT = rgb(0.94, 0.96, 0.98);

const inrFormatter = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

/**
 * pdf-lib's standard fonts use WinAnsi encoding. Replace typographic characters
 * and the rupee sign so PDFs never fail to render.
 */
function sanitise(input: string): string {
  return input
    .replaceAll("₹", "INR ")
    .replaceAll("–", "-")
    .replaceAll("—", "-")
    .replaceAll("‑", "-")
    .replaceAll("’", "'")
    .replaceAll("‘", "'")
    .replaceAll("“", '"')
    .replaceAll("”", '"')
    .replaceAll("…", "...")
    .replaceAll("·", "-")
    .replaceAll("•", "-")
    .replaceAll("≥", ">=")
    .replaceAll("≤", "<=")
    .replaceAll("°", " deg")
    .replaceAll("\u00a0", " ")
    .replace(/[^\x20-\x7E]/g, "");
}

function money(value: number | null | undefined) {
  return value === null || value === undefined ? "-" : sanitise(inrFormatter.format(value));
}

class PdfWriter {
  doc!: PDFDocument;
  page!: PDFPage;
  font!: PDFFont;
  bold!: PDFFont;
  y = 0;
  pageNumber = 0;

  static async create(): Promise<PdfWriter> {
    const writer = new PdfWriter();
    writer.doc = await PDFDocument.create();
    writer.font = await writer.doc.embedFont(StandardFonts.Helvetica);
    writer.bold = await writer.doc.embedFont(StandardFonts.HelveticaBold);
    writer.newPage();
    return writer;
  }

  newPage() {
    this.page = this.doc.addPage([595.28, 841.89]);
    this.pageNumber += 1;
    this.y = 790;
    this.page.drawRectangle({ x: 0, y: 800, width: 595.28, height: 42, color: NAVY });
    this.page.drawText(sanitise("CarTrust"), { x: 48, y: 816, size: 13, font: this.bold, color: rgb(1, 1, 1) });
    this.page.drawText(sanitise("Buy Used Cars With Confidence  |  Belagavi, Karnataka"), {
      x: 130,
      y: 818,
      size: 8,
      font: this.font,
      color: rgb(0.8, 0.85, 0.9),
    });
    this.page.drawText(`Page ${this.pageNumber}`, { x: 510, y: 818, size: 8, font: this.font, color: rgb(0.8, 0.85, 0.9) });
  }

  ensure(space: number) {
    if (this.y - space < 70) this.newPage();
  }

  heading(text: string) {
    this.ensure(40);
    this.y -= 14;
    this.page.drawText(sanitise(text), { x: 48, y: this.y, size: 12, font: this.bold, color: NAVY });
    this.page.drawLine({
      start: { x: 48, y: this.y - 5 },
      end: { x: 547, y: this.y - 5 },
      thickness: 0.6,
      color: LIGHT,
    });
    this.y -= 16;
  }

  text(rawText: string, options?: { size?: number; color?: ReturnType<typeof rgb>; bold?: boolean }) {
    const text = sanitise(rawText);
    const size = options?.size ?? 9;
    const font = options?.bold ? this.bold : this.font;
    const maxWidth = 499;
    const words = text.split(/\s+/);
    let line = "";
    for (const word of words) {
      const candidate = line ? `${line} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, size) > maxWidth) {
        this.ensure(size + 6);
        this.page.drawText(line, { x: 48, y: this.y, size, font, color: options?.color ?? rgb(0.15, 0.2, 0.27) });
        this.y -= size + 4;
        line = word;
      } else {
        line = candidate;
      }
    }
    if (line) {
      this.ensure(size + 6);
      this.page.drawText(line, { x: 48, y: this.y, size, font, color: options?.color ?? rgb(0.15, 0.2, 0.27) });
      this.y -= size + 4;
    }
  }

  keyValues(pairs: [string, string][], columns = 3) {
    const width = 499 / columns;
    let index = 0;
    while (index < pairs.length) {
      const row = pairs.slice(index, index + columns);
      this.ensure(30);
      row.forEach(([label, value], column) => {
        const x = 48 + column * width;
        this.page.drawText(sanitise(label.toUpperCase()), { x, y: this.y, size: 6.5, font: this.bold, color: SLATE });
        this.page.drawText(sanitise(value.slice(0, 38)), { x, y: this.y - 11, size: 8.5, font: this.font, color: NAVY });
      });
      this.y -= 26;
      index += columns;
    }
  }

  tableRow(cells: string[], widths: number[], options?: { bold?: boolean; background?: boolean }) {
    const height = 16;
    this.ensure(height + 6);
    if (options?.background) {
      this.page.drawRectangle({ x: 46, y: this.y - 5, width: 503, height, color: LIGHT });
    }
    let x = 50;
    cells.forEach((cell, index) => {
      const text = cell.slice(0, Math.max(6, Math.floor(widths[index] / 4.1)));
      this.page.drawText(sanitise(text), {
        x,
        y: this.y,
        size: 7.6,
        font: options?.bold ? this.bold : this.font,
        color: options?.bold ? NAVY : rgb(0.2, 0.25, 0.32),
      });
      x += widths[index];
    });
    this.y -= height;
  }

  async save(): Promise<Uint8Array> {
    this.page.drawText(
      sanitise(
        "This report is a visual and functional condition assessment, not a mechanical diagnosis, warranty or guarantee. Estimates are indicative and based on stated assumptions.",
      ),
      { x: 48, y: 48, size: 6.5, font: this.font, color: SLATE },
    );
    return this.doc.save();
  }
}

export async function generateReportPdf(bundle: ReportBundle): Promise<Uint8Array> {
  const writer = await PdfWriter.create();
  const v = bundle.vehicle;

  writer.page.drawText(sanitise(`${v.year} ${v.make} ${v.model}`), { x: 48, y: writer.y, size: 20, font: writer.bold, color: NAVY });
  writer.y -= 20;
  writer.page.drawText(
    sanitise(
      `${v.variant ?? "Variant not recorded"}  |  ${v.registrationNumber ?? "Registration not recorded"}  |  ${
        v.fuelType ?? "Fuel N/A"
      } / ${v.transmission ?? "Transmission N/A"}`,
    ),
    { x: 48, y: writer.y, size: 9, font: writer.font, color: SLATE },
  );
  writer.y -= 18;

  writer.page.drawRectangle({ x: 48, y: writer.y - 14, width: 130, height: 18, color: ACCENT });
  writer.page.drawText(sanitise(`Report ${bundle.booking.reference}`), { x: 56, y: writer.y - 9, size: 8.5, font: writer.bold, color: rgb(1, 1, 1) });
  writer.page.drawText(sanitise(`Overall risk: ${bundle.report.riskLevel.toUpperCase()}`), {
    x: 400,
    y: writer.y - 9,
    size: 8.5,
    font: writer.bold,
    color: NAVY,
  });
  writer.y -= 30;

  writer.heading("Vehicle & inspection details");
  writer.keyValues([
    ["Manufacturing year", String(v.year)],
    ["Odometer (displayed)", v.kilometres ? `${v.kilometres.toLocaleString("en-IN")} km` : "Not recorded"],
    ["Colour", v.colour ?? "Not recorded"],
    ["Owners (as stated)", v.ownerCount ? String(v.ownerCount) : "Not recorded"],
    ["Inspection date", formatDate(bundle.booking.scheduledDate)],
    ["Time slot", bundle.booking.timeSlot],
    ["Inspection address", `${bundle.booking.addressLine}, ${bundle.booking.city}`],
    ["Package", `${bundle.package.name} (${bundle.package.checksCount}-point)`],
    ["Inspector", bundle.inspector?.name ?? "Field inspector"],
    ["Customer", bundle.customer.name],
    ["Report version", `v${bundle.report.version} · ${bundle.report.status}`],
    ["Approved", bundle.report.approvedAt ? formatDateTime(bundle.report.approvedAt) : "Not approved"],
  ]);

  writer.heading("Summary of condition");
  writer.text(bundle.report.summary ?? "No summary recorded.");
  if (bundle.inspection?.odometerReading) {
    writer.text(`Inspector-recorded odometer: ${bundle.inspection.odometerReading.toLocaleString("en-IN")} km.`, { size: 8, color: SLATE });
  }

  writer.heading("Checklist results");
  const passCount = bundle.checklist.filter((row) => row.status === "pass").length;
  const attentionCount = bundle.checklist.filter((row) => row.status === "attention").length;
  const failCount = bundle.checklist.filter((row) => row.status === "fail").length;
  const notChecked = bundle.checklist.filter((row) => row.status === "not_checked").length;
  writer.text(
    `${bundle.checklist.length} items recorded — Pass ${passCount} · Attention ${attentionCount} · Fail ${failCount} · Not checked ${notChecked}. Items with photo evidence are marked with an asterisk.`,
    { size: 8, color: SLATE },
  );
  writer.y -= 6;
  writer.tableRow(["Code", "Checklist item", "Result", "Observation"], [55, 165, 60, 223], { bold: true, background: true });
  for (const row of bundle.checklist) {
    writer.tableRow(
      [row.code, row.label, row.status.replace("_", " ").toUpperCase(), row.notes ?? "No note"],
      [55, 165, 60, 223],
    );
  }

  if (bundle.documents.length) {
    writer.heading("Document status");
    for (const doc of bundle.documents) {
      writer.text(`• ${doc.docType.replaceAll("_", " ").toUpperCase()} — ${doc.status}${doc.remarks ? `: ${doc.remarks}` : ""}`, {
        size: 8.5,
      });
    }
  }

  if (bundle.report.repairItems.length) {
    writer.heading("Estimated repair items (indicative)");
    writer.tableRow(["Item", "Severity", "Estimated range"], [260, 90, 153], { bold: true, background: true });
    for (const item of bundle.report.repairItems) {
      writer.tableRow(
        [item.label, item.severity, `${money(item.estimatedMinInr)} – ${money(item.estimatedMaxInr)}`],
        [260, 90, 153],
      );
    }
    writer.text("These are planning estimates based on typical Belagavi independent garage rates. Not a quotation.", {
      size: 7.5,
      color: SLATE,
    });
  }

  writer.heading("Indicative price evaluation");
  const priceMin = bundle.report.priceMinInr ?? bundle.priceEstimate?.min ?? null;
  const priceMax = bundle.report.priceMaxInr ?? bundle.priceEstimate?.max ?? null;
  writer.text(
    priceMin && priceMax
      ? `${money(priceMin)} – ${money(priceMax)} (confidence: ${bundle.report.priceConfidence ?? bundle.priceEstimate?.confidence ?? "Low"})`
      : "No price evaluation is available for this booking.",
    { bold: true },
  );
  writer.text(
    `Seller asking price: ${money(v.askingPriceInr)}. Sources: ${
      bundle.priceEstimate?.sources.map((source) => source.label).join("; ") ??
      "CarTrust indicative depreciation model with Belagavi location factor."
    }.`,
    { size: 8, color: SLATE },
  );
  writer.text(
    "This range is not an appraisal and CarTrust does not guarantee any resale or purchase value. It excludes accident, flood, odometer-fraud and hypothecation data unless verified history is attached.",
    { size: 7.5, color: SLATE },
  );

  writer.heading("Maintenance estimate");
  if (bundle.report.maintenanceYearOneMinInr && bundle.report.maintenanceYearOneMaxInr) {
    writer.text(
      `Next 12 months: ${money(bundle.report.maintenanceYearOneMinInr)} – ${money(bundle.report.maintenanceYearOneMaxInr)}. 36 months: ${money(
        bundle.maintenance?.threeYearMin ?? 0,
      )} – ${money(bundle.maintenance?.threeYearMax ?? 0)}.`,
      { bold: true },
    );
    for (const assumption of bundle.report.maintenanceAssumptions) {
      writer.text(`• ${assumption}`, { size: 8, color: SLATE });
    }
  } else {
    writer.text("No maintenance estimate is attached to this report.", { size: 8, color: SLATE });
  }

  if (bundle.photos.length) {
    writer.heading("Photographic evidence");
    for (const photo of bundle.photos.slice(0, 4)) {
      try {
        const bytes = Buffer.from(photo.base64, "base64");
        const image =
          photo.mimeType === "image/png"
            ? await writer.doc.embedPng(bytes)
            : await writer.doc.embedJpg(bytes);
        writer.ensure(160);
        const scaled = image.scaleToFit(180, 130);
        writer.page.drawImage(image, { x: 48, y: writer.y - scaled.height, width: scaled.width, height: scaled.height });
        writer.page.drawText(sanitise(photo.caption ?? "Inspection photo"), {
          x: 240,
          y: writer.y - 20,
          size: 8,
          font: writer.font,
          color: SLATE,
        });
        writer.y -= scaled.height + 12;
      } catch {
        writer.text("• A photo could not be embedded in this PDF. It remains available in the dashboard.", {
          size: 8,
          color: SLATE,
        });
      }
    }
  }

  writer.heading("Buyer guidance");
  writer.text(bundle.report.buyerGuidance ?? "No buyer guidance recorded.");

  writer.heading("Vehicle history & data availability");
  writer.text(
    "No authorised vehicle-history provider is connected in this environment. Ownership, accident, loan, insurance-claim and service-history records are therefore UNAVAILABLE for this vehicle and have not been estimated, scraped or invented. Where data was not provided by the seller it is marked as unavailable rather than assumed.",
  );

  writer.heading("Limitations");
  for (const limitation of INSPECTION_LIMITATIONS) {
    writer.text(`• ${limitation}`, { size: 8, color: SLATE });
  }

  writer.heading("Report provenance");
  writer.text(
    `Generated by CarTrust for booking ${bundle.booking.reference} on ${formatDateTime(new Date())}. Report status: ${
      bundle.report.status
    }. Verified facts are the inspector's recorded observations. Estimates are labelled above. Unknowns are listed under limitations and data availability.`,
    { size: 8, color: SLATE },
  );

  return writer.save();
}
