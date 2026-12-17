import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

/* ------------------------------------------------------------------ enums */

export const userRoleEnum = pgEnum("user_role", ["customer", "inspector", "admin"]);

export const bookingStatusEnum = pgEnum("booking_status", [
  "new",
  "confirmed",
  "inspector_assigned",
  "inspection_scheduled",
  "inspection_in_progress",
  "report_under_review",
  "completed",
  "cancelled",
  "rescheduled",
]);

export const paymentStatusEnum = pgEnum("payment_status", [
  "not_configured",
  "pending",
  "paid",
  "failed",
  "refunded",
]);

export const inspectionResultStatusEnum = pgEnum("inspection_result_status", [
  "pass",
  "attention",
  "fail",
  "not_checked",
]);

export const riskLevelEnum = pgEnum("risk_level", ["low", "medium", "high", "unknown"]);

export const documentStatusEnum = pgEnum("document_status", [
  "pending",
  "submitted",
  "verified",
  "attention",
  "unavailable",
]);

export const reportStatusEnum = pgEnum("report_status", [
  "draft",
  "submitted",
  "approved",
  "rejected",
]);

export const fileKindEnum = pgEnum("file_kind", ["photo", "document", "report", "avatar"]);

export const ticketStatusEnum = pgEnum("ticket_status", [
  "open",
  "in_progress",
  "resolved",
  "closed",
]);

export const historyStatusEnum = pgEnum("history_status", [
  "not_configured",
  "consent_required",
  "requested",
  "authorized",
  "fulfilled",
  "unavailable",
]);

/* ------------------------------------------------------------------ users */

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: text("email").notNull(),
    passwordHash: text("password_hash").notNull(),
    role: userRoleEnum("role").notNull().default("customer"),
    fullName: text("full_name").notNull(),
    phone: text("phone"),
    emailVerifiedAt: timestamp("email_verified_at", { withTimezone: true }),
    isActive: boolean("is_active").notNull().default(true),
    isDemo: boolean("is_demo").notNull().default(false),
    lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("users_email_unique").on(table.email)],
);

export const profiles = pgTable(
  "profiles",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    city: text("city"),
    state: text("state").default("Karnataka"),
    addressLine: text("address_line"),
    pincode: text("pincode"),
    dateOfBirth: date("date_of_birth"),
    marketingOptIn: boolean("marketing_opt_in").notNull().default(false),
    avatarFileId: uuid("avatar_file_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("profiles_user_unique").on(table.userId)],
);

export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull(),
    userAgent: text("user_agent"),
    ipAddress: text("ip_address"),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("sessions_token_hash_unique").on(table.tokenHash),
    index("sessions_user_idx").on(table.userId),
  ],
);

export const passwordResetTokens = pgTable(
  "password_reset_tokens",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    usedAt: timestamp("used_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("password_reset_user_idx").on(table.userId)],
);

/* -------------------------------------------------------- pricing + cities */

export const pricingPackages = pgTable(
  "pricing_packages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    tagline: text("tagline"),
    description: text("description"),
    checksCount: integer("checks_count").notNull().default(0),
    priceInr: integer("price_inr").notNull(),
    turnaroundHours: integer("turnaround_hours").notNull().default(48),
    includesHistory: boolean("includes_history").notNull().default(false),
    includesTestDrive: boolean("includes_test_drive").notNull().default(false),
    includesDocumentReview: boolean("includes_document_review").notNull().default(false),
    features: jsonb("features").$type<string[]>().notNull().default([]),
    isActive: boolean("is_active").notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("pricing_packages_slug_unique").on(table.slug)],
);

export const serviceAreas = pgTable(
  "service_areas",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    city: text("city").notNull(),
    state: text("state").notNull().default("Karnataka"),
    pincodePrefixes: text("pincode_prefixes"),
    isActive: boolean("is_active").notNull().default(true),
    travelSurchargeInr: integer("travel_surcharge_inr").notNull().default(0),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("service_areas_city_unique").on(table.city)],
);

/* ---------------------------------------------------------------- vehicles */

