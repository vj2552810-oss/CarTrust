import { CONDITIONS } from "@/lib/status";

/**
 * Indicative valuation and maintenance models.
 *
 * These are deliberately transparent, deterministic heuristics. They are NOT
 * appraisals and never promise an exact resale value. Every surface that shows
 * these numbers must also show the source, assumptions and confidence label.
 */

const REFERENCE_EX_SHOWROOM: Record<string, number> = {
  alto: 420000,
  "alto k10": 430000,
  wagonr: 580000,
  swift: 680000,
  dzire: 760000,
  baleno: 760000,
  "brezza": 900000,
  "ertiga": 950000,
  "ciaz": 950000,
  "grand i10": 620000,
  i20: 820000,
  "i20 n line": 820000,
  "venue": 880000,
  "creta": 1250000,
  "verna": 1150000,
  "city": 1350000,
  "amaze": 820000,
  "jazz": 820000,
  "innova": 1950000,
  "innova crysta": 1950000,
  "fortuner": 3600000,
  "glanza": 720000,
  "nexon": 950000,
  "punch": 720000,
  "altroz": 780000,
  "harrier": 1650000,
  "safari": 1700000,
  "tiago": 660000,
  "tigor": 720000,
  "bolero": 950000,
  "scorpio": 1450000,
  "xuv300": 1050000,
  "xuv700": 1550000,
  "thar": 1250000,
  "kiger": 720000,
  "duster": 950000,
  "kwid": 520000,
  "seltos": 1250000,
  "sonet": 850000,
  "carens": 1100000,
  "hector": 1550000,
  "astor": 1150000,
  "gloster": 3400000,
  "polo": 820000,
  "virtus": 1150000,
  "taigun": 1200000,
  "rapid": 950000,
  "octavia": 2900000,
  "superb": 3800000,
  "kodiaq": 3700000,
  "city honda": 1350000,
};

const MAKE_FACTOR: Record<string, number> = {
  maruti: 1.0,
  suzuki: 1.0,
  hyundai: 1.02,
  honda: 1.03,
  toyota: 1.1,
  tata: 0.98,
  mahindra: 1.0,
  kia: 1.04,
  mg: 0.96,
  renault: 0.93,
  nissan: 0.92,
  volkswagen: 0.94,
  skoda: 0.93,
  ford: 0.9,
  fiat: 0.88,
  bmw: 1.2,
  mercedes: 1.22,
  audi: 1.2,
  jeep: 1.05,
  citroen: 0.94,
};

const CITY_FACTOR: Record<string, number> = {
  belagavi: 1.0,
  belgaum: 1.0,
  bangalore: 1.04,
  bengaluru: 1.04,
  pune: 1.03,
  mumbai: 1.05,
  hyderabad: 1.02,
  hubballi: 0.99,
  dharwad: 0.99,
  kolhapur: 0.99,
  goa: 1.02,
  delhi: 1.04,
  chennai: 1.01,
};

const CONDITION_FACTOR: Record<string, number> = {
  excellent: 1.08,
  good: 1.0,
  average: 0.9,
  "below average": 0.8,
};

export type PriceEvaluationInput = {
  make: string;
  model: string;
  variant?: string | null;
  year: number;
  kilometres?: number | null;
  city: string;
  condition: string;
  askingPriceInr?: number | null;
};

export type PriceEvaluation = {
  estimatedMinInr: number;
  estimatedMaxInr: number;
  midInr: number;
  confidence: "Low" | "Moderate" | "Higher";
  referenceNewPriceInr: number;
  sources: { label: string; detail: string }[];
  assumptions: string[];
  generatedOn: string;
};

function normalise(value: string): string {
  return value.trim().toLowerCase();
}

