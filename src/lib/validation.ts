import { z } from "zod";

const email = z
  .string()
  .trim()
  .min(5, "Enter a valid email address.")
  .max(254, "Email address is too long.")
  .regex(/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, "Enter a valid email address.")
  .transform((value) => value.toLowerCase());

const password = z
  .string()
  .min(8, "Password must be at least 8 characters.")
  .max(128, "Password is too long.")
  .regex(/[A-Za-z]/, "Password must contain at least one letter.")
  .regex(/[0-9]/, "Password must contain at least one number.");

const indianPhone = z
  .string()
  .trim()
  .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number.")
  .optional()
  .or(z.literal(""));

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name.").max(120),
  email,
  phone: indianPhone,
  password,
  confirmPassword: z.string(),
  role: z.enum(["customer", "inspector"]).default("customer"),
  consent: z.literal("on", { message: "Please accept the terms and privacy policy." }),
}).refine((value) => value.password === value.confirmPassword, {
  message: "Passwords do not match.",
  path: ["confirmPassword"],
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password."),
  next: z.string().optional(),
});

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z
  .object({
    token: z.string().min(10, "Reset link is invalid or incomplete."),
    password,
    confirmPassword: z.string(),
  })
  .refine((value) => value.password === value.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const profileSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name.").max(120),
  phone: indianPhone,
  city: z.string().trim().max(80).optional().or(z.literal("")),
  state: z.string().trim().max(80).optional().or(z.literal("")),
  addressLine: z.string().trim().max(240).optional().or(z.literal("")),
  pincode: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Enter a valid 6-digit pincode.")
    .optional()
    .or(z.literal("")),
  marketingOptIn: z.enum(["on"]).optional(),
});

const dateString = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a valid inspection date.")
  .refine((value) => !Number.isNaN(new Date(`${value}T00:00:00`).getTime()), "Choose a valid inspection date.");

export const bookingSchema = z.object({
  make: z.string().trim().min(1, "Select the car make.").max(60),
  model: z.string().trim().min(1, "Select the car model.").max(80),
  variant: z.string().trim().max(80).optional().or(z.literal("")),
  year: z.coerce
    .number()
    .int("Enter a valid manufacturing year.")
    .min(1990, "CarTrust supports vehicles from 1990 onwards.")
    .max(new Date().getFullYear() + 1, "Manufacturing year cannot be in the future."),
  registrationNumber: z
    .string()
    .trim()
    .max(20)
    .regex(/^[A-Z]{2}\s?\d{1,2}\s?[A-Z]{0,3}\s?\d{4}$/i, "Enter a valid registration number, e.g. KA-09-AB-1234.")
    .optional()
    .or(z.literal("")),
  fuelType: z.string().trim().max(30).optional().or(z.literal("")),
  transmission: z.string().trim().max(30).optional().or(z.literal("")),
  kilometres: z.coerce
    .number()
    .int("Enter the odometer reading in whole kilometres.")
    .min(0, "Kilometres cannot be negative.")
    .max(1_000_000, "Enter a realistic odometer reading."),
  colour: z.string().trim().max(40).optional().or(z.literal("")),
  ownerCount: z.coerce.number().int().min(1).max(8).optional().or(z.literal("")),
  askingPriceInr: z.coerce.number().int().min(0).max(100_000_000).optional().or(z.literal("")),
  sellerName: z.string().trim().min(2, "Enter the seller's name.").max(120),
  sellerPhone: indianPhone,
  sellerRelationship: z.string().trim().max(60).optional().or(z.literal("")),
  packageId: z.string().uuid("Select an inspection package."),
  scheduledDate: dateString,
  timeSlot: z.string().trim().min(3, "Choose a time slot."),
  inspectionType: z.enum(["seller_location", "home_visit", "workshop"]),
  addressLine: z.string().trim().min(6, "Enter the inspection address.").max(240),
  city: z.string().trim().min(2, "Enter the city.").max(80),
  state: z.string().trim().min(2).max(80),
  pincode: z.string().trim().regex(/^\d{6}$/, "Enter a valid 6-digit pincode.").optional().or(z.literal("")),
  customerNotes: z.string().trim().max(1200).optional().or(z.literal("")),
  consentHistoryCheck: z.enum(["on"]).optional(),
  consentTerms: z.literal("on", { message: "Please accept the inspection terms." }),
});

export const supportTicketSchema = z.object({
  subject: z.string().trim().min(4, "Add a short subject.").max(160),
  category: z.enum(["general", "booking", "payment", "report", "inspection", "technical"]),
  message: z.string().trim().min(10, "Describe your request in at least 10 characters.").max(4000),
  bookingId: z.string().uuid().optional().or(z.literal("")),
  contactName: z.string().trim().max(120).optional().or(z.literal("")),
  contactEmail: z.string().trim().max(254).optional().or(z.literal("")),
  contactPhone: z.string().trim().max(20).optional().or(z.literal("")),
});