export const vehicles = pgTable(
  "vehicles",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerUserId: uuid("owner_user_id").references(() => users.id, { onDelete: "set null" }),
    make: text("make").notNull(),
    model: text("model").notNull(),
    variant: text("variant"),
    year: integer("year").notNull(),
    registrationNumber: text("registration_number"),
    fuelType: text("fuel_type"),
    transmission: text("transmission"),
    kilometres: integer("kilometres"),
    colour: text("colour"),
    ownerCount: integer("owner_count"),
    locationCity: text("location_city"),
    locationState: text("location_state").default("Karnataka"),
    sellerName: text("seller_name"),
    sellerPhone: text("seller_phone"),
    sellerRelationship: text("seller_relationship"),
    askingPriceInr: integer("asking_price_inr"),
    isDemo: boolean("is_demo").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("vehicles_owner_idx").on(table.ownerUserId),
    index("vehicles_registration_idx").on(table.registrationNumber),
  ],
);

export const bookingCounters = pgTable("booking_counters", {
  year: integer("year").primaryKey(),
  lastNumber: integer("last_number").notNull().default(0),
});

/* ---------------------------------------------------------------- bookings */

export const bookings = pgTable(
  "bookings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    reference: text("reference").notNull(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    vehicleId: uuid("vehicle_id")
      .notNull()
      .references(() => vehicles.id, { onDelete: "restrict" }),
    packageId: uuid("package_id")
      .notNull()
      .references(() => pricingPackages.id, { onDelete: "restrict" }),
    status: bookingStatusEnum("status").notNull().default("new"),
    statusReason: text("status_reason"),
    scheduledDate: date("scheduled_date").notNull(),
    timeSlot: text("time_slot").notNull(),
    inspectionType: text("inspection_type").notNull().default("seller_location"),
    addressLine: text("address_line").notNull(),
    city: text("city").notNull().default("Belagavi"),
    state: text("state").notNull().default("Karnataka"),
    pincode: text("pincode"),
    basePriceInr: integer("base_price_inr").notNull().default(0),
    travelSurchargeInr: integer("travel_surcharge_inr").notNull().default(0),
    totalInr: integer("total_inr").notNull().default(0),
    paymentStatus: paymentStatusEnum("payment_status").notNull().default("not_configured"),
    consentHistoryCheck: boolean("consent_history_check").notNull().default(false),
    consentGivenAt: timestamp("consent_given_at", { withTimezone: true }),
    customerNotes: text("customer_notes"),
    isDemo: boolean("is_demo").notNull().default(false),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("bookings_reference_unique").on(table.reference),
    index("bookings_user_idx").on(table.userId),
    index("bookings_status_idx").on(table.status),
    index("bookings_scheduled_idx").on(table.scheduledDate),
  ],
);

export const bookingStatusHistory = pgTable(
  "booking_status_history",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    bookingId: uuid("booking_id")
      .notNull()
      .references(() => bookings.id, { onDelete: "cascade" }),
    fromStatus: bookingStatusEnum("from_status"),
    toStatus: bookingStatusEnum("to_status").notNull(),
    note: text("note"),
    changedByUserId: uuid("changed_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("booking_status_history_booking_idx").on(table.bookingId)],
);

/* ------------------------------------------------------------------ files */

export const files = pgTable(
  "files",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    uploadedByUserId: uuid("uploaded_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    bookingId: uuid("booking_id").references(() => bookings.id, { onDelete: "cascade" }),
    kind: fileKindEnum("kind").notNull().default("photo"),
    fileName: text("file_name").notNull(),
    mimeType: text("mime_type").notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    sha256: text("sha256").notNull(),
    contentBase64: text("content_base64").notNull(),
    label: text("label"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("files_booking_idx").on(table.bookingId),
    index("files_uploader_idx").on(table.uploadedByUserId),
  ],
);

export const vehicleDocuments = pgTable(
  "vehicle_documents",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    bookingId: uuid("booking_id")
      .notNull()
      .references(() => bookings.id, { onDelete: "cascade" }),
    vehicleId: uuid("vehicle_id").references(() => vehicles.id, { onDelete: "set null" }),
    fileId: uuid("file_id").references(() => files.id, { onDelete: "set null" }),
    docType: text("doc_type").notNull(),
    status: documentStatusEnum("status").notNull().default("pending"),
    remarks: text("remarks"),
    verifiedByUserId: uuid("verified_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    verifiedAt: timestamp("verified_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("vehicle_documents_booking_idx").on(table.bookingId)],
);

/* ------------------------------------------------------- inspection schema */

export const inspectionCategories = pgTable(
  "inspection_categories",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    description: text("description"),
    icon: text("icon"),
    sortOrder: integer("sort_order").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("inspection_categories_slug_unique").on(table.slug)],
);

export const inspectionItems = pgTable(
  "inspection_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => inspectionCategories.id, { onDelete: "cascade" }),
    code: text("code").notNull(),
    label: text("label").notNull(),
    helpText: text("help_text"),
    requiresEvidence: boolean("requires_evidence").notNull().default(false),
    sortOrder: integer("sort_order").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
  },
  (table) => [
    uniqueIndex("inspection_items_code_unique").on(table.code),
    index("inspection_items_category_idx").on(table.categoryId),
  ],
);

