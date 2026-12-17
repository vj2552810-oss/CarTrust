import "dotenv/config";

import { randomBytes, scrypt as _scrypt } from "node:crypto";
import { promisify } from "node:util";

import { sql } from "drizzle-orm";

import { db, pool } from "@/db";
import {
  auditLogs,
  bookingCounters,
  bookingStatusHistory,
  blogPosts,
  bookings,
  faqs,
  inspectionAssignments,
  inspectionCategories,
  inspectionItems,
  inspectionResults,
  inspections,
  maintenanceEstimates,
  notifications,
  passwordResetTokens,
  payments,
  priceEstimates,
  pricingPackages,
  profiles,
  reports,
  serviceAreas,
  sessions,
  settings,
  supportMessages,
  supportTickets,
  users,
  vehicleDocuments,
  vehicleHistoryRequests,
  vehicles,
} from "@/db/schema";
import { CHECKLIST_TEMPLATE, INSPECTION_LIMITATIONS } from "@/lib/checklist";

const scryptAsync = promisify(_scrypt) as (
  password: string,
  salt: string,
  keylen: number,
) => Promise<Buffer>;

async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const derived = await scryptAsync(password, salt, 64);
  return `scrypt$${salt}$${derived.toString("hex")}`;
}

const DEMO_PASSWORD = "Cartrust@123";

async function reset() {
  await db.execute(sql`
    truncate table
      audit_logs, notifications, support_messages, support_tickets, payments,
      vehicle_history_requests, maintenance_estimates, price_estimates,
      report_files, reports, inspection_results, inspections, inspection_assignments,
      vehicle_documents, files, booking_status_history, bookings, booking_counters,
      vehicles, pricing_packages, service_areas, inspection_items, inspection_categories,
      password_reset_tokens, sessions, profiles, users, settings, faqs, blog_posts
    restart identity cascade
  `);
}

