export const BOOKING_STATUS_FLOW = [
  "new",
  "confirmed",
  "inspector_assigned",
  "inspection_scheduled",
  "inspection_in_progress",
  "report_under_review",
  "completed",
] as const;

export const BOOKING_STATUS_LABELS: Record<string, string> = {
  new: "New",
  confirmed: "Confirmed",
  inspector_assigned: "Inspector assigned",
  inspection_scheduled: "Inspection scheduled",
  inspection_in_progress: "Inspection in progress",
  report_under_review: "Report under review",
  completed: "Completed",
  cancelled: "Cancelled",
  rescheduled: "Rescheduled",
};

export const BOOKING_STATUS_DESCRIPTIONS: Record<string, string> = {
  new: "Request received. Our team confirms availability within one working hour.",
  confirmed: "Slot confirmed and added to the Belagavi inspection calendar.",
  inspector_assigned: "A field inspector has been allocated to your vehicle.",
  inspection_scheduled: "Appointment locked in. Inspector details shared with you.",
  inspection_in_progress: "On-site checklist, photographs and document review underway.",
  report_under_review: "Quality team is reviewing the draft report for accuracy.",
  completed: "Final report approved and available to download.",
  cancelled: "Booking cancelled. Support has been notified.",
  rescheduled: "Appointment moved. Check the new schedule below.",
};

const TRANSITIONS: Record<string, string[]> = {
  new: ["confirmed", "cancelled", "rescheduled"],
  confirmed: ["inspector_assigned", "cancelled", "rescheduled"],
  inspector_assigned: ["inspection_scheduled", "cancelled", "rescheduled"],
  inspection_scheduled: ["inspection_in_progress", "cancelled", "rescheduled"],
  inspection_in_progress: ["report_under_review", "cancelled"],
  report_under_review: ["completed", "inspection_in_progress", "rescheduled"],
  completed: [],
  cancelled: ["new"],
  rescheduled: ["inspection_scheduled", "cancelled"],
};

export function canTransition(from: string, to: string): boolean {
  return (TRANSITIONS[from] ?? []).includes(to);
}

export function nextStatuses(from: string): string[] {
  return TRANSITIONS[from] ?? [];
}

export const PAYMENT_STATUS_LABELS: Record<string, string> = {
  not_configured: "Online payment not configured",
  pending: "Payment pending",
  paid: "Paid",
  failed: "Payment failed",
  refunded: "Refunded",
};

export const INSPECTION_STATUS_LABELS: Record<string, string> = {
  pass: "Pass",
  attention: "Attention",
  fail: "Fail",
  not_checked: "Not checked",
};

export const INSPECTION_STATUS_STYLES: Record<string, string> = {
  pass: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  attention: "bg-amber-50 text-amber-800 ring-amber-200",
  fail: "bg-rose-50 text-rose-700 ring-rose-200",
  not_checked: "bg-slate-100 text-slate-600 ring-slate-200",
};

export const RISK_LABELS: Record<string, string> = {
  low: "Low risk",
  medium: "Medium risk",
  high: "High risk",
  unknown: "Not assessed",
};

export const RISK_STYLES: Record<string, string> = {
  low: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  medium: "bg-amber-50 text-amber-800 ring-amber-200",
  high: "bg-rose-50 text-rose-700 ring-rose-200",
  unknown: "bg-slate-100 text-slate-600 ring-slate-200",
};

export const DOCUMENT_STATUS_LABELS: Record<string, string> = {
  pending: "Pending review",
  submitted: "Submitted",
  verified: "Reviewed — appears consistent",
  attention: "Needs clarification",
  unavailable: "Not provided",
};

export const REPORT_STATUS_LABELS: Record<string, string> = {
  draft: "Draft",
  submitted: "Submitted for review",
  approved: "Approved",
  rejected: "Changes requested",
};

export const DOCUMENT_TYPES = [
  { value: "rc", label: "Registration Certificate (RC)" },
  { value: "insurance", label: "Insurance policy" },
  { value: "puc", label: "Pollution Under Control (PUC)" },
  { value: "service_history", label: "Service history / bills" },
  { value: "loan_noc", label: "Hypothecation / loan NOC" },
  { value: "seller_id", label: "Seller ID proof" },
  { value: "form_29_30", label: "Form 29 / 30 (transfer)" },
  { value: "other", label: "Other document" },
] as const;

export const INSPECTION_TYPES = [
  { value: "seller_location", label: "At the seller's location" },
  { value: "home_visit", label: "Home / street visit in Belagavi" },
  { value: "workshop", label: "Partner workshop bay" },
] as const;

export const TIME_SLOTS = [
  "09:00 – 11:00",
  "11:00 – 13:00",
  "14:00 – 16:00",
  "16:00 – 18:00",
] as const;

export const FUEL_TYPES = ["Petrol", "Diesel", "CNG", "Hybrid", "Electric"] as const;
export const TRANSMISSIONS = ["Manual", "Automatic", "AMT", "CVT"] as const;
export const SERVICE_HISTORY_OPTIONS = [
  { value: "full", label: "Full authorised service history" },
  { value: "partial", label: "Partial service records" },
  { value: "none", label: "No records available" },
  { value: "unknown", label: "Unknown / seller unsure" },
] as const;
export const CONDITIONS = ["Excellent", "Good", "Average", "Below average"] as const;