export const inspectionAssignments = pgTable(
  "inspection_assignments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    bookingId: uuid("booking_id")
      .notNull()
      .references(() => bookings.id, { onDelete: "cascade" }),
    inspectorId: uuid("inspector_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    assignedByUserId: uuid("assigned_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    scheduledAt: timestamp("scheduled_at", { withTimezone: true }),
    status: text("status").notNull().default("assigned"),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("inspection_assignments_booking_unique").on(table.bookingId),
    index("inspection_assignments_inspector_idx").on(table.inspectorId),
  ],
);

export const inspections = pgTable(
  "inspections",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    bookingId: uuid("booking_id")
      .notNull()
      .references(() => bookings.id, { onDelete: "cascade" }),
    inspectorId: uuid("inspector_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    status: text("status").notNull().default("in_progress"),
    odometerReading: integer("odometer_reading"),
    overallRiskLevel: riskLevelEnum("overall_risk_level").notNull().default("unknown"),
    summary: text("summary"),
    limitations: text("limitations"),
    startedAt: timestamp("started_at", { withTimezone: true }).defaultNow(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("inspections_booking_unique").on(table.bookingId)],
);

export const inspectionResults = pgTable(
  "inspection_results",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    inspectionId: uuid("inspection_id")
      .notNull()
      .references(() => inspections.id, { onDelete: "cascade" }),
    itemId: uuid("item_id")
      .notNull()
      .references(() => inspectionItems.id, { onDelete: "restrict" }),
    status: inspectionResultStatusEnum("status").notNull().default("not_checked"),
    notes: text("notes"),
    evidenceFileId: uuid("evidence_file_id").references(() => files.id, {
      onDelete: "set null",
    }),
    updatedByUserId: uuid("updated_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("inspection_results_unique").on(table.inspectionId, table.itemId),
    index("inspection_results_inspection_idx").on(table.inspectionId),
  ],
);

/* ----------------------------------------------------------------- reports */

export const reports = pgTable(
  "reports",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    bookingId: uuid("booking_id")
      .notNull()
      .references(() => bookings.id, { onDelete: "cascade" }),
    inspectionId: uuid("inspection_id").references(() => inspections.id, {
      onDelete: "set null",
    }),
    status: reportStatusEnum("status").notNull().default("draft"),
    version: integer("version").notNull().default(1),
    riskLevel: riskLevelEnum("risk_level").notNull().default("unknown"),
    summary: text("summary"),
    buyerGuidance: text("buyer_guidance"),
    limitations: text("limitations"),
    repairItems: jsonb("repair_items")
      .$type<{ label: string; severity: string; estimatedMinInr: number; estimatedMaxInr: number }[]>()
      .notNull()
      .default([]),
    priceMinInr: integer("price_min_inr"),
    priceMaxInr: integer("price_max_inr"),
    priceConfidence: text("price_confidence"),
    maintenanceYearOneMinInr: integer("maintenance_year_one_min_inr"),
    maintenanceYearOneMaxInr: integer("maintenance_year_one_max_inr"),
    maintenanceAssumptions: jsonb("maintenance_assumptions").$type<string[]>().notNull().default([]),
    generatedByUserId: uuid("generated_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    approvedByUserId: uuid("approved_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    approvedAt: timestamp("approved_at", { withTimezone: true }),
    submittedAt: timestamp("submitted_at", { withTimezone: true }),
    pdfFileId: uuid("pdf_file_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("reports_booking_idx").on(table.bookingId),
    index("reports_status_idx").on(table.status),
  ],
);

export const reportFiles = pgTable(
  "report_files",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    reportId: uuid("report_id")
      .notNull()
      .references(() => reports.id, { onDelete: "cascade" }),
    fileId: uuid("file_id")
      .notNull()
      .references(() => files.id, { onDelete: "cascade" }),
    kind: text("kind").notNull().default("pdf"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("report_files_report_idx").on(table.reportId)],
);

/* -------------------------------------------------- estimates and history */

export const priceEstimates = pgTable(
  "price_estimates",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }),
    bookingId: uuid("booking_id").references(() => bookings.id, { onDelete: "cascade" }),
    make: text("make").notNull(),
    model: text("model").notNull(),
    variant: text("variant"),
    year: integer("year").notNull(),
    kilometres: integer("kilometres"),
    city: text("city").notNull(),
    condition: text("condition").notNull(),
    askingPriceInr: integer("asking_price_inr"),
    estimatedMinInr: integer("estimated_min_inr").notNull(),
    estimatedMaxInr: integer("estimated_max_inr").notNull(),
    confidence: text("confidence").notNull(),
    sources: jsonb("sources").$type<{ label: string; detail: string }[]>().notNull().default([]),
    assumptions: jsonb("assumptions").$type<string[]>().notNull().default([]),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("price_estimates_user_idx").on(table.userId)],
);