async function main() {
  console.log("Seeding CarTrust demo data…");
  await reset();

  const passwordHash = await hashPassword(DEMO_PASSWORD);

  const [admin] = await db
    .insert(users)
    .values({
      email: "admin@cartrust.in",
      passwordHash,
      role: "admin",
      fullName: "Program Admin",
      phone: "9844000000",
      isDemo: false,
    })
    .returning();

  const inspectorSeeds = [
    { name: "Rakesh Naik", email: "rakesh@cartrust.in", phone: "9844111222" },
    { name: "Meera Kulkarni", email: "meera@cartrust.in", phone: "9844222333" },
  ];
  const inspectors = await db
    .insert(users)
    .values(
      inspectorSeeds.map((i) => ({
        email: i.email,
        passwordHash,
        role: "inspector" as const,
        fullName: i.name,
        phone: i.phone,
        isDemo: true,
      })),
    )
    .returning();

  const customerSeeds = [
    { name: "Aarav Desai", email: "aarav@example.com", phone: "9844333444", city: "Belagavi" },
    { name: "Sneha Patil", email: "sneha@example.com", phone: "9844555666", city: "Belagavi" },
  ];
  const customers = await db
    .insert(users)
    .values(
      customerSeeds.map((c) => ({
        email: c.email,
        passwordHash,
        role: "customer" as const,
        fullName: c.name,
        phone: c.phone,
        isDemo: true,
      })),
    )
    .returning();

  await db.insert(profiles).values([
    ...customers.map((c, index) => ({
      userId: c.id,
      city: customerSeeds[index].city,
      state: "Karnataka",
      addressLine: index === 0 ? "Nehru Nagar, Belagavi" : "Tilakwadi, Belagavi",
      pincode: "590010",
      marketingOptIn: false,
    })),
    ...inspectors.map((i) => ({
      userId: i.id,
      city: "Belagavi",
      state: "Karnataka",
      addressLine: "CarTrust Field Office, College Road, Belagavi",
      pincode: "590001",
    })),
    {
      userId: admin.id,
      city: "Belagavi",
      state: "Karnataka",
      addressLine: "CarTrust HQ, College Road, Belagavi",
      pincode: "590001",
    },
  ]);

  const packages = await db
    .insert(pricingPackages)
    .values([
      {
        slug: "essential",
        name: "Essential Inspection",
        tagline: "A clear first look before you negotiate.",
        description:
          "80-point visual inspection of the exterior, interior, tyres, engine bay and documents, with a photographic report and risk flags.",
        checksCount: 80,
        priceInr: 999,
        turnaroundHours: 48,
        includesDocumentReview: true,
        features: [
          "80-point visual checklist",
          "Photo evidence for key findings",
          "Document consistency review",
          "Risk flags and buyer guidance",
          "PDF report within 48 hours",
        ],
        sortOrder: 1,
      },
      {
        slug: "comprehensive",
        name: "Comprehensive Inspection",
        tagline: "Our most chosen package for first-time buyers.",
        description:
          "120-point inspection with electrical checks, cold-start review, document verification assistance and an indicative price and maintenance evaluation.",
        checksCount: 120,
        priceInr: 1999,
        turnaroundHours: 24,
        includesHistory: true,
        includesTestDrive: true,
        includesDocumentReview: true,
        features: [
          "120-point visual and functional checklist",
          "Test-drive observations where lawful",
          "Electrical and cold-start review",
          "Document verification assistance",
          "Indicative price range with assumptions",
          "Maintenance estimate for 12 and 36 months",
        ],
        sortOrder: 2,
      },
      {
        slug: "premium",
        name: "Premium Buyer Assistance",
        tagline: "Inspection plus negotiation and transfer support.",
        description:
          "160-point inspection with a pre-purchase consultation call, comparable listing research and RTO transfer guidance for buyers in Belagavi.",
        checksCount: 160,
        priceInr: 3499,
        turnaroundHours: 12,
        includesHistory: true,
        includesTestDrive: true,
        includesDocumentReview: true,
        features: [
          "Everything in Comprehensive",
          "Independent second photo set",
          "Consultation call with an inspection lead",
          "Comparable listing research summary",
          "RTO transfer and insurance guidance",
          "Priority 12-hour report turnaround",
        ],
        sortOrder: 3,
      },
    ])
    .returning();

  const essential = packages.find((p) => p.slug === "essential")!;
  const comprehensive = packages.find((p) => p.slug === "comprehensive")!;
  const premium = packages.find((p) => p.slug === "premium")!;

  await db.insert(serviceAreas).values([
    {
      city: "Belagavi",
      state: "Karnataka",
      pincodePrefixes: "590",
      isActive: true,
      travelSurchargeInr: 0,
      notes: "Launch city. Same-day slots available for bookings confirmed before 11:00.",
    },
    {
      city: "Hubballi",
      state: "Karnataka",
      pincodePrefixes: "580",
      isActive: false,
      travelSurchargeInr: 400,
      notes: "Coming soon — register interest from the contact page.",
    },
    {
      city: "Dharwad",
      state: "Karnataka",
      pincodePrefixes: "580",
      isActive: false,
      travelSurchargeInr: 400,
      notes: "Coming soon.",
    },
  ]);

  const categoryRows = await db
    .insert(inspectionCategories)
    .values(
      CHECKLIST_TEMPLATE.map((category, index) => ({
        slug: category.slug,
        name: category.name,
        description: category.description,
        icon: category.icon,
        sortOrder: index,
      })),
    )
    .returning();

  const itemValues = categoryRows.flatMap((category) => {
    const template = CHECKLIST_TEMPLATE.find((t) => t.slug === category.slug)!;
    return template.items.map((item, index) => ({
      categoryId: category.id,
      code: item.code,
      label: item.label,
      helpText: item.helpText,
      requiresEvidence: item.requiresEvidence,
      sortOrder: index,
    }));
  });
  const itemRows = await db.insert(inspectionItems).values(itemValues).returning();
  const itemByCode = new Map(itemRows.map((item) => [item.code, item]));

  const vehicleRows = await db
    .insert(vehicles)
    .values([
      {
        ownerUserId: customers[0].id,
        make: "Maruti Suzuki",
        model: "Swift",
        variant: "VDI",
        year: 2019,
        registrationNumber: "KA09AB4821",
        fuelType: "Diesel",
        transmission: "Manual",
        kilometres: 62400,
        colour: "Pearl Midnight Black",
        ownerCount: 1,
        locationCity: "Belagavi",
        locationState: "Karnataka",
        sellerName: "Prakash Naik",
        sellerPhone: "9844666777",
        sellerRelationship: "Owner",
        askingPriceInr: 525000,
        isDemo: true,
      },
      {
        ownerUserId: customers[1].id,
        make: "Hyundai",
        model: "Creta",
        variant: "1.5 SX",
        year: 2021,
        registrationNumber: "KA09MJ7788",
        fuelType: "Petrol",
        transmission: "Manual",
        kilometres: 41200,
        colour: "Typhoon Silver",
        ownerCount: 1,
        locationCity: "Belagavi",
        locationState: "Karnataka",
        sellerName: "Shobha Kulkarni",
        sellerPhone: "9844777888",
        sellerRelationship: "Owner",
        askingPriceInr: 1140000,
        isDemo: true,
      },
      {
        ownerUserId: customers[0].id,
        make: "Honda",
        model: "City",
        variant: "ZX CVT",
        year: 2018,
        registrationNumber: "KA09CD1290",
        fuelType: "Petrol",
        transmission: "CVT",
        kilometres: 88300,
        colour: "White",
        ownerCount: 2,
        locationCity: "Belagavi",
        locationState: "Karnataka",
        sellerName: "Ravindra Meti",
        sellerPhone: "9844888999",
        sellerRelationship: "Agent",
        askingPriceInr: 640000,
        isDemo: true,
      },
      {
        ownerUserId: customers[1].id,
        make: "Tata",
        model: "Nexon",
        variant: "XM",
        year: 2022,
        registrationNumber: "KA09EF5566",
        fuelType: "Petrol",
        transmission: "Manual",
        kilometres: 28900,
        colour: "Orcus White",
        ownerCount: 1,
        locationCity: "Belagavi",
        locationState: "Karnataka",
        sellerName: "Naveen Goudar",
        sellerPhone: "9844999000",
        sellerRelationship: "Owner",
        askingPriceInr: 905000,
        isDemo: true,
      },
      {
        ownerUserId: customers[0].id,
        make: "Toyota",
        model: "Innova",
        variant: "2.5 GX",
        year: 2017,
        registrationNumber: "KA09GH3344",
        fuelType: "Diesel",
        transmission: "Manual",
        kilometres: 118000,
        colour: "Super White",
        ownerCount: 2,
        locationCity: "Belagavi",
        locationState: "Karnataka",
        sellerName: "Mahantesh Patil",
        sellerPhone: "9844000111",
        sellerRelationship: "Owner",
        askingPriceInr: 780000,
        isDemo: true,
      },
    ])
    .returning();

  const [swift, creta, city, nexon, innova] = vehicleRows;

  const today = new Date();
  const iso = (offset: number) => {
    const date = new Date(today);
    date.setDate(date.getDate() + offset);
    return date.toISOString().slice(0, 10);
  };

  await db.insert(bookingCounters).values({ year: today.getFullYear(), lastNumber: 6 });

  const bookingRows = await db
    .insert(bookings)
    .values([
      {
        reference: `CT-${today.getFullYear()}-0001`,
        userId: customers[0].id,
        vehicleId: swift.id,
        packageId: comprehensive.id,
        status: "completed",
        scheduledDate: iso(-12),
        timeSlot: "11:00 – 13:00",
        inspectionType: "seller_location",
        addressLine: "Nehru Nagar, Belagavi",
        city: "Belagavi",
        state: "Karnataka",
        pincode: "590010",
        basePriceInr: 1999,
        totalInr: 1999,
        paymentStatus: "paid",
        consentHistoryCheck: true,
        consentGivenAt: new Date(today.getTime() - 14 * 86400000),
        customerNotes: "First car purchase. Please check the rear left door closely.",
        isDemo: true,
        completedAt: new Date(today.getTime() - 10 * 86400000),
        createdAt: new Date(today.getTime() - 15 * 86400000),
      },
      {
        reference: `CT-${today.getFullYear()}-0002`,
        userId: customers[1].id,
        vehicleId: creta.id,
        packageId: comprehensive.id,
        status: "inspection_in_progress",
        scheduledDate: iso(0),
        timeSlot: "14:00 – 16:00",
        inspectionType: "seller_location",
        addressLine: "Tilakwadi, Belagavi",
        city: "Belagavi",
        state: "Karnataka",
        pincode: "590006",
        basePriceInr: 1999,
        totalInr: 1999,
        paymentStatus: "pending",
        consentHistoryCheck: true,
        consentGivenAt: new Date(today.getTime() - 3 * 86400000),
        customerNotes: "Seller has agreed to a test drive on the service road only.",
        isDemo: true,
        createdAt: new Date(today.getTime() - 4 * 86400000),
      },
      {
        reference: `CT-${today.getFullYear()}-0003`,
        userId: customers[0].id,
        vehicleId: city.id,
        packageId: essential.id,
        status: "inspection_scheduled",
        scheduledDate: iso(3),
        timeSlot: "09:00 – 11:00",
        inspectionType: "workshop",
        addressLine: "CarTrust Partner Garage, College Road, Belagavi",
        city: "Belagavi",
        state: "Karnataka",
        pincode: "590001",
        basePriceInr: 999,
        totalInr: 999,
        paymentStatus: "not_configured",
        consentHistoryCheck: false,
        customerNotes: "Second owner car. Interested in clutch condition.",
        isDemo: true,
        createdAt: new Date(today.getTime() - 2 * 86400000),
      },
      {
        reference: `CT-${today.getFullYear()}-0004`,
        userId: customers[1].id,
        vehicleId: nexon.id,
        packageId: premium.id,
        status: "confirmed",
        scheduledDate: iso(5),
        timeSlot: "16:00 – 18:00",
        inspectionType: "seller_location",
        addressLine: "Bauxite Road, Belagavi",
        city: "Belagavi",
        state: "Karnataka",
        pincode: "590001",
        basePriceInr: 3499,
        totalInr: 3499,
        paymentStatus: "not_configured",
        consentHistoryCheck: true,
        consentGivenAt: new Date(today.getTime() - 86400000),
        customerNotes: "Would like the comparable listings summary.",
        isDemo: true,
        createdAt: new Date(today.getTime() - 86400000),
      },
      {
        reference: `CT-${today.getFullYear()}-0005`,
        userId: customers[0].id,
        vehicleId: innova.id,
        packageId: essential.id,
        status: "new",
        scheduledDate: iso(6),
        timeSlot: "11:00 – 13:00",
        inspectionType: "home_visit",
        addressLine: "Camp, Belagavi",
        city: "Belagavi",
        state: "Karnataka",
        pincode: "590001",
        basePriceInr: 999,
        totalInr: 999,
        paymentStatus: "not_configured",
        consentHistoryCheck: false,
        customerNotes: "High usage vehicle — please focus on suspension and tyres.",
        isDemo: true,
        createdAt: new Date(today.getTime() - 3600000),
      },
    ])
    .returning();

  const [swiftBooking, cretaBooking, cityBooking, nexonBooking, innovaBooking] = bookingRows;

  await db.insert(bookingStatusHistory).values([
    {
      bookingId: swiftBooking.id,
      fromStatus: "new",
      toStatus: "confirmed",
      note: "Slot confirmed by operations.",
      changedByUserId: admin.id,
      createdAt: new Date(today.getTime() - 14 * 86400000),
    },
    {
      bookingId: swiftBooking.id,
      fromStatus: "confirmed",
      toStatus: "inspector_assigned",
      note: "Assigned to Rakesh Naik.",
      changedByUserId: admin.id,
      createdAt: new Date(today.getTime() - 13 * 86400000),
    },
    {
      bookingId: swiftBooking.id,
      fromStatus: "inspector_assigned",
      toStatus: "inspection_scheduled",
      changedByUserId: admin.id,
      createdAt: new Date(today.getTime() - 13 * 86400000),
    },
    {
      bookingId: swiftBooking.id,
      fromStatus: "inspection_scheduled",
      toStatus: "inspection_in_progress",
      changedByUserId: inspectors[0].id,
      createdAt: new Date(today.getTime() - 12 * 86400000),
    },
    {
      bookingId: swiftBooking.id,
      fromStatus: "inspection_in_progress",
      toStatus: "report_under_review",
      changedByUserId: inspectors[0].id,
      createdAt: new Date(today.getTime() - 11 * 86400000),
    },
    {
      bookingId: swiftBooking.id,
      fromStatus: "report_under_review",
      toStatus: "completed",
      note: "Report approved by quality team.",
      changedByUserId: admin.id,
      createdAt: new Date(today.getTime() - 10 * 86400000),
    },
    {
      bookingId: cretaBooking.id,
      fromStatus: "new",
      toStatus: "confirmed",
      changedByUserId: admin.id,
      createdAt: new Date(today.getTime() - 3 * 86400000),
    },
    {
      bookingId: cretaBooking.id,
      fromStatus: "confirmed",
      toStatus: "inspector_assigned",
      note: "Assigned to Rakesh Naik.",
      changedByUserId: admin.id,
      createdAt: new Date(today.getTime() - 2 * 86400000),
    },
    {
      bookingId: cretaBooking.id,
      fromStatus: "inspector_assigned",
      toStatus: "inspection_scheduled",
      changedByUserId: admin.id,
      createdAt: new Date(today.getTime() - 2 * 86400000),
    },
    {
      bookingId: cretaBooking.id,
      fromStatus: "inspection_scheduled",
      toStatus: "inspection_in_progress",
      changedByUserId: inspectors[0].id,
      createdAt: new Date(today.getTime() - 3600000),
    },
    {
      bookingId: cityBooking.id,
      fromStatus: "new",
      toStatus: "confirmed",
      changedByUserId: admin.id,
      createdAt: new Date(today.getTime() - 2 * 86400000),
    },
    {
      bookingId: cityBooking.id,
      fromStatus: "confirmed",
      toStatus: "inspector_assigned",
      changedByUserId: admin.id,
      createdAt: new Date(today.getTime() - 86400000),
    },
    {
      bookingId: cityBooking.id,
      fromStatus: "inspector_assigned",
      toStatus: "inspection_scheduled",
      changedByUserId: admin.id,
      createdAt: new Date(today.getTime() - 86400000),
    },
    {
      bookingId: nexonBooking.id,
      fromStatus: "new",
      toStatus: "confirmed",
      changedByUserId: admin.id,
      createdAt: new Date(today.getTime() - 20 * 3600000),
    },
  ]);

  const assignmentRows = await db
    .insert(inspectionAssignments)
    .values([
      {
        bookingId: swiftBooking.id,
        inspectorId: inspectors[0].id,
        assignedByUserId: admin.id,
        scheduledAt: new Date(today.getTime() - 12 * 86400000),
        status: "completed",
        notes: "Seller location, Nehru Nagar.",
      },
      {
        bookingId: cretaBooking.id,
        inspectorId: inspectors[0].id,
        assignedByUserId: admin.id,
        scheduledAt: new Date(today.getTime() + 3600000),
        status: "assigned",
        notes: "Carry OBD reader and tread depth gauge.",
      },
      {
        bookingId: cityBooking.id,
        inspectorId: inspectors[1].id,
        assignedByUserId: admin.id,
        scheduledAt: new Date(today.getTime() + 3 * 86400000),
        status: "assigned",
        notes: "Workshop bay booked for 09:30.",
      },
    ])
    .returning();

  const inspectionRows = await db
    .insert(inspections)
    .values([
      {
        bookingId: swiftBooking.id,
        inspectorId: inspectors[0].id,
        status: "report_ready",
        odometerReading: 62400,
        overallRiskLevel: "medium",
        summary:
          "Vehicle presents well for its age. Rear left door shows evidence of refinish and the front tyres are near replacement. No visible structural concerns in the pillars or boot floor. Service records are partial. Cold start was clean with no visible smoke.",
        limitations: INSPECTION_LIMITATIONS.join(" "),
        startedAt: new Date(today.getTime() - 12 * 86400000),
        completedAt: new Date(today.getTime() - 11 * 86400000),
      },
      {
        bookingId: cretaBooking.id,
        inspectorId: inspectors[0].id,
        status: "in_progress",
        odometerReading: 41200,
        overallRiskLevel: "unknown",
        summary: "Inspection in progress. Checklist being completed at the seller's location.",
        limitations: INSPECTION_LIMITATIONS.join(" "),
        startedAt: new Date(today.getTime() - 3600000),
      },
    ])
    .returning();

  const swiftInspection = inspectionRows[0];
  const cretaInspection = inspectionRows[1];

  const swiftResults = itemRows.map((item) => {
    let status: "pass" | "attention" | "fail" | "not_checked" = "pass";
    let notes: string | null = null;
    if (item.code === "EXT-03") {
      status = "attention";
      notes = "Rear left door refinished with slight orange-peel texture. Panel gaps even.";
    } else if (item.code === "TYR-01") {
      status = "attention";
      notes = "Front tyres at approximately 2.5 mm tread — replacement likely within 3 months.";
    } else if (item.code === "MEC-01") {
      status = "attention";
      notes = "Minor oil film on the front right shock body. Monitor for seepage.";
    } else if (item.code === "DOC-06") {
      status = "attention";
      notes = "Only two service invoices available for 2019–2022.";
    } else if (item.code.startsWith("DRV")) {
      status = item.code === "DRV-01" ? "pass" : "pass";
    }
    return {
      inspectionId: swiftInspection.id,
      itemId: item.id,
      status,
      notes,
      updatedByUserId: inspectors[0].id,
    };
  });
  await db.insert(inspectionResults).values(swiftResults);

  await db.insert(inspectionResults).values(
    itemRows.slice(0, 24).map((item) => ({
      inspectionId: cretaInspection.id,
      itemId: item.id,
      status: (item.code.startsWith("EXT") ? "pass" : "not_checked") as "pass" | "not_checked",
      updatedByUserId: inspectors[0].id,
    })),
  );

  await db.insert(vehicleDocuments).values([
    {
      bookingId: swiftBooking.id,
      vehicleId: swift.id,
      docType: "rc",
      status: "verified",
      remarks: "Engine and chassis numbers matched the registration certificate.",
      verifiedByUserId: inspectors[0].id,
      verifiedAt: new Date(today.getTime() - 12 * 86400000),
    },
    {
      bookingId: swiftBooking.id,
      vehicleId: swift.id,
      docType: "insurance",
      status: "attention",
      remarks: "Policy expires in 40 days — renew before transfer.",
      verifiedByUserId: inspectors[0].id,
      verifiedAt: new Date(today.getTime() - 12 * 86400000),
    },
    {
      bookingId: swiftBooking.id,
      vehicleId: swift.id,
      docType: "loan_noc",
      status: "unavailable",
      remarks: "Seller states no active loan; no NOC was available for review.",
    },
    {
      bookingId: cretaBooking.id,
      vehicleId: creta.id,
      docType: "rc",
      status: "submitted",
      remarks: "Awaiting review during the on-site inspection.",
    },
    {
      bookingId: cretaBooking.id,
      vehicleId: creta.id,
      docType: "service_history",
      status: "pending",
      remarks: "Seller to share authorised service invoices.",
    },
  ]);

  const [swiftReport] = await db
    .insert(reports)
    .values([
      {
        bookingId: swiftBooking.id,
        inspectionId: swiftInspection.id,
        status: "approved",
        version: 1,
        riskLevel: "medium",
        summary:
          "The 2019 Maruti Suzuki Swift VDI is in good overall condition for 62,400 km. The rear left door has been refinished and the front tyres need replacement soon. No structural repairs were visible. Partial service history limits confidence on odometer and maintenance continuity.",
        buyerGuidance:
          "Proceed only if the seller discounts for tyre replacement and the refinished door. Ask for the remaining service invoices and confirm the insurance renewal before transfer. Do not treat this visual inspection as a mechanical diagnosis — budget for an independent workshop scan of the ECU if you are risk-averse.",
        limitations: INSPECTION_LIMITATIONS.join(" "),
        repairItems: [
          { label: "Front tyre pair replacement", severity: "attention", estimatedMinInr: 11000, estimatedMaxInr: 16000 },
          { label: "Rear left door refinish blend", severity: "attention", estimatedMinInr: 3500, estimatedMaxInr: 6000 },
          { label: "Shock absorber seepage monitoring", severity: "attention", estimatedMinInr: 0, estimatedMaxInr: 9000 },
        ],
        priceMinInr: 495000,
        priceMaxInr: 555000,
        priceConfidence: "Moderate",
        maintenanceYearOneMinInr: 14500,
        maintenanceYearOneMaxInr: 24000,
        maintenanceAssumptions: [
          "Assumes 12,000 km per year of mixed city use in Belagavi.",
          "Independent garage labour rates; excludes accident repair and insurance.",
          "Based on partial service history and the inspection findings above.",
        ],
        generatedByUserId: inspectors[0].id,
        approvedByUserId: admin.id,
        approvedAt: new Date(today.getTime() - 10 * 86400000),
        submittedAt: new Date(today.getTime() - 11 * 86400000),
      },
    ])
    .returning();

  await db.insert(vehicleHistoryRequests).values([
    {
      bookingId: swiftBooking.id,
      userId: customers[0].id,
      provider: "not_configured",
      status: "not_configured",
      consentGivenAt: new Date(today.getTime() - 14 * 86400000),
      summary: {},
      limitations:
        "No authorised vehicle-history provider is connected. Ownership, accident, loan and insurance-claim records are unavailable and are not estimated or invented.",
    },
    {
      bookingId: cretaBooking.id,
      userId: customers[1].id,
      provider: "not_configured",
      status: "not_configured",
      consentGivenAt: new Date(today.getTime() - 3 * 86400000),
      summary: {},
      limitations:
        "Consent recorded. Awaiting connection of an authorised vehicle-information provider before any request can be made.",
    },
  ]);

  await db.insert(priceEstimates).values([
    {
      userId: customers[0].id,
      bookingId: swiftBooking.id,
      make: "Maruti Suzuki",
      model: "Swift",
      variant: "VDI",
      year: 2019,
      kilometres: 62400,
      city: "Belagavi",
      condition: "Good",
      askingPriceInr: 525000,
      estimatedMinInr: 495000,
      estimatedMaxInr: 555000,
      confidence: "Moderate",
      sources: [
        { label: "CarTrust indicative depreciation model", detail: "Age, mileage, condition and Belagavi location factors." },
        { label: "Belagavi comparable listings scan", detail: "Directional scan of active classifieds for similar Swift variants." },
      ],
      assumptions: [
        "Odometer as displayed; not independently verified.",
        "No accident, flood or hypothecation data included.",
        "Indicative range for decision support only — not an appraisal.",
      ],
    },
  ]);

  await db.insert(maintenanceEstimates).values([
    {
      userId: customers[0].id,
      bookingId: swiftBooking.id,
      year: 2019,
      kilometres: 62400,
      serviceHistory: "partial",
      yearOneMinInr: 14500,
      yearOneMaxInr: 24000,
      threeYearMinInr: 52000,
      threeYearMaxInr: 86000,
      findings: [
        "Front tyre pair replacement likely within 12 months.",
        "Brake pads and battery statistically near replacement at this mileage.",
        "Partial service records: budget for a full fluid and filter service.",
      ],
      assumptions: [
        "12,000 km per year of mixed city use.",
        "Independent garage labour rates in Belagavi.",
        "Excludes accident repair, insurance and fuel.",
      ],
    },
  ]);

  await db.insert(payments).values([
    {
      bookingId: swiftBooking.id,
      userId: customers[0].id,
      provider: "manual",
      amountInr: 1999,
      status: "paid",
      receiptNumber: `CT-RCPT-${today.getFullYear()}-0001`,
      recordedByUserId: admin.id,
      paidAt: new Date(today.getTime() - 13 * 86400000),
    },
    {
      bookingId: cretaBooking.id,
      userId: customers[1].id,
      provider: "not_configured",
      amountInr: 1999,
      status: "pending",
    },
    {
      bookingId: nexonBooking.id,
      userId: customers[1].id,
      provider: "not_configured",
      amountInr: 3499,
      status: "not_configured",
    },
  ]);

  await db.insert(notifications).values([
    {
      userId: customers[0].id,
      type: "report_ready",
      title: "Your Swift inspection report is ready",
      body: "The quality team approved report CT-2026-0001. Download it from your booking page.",
      link: `/dashboard/bookings/${swiftBooking.id}`,
      createdAt: new Date(today.getTime() - 10 * 86400000),
    },
    {
      userId: customers[0].id,
      type: "appointment_reminder",
      title: "Appointment in 3 days",
      body: "Your Honda City inspection is scheduled for the partner workshop in Belagavi.",
      link: `/dashboard/bookings/${cityBooking.id}`,
    },
    {
      userId: customers[1].id,
      type: "inspection_in_progress",
      title: "Inspection started",
      body: "Rakesh Naik has started the Creta inspection in Tilakwadi, Belagavi.",
      link: `/dashboard/bookings/${cretaBooking.id}`,
    },
    {
      userId: inspectors[0].id,
      type: "new_assignment",
      title: "New job assigned",
      body: "Hyundai Creta inspection in Tilakwadi, Belagavi. Checklist and documents attached.",
      link: `/inspector/jobs/${cretaBooking.id}`,
    },
    {
      userId: admin.id,
      type: "report_under_review",
      title: "Demo: report approval queue",
      body: "This is seeded demo data. Approve or reject reports from the admin reports screen.",
      link: "/admin/reports",
    },
  ]);

  const [ticket] = await db
    .insert(supportTickets)
    .values([
      {
        reference: `CT-SUP-${today.getFullYear()}-0001`,
        userId: customers[0].id,
        bookingId: cityBooking.id,
        subject: "Can the inspection move to the seller's location?",
        category: "inspection",
        message:
          "The seller would prefer the car to stay at their residence in Tilakwadi rather than the workshop. Is that possible?",
        status: "open",
        priority: "normal",
      },
    ])
    .returning();

  await db.insert(supportMessages).values([
    {
      ticketId: ticket.id,
      authorUserId: customers[0].id,
      message: "The seller would prefer the car to stay at their residence in Tilakwadi rather than the workshop. Is that possible?",
    },
  ]);

  await db.insert(faqs).values([
    {
      question: "Is an inspection a guarantee that the car has no problems?",
      answer:
        "No. An inspection is a structured visual and functional condition assessment at a single point in time. It is not a mechanical diagnosis, warranty or guarantee. We explicitly list what could not be checked and flag anything that needs a specialist workshop.",
      category: "Inspection",
      sortOrder: 1,
    },
    {
      question: "Which areas around Belagavi do you cover?",
      answer:
        "We currently inspect within a 25 km radius of Belagavi, including Nehru Nagar, Tilakwadi, Camp, Bauxite Road, Khanapur Road and the surrounding villages. Hubballi and Dharwad are marked as coming soon.",
      category: "Coverage",
      sortOrder: 2,
    },
    {
      question: "Do you check vehicle history and ownership records?",
      answer:
        "We only access history data through authorised providers and only after recorded customer consent. If no authorised provider is connected, the report will say that data is unavailable — we never guess, invent or scrape restricted records.",
      category: "History",
      sortOrder: 3,
    },
    {
      question: "How is the price range calculated?",
      answer:
        "Our price evaluation combines an indicative depreciation model with a directional scan of comparable listings, then applies age, mileage, condition and Belagavi location factors. Every range shows its sources, assumptions and confidence. It is not an appraisal and never promises an exact resale value.",
      category: "Pricing",
      sortOrder: 4,
    },
    {
      question: "What happens if the seller refuses a test drive?",
      answer:
        "That is recorded as Not Checked with the reason, and it becomes a risk flag in your report. We only conduct test drives where the seller permits it and where it is safe and lawful to do so.",
      category: "Inspection",
      sortOrder: 5,
    },
    {
      question: "How do I pay for an inspection?",
      answer:
        "Online payment is enabled only when a payment provider is configured with live keys. Until then, bookings can be created without any payment and our team records payment (cash or UPI) at the inspection. We never request a payment without a confirmed booking reference.",
      category: "Payment",
      sortOrder: 6,
    },
    {
      question: "Can I see a sample report before booking?",
      answer:
        "Yes. Our sample report page shows the exact structure of a CarTrust report, including checklist results, risk flags, document status, estimated repair items and buyer guidance. It is clearly labelled as a demonstration and is not a real vehicle inspection.",
      category: "Reports",
      sortOrder: 7,
    },
    {
      question: "Who can access my documents and photos?",
      answer:
        "Only you, the assigned inspector and authorised CarTrust administrators. Files are stored privately and served through authenticated routes. Inspectors can only open jobs assigned to them.",
      category: "Privacy",
      sortOrder: 8,
    },
    {
      question: "What if I need to reschedule or cancel?",
      answer:
        "Contact support from your booking page. Rescheduling and cancellations are recorded in the booking timeline with the reason, and a notification is generated for you and the assigned inspector.",
      category: "Bookings",
      sortOrder: 9,
    },
    {
      question: "Do you publish customer testimonials?",
      answer:
        "Only feedback that we can verify against a completed inspection is published. We do not display fabricated or paid testimonials, so the public testimonials section stays empty until verified feedback is available.",
      category: "Trust",
      sortOrder: 10,
    },
  ]);

  await db.insert(blogPosts).values([
    {
      slug: "used-car-document-checklist-belagavi",
      title: "The Belagavi used-car document checklist before you pay a token",
      excerpt:
        "Registration certificate, Form 29/30, insurance, PUC, hypothecation NOC and service records — what to check, what to copy, and what to walk away from.",
      category: "Buying guides",
      author: "CarTrust Research",
      readingMinutes: 6,
      coverImage:
        "https://images.pexels.com/photos/4173189/pexels-photo-4173189.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
      seoDescription:
        "A practical document checklist for buying a used car in Belagavi, Karnataka — RC, insurance, PUC, loan NOC and transfer forms.",
      body: `## Why documents come before the test drive

Most expensive used-car mistakes in Belagavi are paperwork mistakes, not mechanical ones. Before you fall in love with a car, confirm the identity of the vehicle and the authority of the person selling it.

## The six documents to ask for

1. **Registration certificate (Form 23 / smart card)** — the engine number, chassis number, fuel type and owner name must match the car in front of you.
2. **Form 29 and Form 30** — the seller's signature and the buyer's details for the transfer of ownership.
3. **Insurance policy** — check the insurer, the expiry date and whether the policy is comprehensive or third-party only.
4. **PUC certificate** — a valid Pollution Under Control certificate is mandatory.
5. **Hypothecation / loan NOC** — if the car was financed, ask for the bank's No Objection Certificate. An active loan blocks a clean transfer.
6. **Service records** — invoices with dates and odometer readings help you judge both maintenance and odometer credibility.

## Red flags

- The seller is not the registered owner and has no written authority.
- Engine or chassis numbers are partially obscured or restamped.
- A different city or state registration with an unclear reason for moving.
- Service invoices that jump backwards on odometer readings.

## What CarTrust does and does not do

Our inspectors review documents for visible consistency during the inspection and mark each item clearly. We do not access restricted government systems, and we do not guarantee ownership or encumbrance status. Where a document is unavailable, the report says so.`,
    },
    {
      slug: "how-to-read-a-cartrust-inspection-report",
      title: "How to read a CarTrust inspection report without panicking",
      excerpt:
        "Pass, Attention, Fail, Not Checked — and what a medium risk rating actually means for a first-time buyer.",
      category: "Reports",
      author: "CarTrust Inspection Team",
      readingMinutes: 5,
      coverImage:
        "https://images.pexels.com/photos/40895146/pexels-photo-40895146.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
      seoDescription:
        "Understand Pass, Attention, Fail and Not Checked results in a used-car inspection report, plus how to weigh risk flags and repair estimates.",
      body: `## Four statuses, one purpose

Every checklist item is marked **Pass**, **Attention**, **Fail** or **Not Checked**. "Not Checked" is not a failure — it means the item could not be assessed, usually because the seller did not permit a test drive or a component could not be accessed safely.

## Attention is not a deal breaker

"Attention" means something needs monitoring or modest spend soon: tyres near replacement, a minor seep, a refinish on one panel. Read the note, look at the photo, and translate it into a rupee figure using the estimated repair items.

## Fail needs a decision

A Fail means the item is not acceptable as-is. Ask for the repair before purchase, or reduce your offer, or walk away. Never buy a car with an unresolved structural or airbag Fail.

## Risk rating and guidance

The overall risk rating (Low, Medium, High, Not assessed) summarises the report. It is our judgement based on visible evidence, not a prediction. The buyer guidance section tells you what we would do next in plain language.

## Remember the limits

A visual inspection cannot see inside an engine or gearbox. If the report recommends a workshop scan, treat that as the next step, not as an optional extra.`,
    },
    {
      slug: "maintenance-cost-of-a-used-car-in-india",
      title: "What a used car really costs to own after purchase",
      excerpt:
        "A 12-month and 36-month maintenance estimate for a five-to-seven-year-old car, with the assumptions we use and the items people forget.",
      category: "Ownership",
      author: "CarTrust Research",
      readingMinutes: 7,
      coverImage:
        "https://images.pexels.com/photos/36729881/pexels-photo-36729881.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
      seoDescription:
        "Indicative 12 and 36-month maintenance costs for a used car in India, with assumptions, service-history effects and inspection findings.",
      body: `## The purchase price is only the first payment

First-time buyers often budget the full purchase amount and nothing else. A five-to-seven-year-old car in Belagavi typically needs a baseline service, tyres or battery in the first year, and a suspension refresh in the second or third.

## What our estimator includes

- Periodic service: labour, engine oil, filters.
- Wear items scaled by mileage: tyres, brake pads, battery.
- Age-related items: coolant hoses, engine mounts, suspension bushes.
- Inspection findings: attention and fail items translated into likely spend.

## What it excludes

Accident body repair, insurance premium, fuel, road tax and extended warranties. Those are real costs, but they depend on your usage and insurer, so we do not bundle them into a single misleading number.

## How to use the estimate

Treat the range as a budgeting conversation with yourself. If the 12-month high figure plus the asking price exceeds what you can comfortably spend, keep looking. There will always be another car.`,
    },
  ]);

  await db.insert(settings).values([
    {
      key: "business",
      value: {
        brand: "CarTrust",
        tagline: "Buy Used Cars With Confidence",
        launchCity: "Belagavi",
        state: "Karnataka",
        supportEmail: "contact-0f584a3da5fc@example.invalid",
        supportPhone: "+91 98440 00000",
        address: "CarTrust Field Office, College Road, Belagavi, Karnataka 590001",
        hours: "Mon–Sat, 09:00–19:00 IST",
      },
      description: "Public business details used across the website.",
      updatedByUserId: admin.id,
    },
    {
      key: "inspection",
      value: {
        radiusKm: 25,
        maxJobsPerInspectorPerDay: 4,
        reportSlaHours: 24,
        requiresEvidenceForAttention: true,
        disclaimer:
          "Visual inspection only. Not a mechanical diagnosis, warranty or guarantee of vehicle condition.",
      },
      description: "Operational rules for inspections.",
      updatedByUserId: admin.id,
    },
    {
      key: "features",
      value: {
        allowNewRegistrations: true,
        onlinePaymentsEnabled: false,
        whatsappEnabled: false,
        emailEnabled: false,
        historyProviderConfigured: false,
      },
      description: "Feature flags. Integrations stay off until credentials exist.",
      updatedByUserId: admin.id,
    },
  ]);

  await db.insert(auditLogs).values([
    {
      actorUserId: admin.id,
      action: "seed.demo_data",
      entityType: "system",
      entityId: null,
      metadata: { demo: true, note: "Fictional demo records created by seed script" },
    },
    {
      actorUserId: admin.id,
      action: "report.approved",
      entityType: "report",
      entityId: swiftReport.id,
      metadata: { bookingReference: swiftBooking.reference },
    },
  ]);

  console.log("Demo data seeded.");
  console.log(`Admin login: admin@cartrust.in / ${DEMO_PASSWORD}`);
  console.log(`Customer login: aarav@example.com / ${DEMO_PASSWORD}`);
  console.log(`Inspector login: rakesh@cartrust.in / ${DEMO_PASSWORD}`);

  await pool.end();
}

main().catch(async (error) => {
  console.error(error);
  await pool.end();
  process.exit(1);
});