export const contactSchema = z.object({
  name: z.string().trim().min(2, "Enter your name.").max(120),
  email,
  phone: indianPhone,
  topic: z.string().trim().max(80).optional().or(z.literal("")),
  message: z.string().trim().min(10, "Tell us how we can help.").max(4000),
});

export const checklistResultSchema = z.object({
  itemId: z.string().uuid(),
  status: z.enum(["pass", "attention", "fail", "not_checked"]),
  notes: z.string().trim().max(2000).optional().or(z.literal("")),
});

export const inspectionSubmitSchema = z.object({
  summary: z.string().trim().min(20, "Add a short inspection summary (at least 20 characters).").max(4000),
  buyerGuidance: z.string().trim().max(4000).optional().or(z.literal("")),
  overallRiskLevel: z.enum(["low", "medium", "high", "unknown"]),
  odometerReading: z.coerce.number().int().min(0).max(1_000_000).optional().or(z.literal("")),
  repairItems: z.string().trim().max(2000).optional().or(z.literal("")),
});

export const packageSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(3)
    .max(60)
    .regex(/^[a-z0-9-]+$/, "Slug may only contain lowercase letters, numbers and hyphens."),
  name: z.string().trim().min(3, "Enter a package name.").max(120),
  tagline: z.string().trim().max(160).optional().or(z.literal("")),
  description: z.string().trim().max(600).optional().or(z.literal("")),
  checksCount: z.coerce.number().int().min(1).max(500),
  priceInr: z.coerce.number().int().min(0).max(1_000_000),
  turnaroundHours: z.coerce.number().int().min(1).max(720),
  includesHistory: z.enum(["on"]).optional(),
  includesTestDrive: z.enum(["on"]).optional(),
  includesDocumentReview: z.enum(["on"]).optional(),
  features: z.string().trim().max(2000).optional().or(z.literal("")),
  sortOrder: z.coerce.number().int().min(0).max(99).default(0),
});

export const priceEstimateSchema = z.object({
  make: z.string().trim().min(1).max(60),
  model: z.string().trim().min(1).max(80),
  variant: z.string().trim().max(80).optional().or(z.literal("")),
  year: z.coerce.number().int().min(1990).max(new Date().getFullYear() + 1),
  kilometres: z.coerce.number().int().min(0).max(1_000_000),
  city: z.string().trim().min(2).max(80),
  condition: z.enum(["Excellent", "Good", "Average", "Below average"]),
  askingPriceInr: z.coerce.number().int().min(0).max(100_000_000).optional().or(z.literal("")),
});

export const maintenanceSchema = z.object({
  year: z.coerce.number().int().min(1990).max(new Date().getFullYear() + 1),
  kilometres: z.coerce.number().int().min(0).max(1_000_000),
  serviceHistory: z.enum(["full", "partial", "none", "unknown"]),
  make: z.string().trim().max(60).optional().or(z.literal("")),
});

export const adminBookingUpdateSchema = z.object({
  bookingId: z.string().uuid(),
  status: z.enum([
    "new",
    "confirmed",
    "inspector_assigned",
    "inspection_scheduled",
    "inspection_in_progress",
    "report_under_review",
    "completed",
    "cancelled",
    "rescheduled",
  ]),
  note: z.string().trim().max(600).optional().or(z.literal("")),
  scheduledDate: z.string().trim().optional().or(z.literal("")),
  timeSlot: z.string().trim().max(40).optional().or(z.literal("")),
});

export const assignmentSchema = z.object({
  bookingId: z.string().uuid(),
  inspectorId: z.string().uuid("Select an inspector."),
  scheduledDate: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date."),
  timeSlot: z.string().trim().min(3, "Choose a time slot."),
  notes: z.string().trim().max(600).optional().or(z.literal("")),
});

export const ticketReplySchema = z.object({
  ticketId: z.string().uuid(),
  message: z.string().trim().min(2, "Write a reply.").max(4000),
  status: z.enum(["open", "in_progress", "resolved", "closed"]).optional(),
});

export const reportReviewSchema = z.object({
  reportId: z.string().uuid(),
  decision: z.enum(["approve", "reject"]),
  note: z.string().trim().max(1000).optional().or(z.literal("")),
});

export const paymentRecordSchema = z.object({
  bookingId: z.string().uuid(),
  amountInr: z.coerce.number().int().min(1).max(10_000_000),
  mode: z.enum(["cash", "upi", "bank_transfer", "card"]),
  reference: z.string().trim().max(120).optional().or(z.literal("")),
});

export type ActionState = {
  ok: boolean;
  message?: string;
  fieldErrors?: Record<string, string>;
  redirectTo?: string;
};

export function firstIssue(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Please check the form and try again.";
}

export function fieldErrors(error: z.ZodError): Record<string, string> {
  const result: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "");
    if (key && !result[key]) result[key] = issue.message;
  }
  return result;
}