export const maintenanceEstimates = pgTable(
  "maintenance_estimates",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }),
    bookingId: uuid("booking_id").references(() => bookings.id, { onDelete: "cascade" }),
    year: integer("year").notNull(),
    kilometres: integer("kilometres").notNull(),
    serviceHistory: text("service_history").notNull(),
    yearOneMinInr: integer("year_one_min_inr").notNull(),
    yearOneMaxInr: integer("year_one_max_inr").notNull(),
    threeYearMinInr: integer("three_year_min_inr").notNull(),
    threeYearMaxInr: integer("three_year_max_inr").notNull(),
    findings: jsonb("findings").$type<string[]>().notNull().default([]),
    assumptions: jsonb("assumptions").$type<string[]>().notNull().default([]),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("maintenance_estimates_user_idx").on(table.userId)],
);

export const vehicleHistoryRequests = pgTable(
  "vehicle_history_requests",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    bookingId: uuid("booking_id")
      .notNull()
      .references(() => bookings.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    provider: text("provider").notNull().default("not_configured"),
    status: historyStatusEnum("status").notNull().default("consent_required"),
    consentGivenAt: timestamp("consent_given_at", { withTimezone: true }),
    requestedAt: timestamp("requested_at", { withTimezone: true }),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    summary: jsonb("summary").$type<Record<string, unknown>>(),
    limitations: text("limitations"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("vehicle_history_booking_idx").on(table.bookingId)],
);

/* ------------------------------------------------- payments + comms + ops */

export const payments = pgTable(
  "payments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    bookingId: uuid("booking_id")
      .notNull()
      .references(() => bookings.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    provider: text("provider").notNull().default("not_configured"),
    providerOrderId: text("provider_order_id"),
    providerPaymentId: text("provider_payment_id"),
    amountInr: integer("amount_inr").notNull(),
    currency: text("currency").notNull().default("INR"),
    status: paymentStatusEnum("status").notNull().default("not_configured"),
    receiptNumber: text("receipt_number"),
    failureReason: text("failure_reason"),
    recordedByUserId: uuid("recorded_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("payments_booking_idx").on(table.bookingId),
    index("payments_status_idx").on(table.status),
  ],
);

export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    title: text("title").notNull(),
    body: text("body").notNull(),
    link: text("link"),
    channel: text("channel").notNull().default("in_app"),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("notifications_user_idx").on(table.userId)],
);