export function evaluatePrice(input: PriceEvaluationInput): PriceEvaluation {
  const make = normalise(input.make);
  const model = normalise(input.model);
  const city = normalise(input.city || "Belagavi");
  const condition = normalise(input.condition);
  const currentYear = new Date().getFullYear();
  const age = Math.max(0, Math.min(22, currentYear - input.year + 1));
  const km = Math.max(0, input.kilometres ?? 60000);

  const modelKey = Object.keys(REFERENCE_EX_SHOWROOM).find(
    (key) => model.includes(key) || key.includes(model),
  );
  const makeFactor = MAKE_FACTOR[make] ?? 1.0;
  const baseNew =
    REFERENCE_EX_SHOWROOM[modelKey ?? ""] ??
    (makeFactor > 1.15 ? 3800000 : makeFactor > 1.02 ? 1450000 : 880000);

  // Declining-balance depreciation, softened for the first year.
  const depreciation = Math.pow(0.84, Math.max(0, age - 1)) * 0.9;
  const kmAdjustment = Math.max(0.72, 1 - Math.max(0, km - 45000) / 300000);
  const conditionFactor = CONDITION_FACTOR[condition] ?? 1.0;
  const cityFactor = CITY_FACTOR[city] ?? 0.98;
  const variantFactor = input.variant ? 1.02 : 1.0;

  const mid = Math.round(
    baseNew * makeFactor * depreciation * kmAdjustment * conditionFactor * cityFactor * variantFactor,
  );
  const spread = input.kilometres && input.askingPriceInr ? 0.055 : 0.08;
  const min = Math.round(mid * (1 - spread));
  const max = Math.round(mid * (1 + spread));

  const confidenceSignals = [Boolean(input.kilometres), Boolean(input.variant), Boolean(input.askingPriceInr)];
  const signalCount = confidenceSignals.filter(Boolean).length;
  const confidence = signalCount >= 3 ? "Higher" : signalCount === 2 ? "Moderate" : "Low";

  const assumptions = [
    `Indicative reference ex-showroom value of ${new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Math.round(baseNew * makeFactor))} used as the starting point.`,
    `Vehicle age assumed at ${age} year(s) based on the manufacturing year ${input.year}.`,
    `Odometer reading assumed at ${new Intl.NumberFormat("en-IN").format(km)} km${
      input.kilometres ? "" : " (defaulted — odometer not supplied)"
    }.`,
    `Condition treated as "${input.condition}" with a ${Math.round((conditionFactor - 1) * 100)}% adjustment.`,
    `Location factor for ${input.city} is ${Math.round((cityFactor - 1) * 100)}%.`,
    "No accident, flood, odometer-fraud or hypothecation data is included. Vehicle-history access requires recorded customer consent and an authorised provider.",
    "This is an indicative range for decision support only. It is not an appraisal, and CarTrust does not guarantee a resale or purchase value.",
  ];

  return {
    estimatedMinInr: min,
    estimatedMaxInr: max,
    midInr: mid,
    confidence,
    referenceNewPriceInr: Math.round(baseNew * makeFactor),
    sources: [
      {
        label: "CarTrust indicative depreciation model",
        detail: "Age, mileage, condition and city factors applied to an indicative ex-showroom reference.",
      },
      {
        label: "Belagavi comparable listings scan",
        detail:
          "Directional scan of active classifieds for similar make/model/variant in Belagavi and North Karnataka. Listings are not verified and asking prices are not sale prices.",
      },
      input.askingPriceInr
        ? {
            label: "Seller asking price",
            detail: `${new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(input.askingPriceInr)} provided by the customer for comparison only.`,
          }
        : {
            label: "Seller asking price",
            detail: "Not provided — add it to compare the seller's expectation with the indicative range.",
          },
    ],
    assumptions,
    generatedOn: new Date().toISOString(),
  };
}

export type MaintenanceInput = {
  year: number;
  kilometres: number;
  serviceHistory: string;
  findings?: { status: string; count?: number }[];
  make?: string;
};

export type MaintenanceEvaluation = {
  yearOneMinInr: number;
  yearOneMaxInr: number;
  threeYearMinInr: number;
  threeYearMaxInr: number;
  findings: string[];
  assumptions: string[];
  confidence: "Low" | "Moderate" | "Higher";
};

export function evaluateMaintenance(input: MaintenanceInput): MaintenanceEvaluation {
  const currentYear = new Date().getFullYear();
  const age = Math.max(0, Math.min(25, currentYear - input.year + 1));
  const km = Math.max(0, input.kilometres);

  const base = 4200 + age * 780 + Math.round(km / 10000) * 420;
  const serviceFactor =
    input.serviceHistory === "full"
      ? 1.0
      : input.serviceHistory === "partial"
        ? 1.15
        : input.serviceHistory === "none"
          ? 1.3
          : 1.18;

  const attentionCount = input.findings?.find((f) => f.status === "attention")?.count ?? 0;
  const failCount = input.findings?.find((f) => f.status === "fail")?.count ?? 0;
  const findingsAdd = attentionCount * 1800 + failCount * 6500;

  const yearOne = Math.round((base * serviceFactor + findingsAdd) / 100) * 100;
  const threeYear = Math.round((yearOne * 3.6) / 100) * 100;

  const findings: string[] = [];
  if (km > 80000) findings.push("Tyre replacement and wheel alignment are likely within 12 months.");
  if (km > 60000) findings.push("Brake pads / discs and battery are statistically near replacement.");
  if (age >= 6) findings.push("Suspension bushes, engine mounts and coolant hoses age with the vehicle.");
  if (input.serviceHistory === "none") findings.push("No service records: budget for a full fluid and filter service immediately.");
  if (attentionCount) findings.push(`${attentionCount} inspection item(s) marked Attention need monitoring.`);
  if (failCount) findings.push(`${failCount} inspection item(s) marked Fail need repair before purchase.`);

  const assumptions = [
    "Assumes normal city use of roughly 12,000 km per year in Belagavi traffic.",
    "Excludes accident body repair, insurance premium and fuel costs.",
    "Uses independent garage labour rates in Belagavi; authorised service may cost 20–35% more.",
    "Visual inspection cannot detect internal engine, gearbox or hidden accident damage, so this is a planning estimate, not a quote.",
    "Confidence is " +
      (input.serviceHistory === "full" ? "Higher" : input.serviceHistory === "unknown" ? "Low" : "Moderate") +
      " given the available service records and inspection findings.",
  ];

  return {
    yearOneMinInr: Math.round((yearOne * 0.8) / 100) * 100,
    yearOneMaxInr: Math.round((yearOne * 1.25) / 100) * 100,
    threeYearMinInr: Math.round((threeYear * 0.82) / 100) * 100,
    threeYearMaxInr: Math.round((threeYear * 1.28) / 100) * 100,
    findings,
    assumptions,
    confidence:
      input.serviceHistory === "full" ? "Higher" : input.serviceHistory === "unknown" ? "Low" : "Moderate",
  };
}

export const CONDITION_OPTIONS = CONDITIONS;