export const supportTickets = pgTable(
  "support_tickets",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    reference: text("reference").notNull(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    bookingId: uuid("booking_id").references(() => bookings.id, { onDelete: "set null" }),
    subject: text("subject").notNull(),
    category: text("category").notNull().default("general"),
    message: text("message").notNull(),
    status: ticketStatusEnum("status").notNull().default("open"),
    priority: text("priority").notNull().default("normal"),
    assignedToUserId: uuid("assigned_to_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    contactName: text("contact_name"),
    contactEmail: text("contact_email"),
    contactPhone: text("contact_phone"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("support_tickets_reference_unique").on(table.reference),
    index("support_tickets_user_idx").on(table.userId),
    index("support_tickets_status_idx").on(table.status),
  ],
);

export const supportMessages = pgTable(
  "support_messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ticketId: uuid("ticket_id")
      .notNull()
      .references(() => supportTickets.id, { onDelete: "cascade" }),
    authorUserId: uuid("author_user_id").references(() => users.id, { onDelete: "set null" }),
    message: text("message").notNull(),
    isStaff: boolean("is_staff").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("support_messages_ticket_idx").on(table.ticketId)],
);

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    actorUserId: uuid("actor_user_id").references(() => users.id, { onDelete: "set null" }),
    action: text("action").notNull(),
    entityType: text("entity_type").notNull(),
    entityId: text("entity_id"),
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
    ipAddress: text("ip_address"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("audit_logs_actor_idx").on(table.actorUserId),
    index("audit_logs_created_idx").on(table.createdAt),
  ],
);

export const settings = pgTable(
  "settings",
  {
    key: text("key").primaryKey(),
    value: jsonb("value").$type<Record<string, unknown>>().notNull(),
    description: text("description"),
    updatedByUserId: uuid("updated_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
);

export const blogPosts = pgTable(
  "blog_posts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    excerpt: text("excerpt").notNull(),
    body: text("body").notNull(),
    category: text("category").notNull().default("Buying guides"),
    author: text("author").notNull().default("CarTrust Research"),
    coverImage: text("cover_image"),
    seoDescription: text("seo_description"),
    readingMinutes: integer("reading_minutes").notNull().default(4),
    isPublished: boolean("is_published").notNull().default(true),
    publishedAt: timestamp("published_at", { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("blog_posts_slug_unique").on(table.slug)],
);

export const faqs = pgTable(
  "faqs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    question: text("question").notNull(),
    answer: text("answer").notNull(),
    category: text("category").notNull().default("General"),
    sortOrder: integer("sort_order").notNull().default(0),
    isPublished: boolean("is_published").notNull().default(true),
  },
  (table) => [index("faqs_category_idx").on(table.category)],
);

export const inspectionPhotos = pgTable(
  "inspection_photos",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    inspectionId: uuid("inspection_id")
      .notNull()
      .references(() => inspections.id, { onDelete: "cascade" }),
    fileId: uuid("file_id")
      .notNull()
      .references(() => files.id, { onDelete: "cascade" }),
    caption: text("caption"),
    category: text("category"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("inspection_photos_inspection_idx").on(table.inspectionId)],
);

/* ------------------------------------------------------------------ types */

export type User = typeof users.$inferSelect;
export type Profile = typeof profiles.$inferSelect;
export type Vehicle = typeof vehicles.$inferSelect;
export type Booking = typeof bookings.$inferSelect;
export type PricingPackage = typeof pricingPackages.$inferSelect;
export type ServiceArea = typeof serviceAreas.$inferSelect;
export type InspectionCategory = typeof inspectionCategories.$inferSelect;
export type InspectionItem = typeof inspectionItems.$inferSelect;
export type Inspection = typeof inspections.$inferSelect;
export type InspectionResult = typeof inspectionResults.$inferSelect;
export type Report = typeof reports.$inferSelect;
export type StoredFile = typeof files.$inferSelect;
export type VehicleDocument = typeof vehicleDocuments.$inferSelect;
export type SupportTicket = typeof supportTickets.$inferSelect;
export type Notification = typeof notifications.$inferSelect;
export type Payment = typeof payments.$inferSelect;
export type PriceEstimate = typeof priceEstimates.$inferSelect;
export type MaintenanceEstimate = typeof maintenanceEstimates.$inferSelect;
export type BlogPost = typeof blogPosts.$inferSelect;
export type Faq = typeof faqs.$inferSelect;
export type BookingStatus = (typeof bookingStatusEnum.enumValues)[number];
export type UserRole = (typeof userRoleEnum.enumValues)[number];
export type InspectionStatusValue = (typeof inspectionResultStatusEnum.enumValues)[number];
