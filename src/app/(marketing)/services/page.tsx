import type { Metadata } from "next";
import Link from "next/link";

import { CtaBand } from "@/components/site/cta-band";
import { Alert, PageHeader, SectionHeading } from "@/components/ui";
import { CHECKLIST_TEMPLATE } from "@/lib/checklist";
import { INSPECTION_LIMITATIONS } from "@/lib/checklist";

export const metadata: Metadata = {
  title: "Inspection, document review and buyer assistance services",
  description:
    "CarTrust services in Belagavi: 80–160 point physical car inspections, document verification assistance, indicative price evaluation, maintenance estimates, lawful vehicle history and buyer support.",
  alternates: { canonical: "/services" },
};

const services = [
  {
    id: "inspection",
    title: "Physical vehicle inspection",
    summary:
      "A structured, on-site assessment of the car's visible condition, completed by a trained field inspector in Belagavi.",
    included: [
      "Exterior panels, paint, glass and lamps",
      "Interior wear, controls and air-conditioning",
      "Tyres, wheels and visible brake components",
      "Engine bay, fluids, belts and cold-start behaviour",
      "Visible mechanical and underbody condition",
      "Electrical systems and dashboard warning lights",
      "Test-drive observations where lawful and permitted",
      "Photograph evidence for key findings",
    ],
    excluded: [
      "Internal engine, gearbox or differential teardown",
      "ECU diagnostics or manufacturer-level fault scans",
      "Structural measurement on a frame bench",
      "Any guarantee that no fault exists",
    ],
  },
  {
    id: "documents",
    title: "Document review assistance",
    summary:
      "A practical review of the paperwork you need to transfer ownership — and a clear note when something is missing.",
    included: [
      "Registration certificate details and number matching",
      "Insurance validity and disclosed claim information",
      "PUC validity check",
      "Hypothecation / loan NOC request guidance",
      "Form 29 / 30 transfer readiness",
      "Seller identity and authority to sell",
    ],
    excluded: [
      "Access to restricted government or Parivahan systems",
      "Legal certification of ownership",
      "Confirmation that no undisclosed loan exists",
      "Filing the transfer on your behalf",
    ],
  },
  {
    id: "pricing",
    title: "Indicative price evaluation",
    summary:
      "A range you can negotiate with — built from transparent inputs, never a promise of an exact resale value.",
    included: [
      "Make, model, variant, year and kilometres",
      "City-specific location factor (Belagavi)",
      "Condition assessment from the inspection",
      "Directional comparable listings scan",
      "Source, date, assumptions and confidence level",
    ],
    excluded: [
      "Certified appraisal or bank valuation",
      "Guaranteed purchase or resale value",
      "Adjustment for undisclosed accident history",
      "Auction or dealer trade valuation",
    ],
  },
  {
    id: "maintenance",
    title: "Maintenance cost estimate",
    summary:
      "A 12-month and 36-month planning estimate based on age, mileage, service history and what the inspector found.",
    included: [
      "Periodic service and consumables",
      "Wear items scaled by kilometres",
      "Age-related rubber, suspension and cooling items",
      "Findings marked Attention or Fail translated into likely spend",
      "Service-history confidence level",
    ],
    excluded: [
      "Accident body repair and paintwork",
      "Insurance premium, fuel, road tax and permits",
      "Manufacturer recalls or warranty claims",
      "A guaranteed quote from any specific garage",
    ],
  },
  {
    id: "history",
    title: "Vehicle history — authorised access only",
    summary:
      "A consent-first workflow designed for authorised vehicle-information providers and official services.",
    included: [
      "Recorded customer consent before any request",
      "Provider-ready request and response schema",
      "Clear 'unavailable' state when no provider is connected",
      "Limitations printed inside the report",
    ],
    excluded: [
      "Scraping restricted systems or bypassing access controls",
      "Inventing ownership, accident, loan or service history",
      "Sharing data without a lawful basis and consent",
      "Claiming verification when data was never retrieved",
    ],
  },
  {
    id: "assistance",
    title: "Buyer assistance",
    summary:
      "Practical help after the inspection: negotiation points from evidence, transfer guidance and a consultation call.",
    included: [
      "Negotiation points drawn from inspection evidence",
      "Repair-cost context for the items flagged",
      "RTO transfer and insurance guidance",
      "Consultation call with an inspection lead",
    ],
    excluded: [
      "Legal representation",
      "Payment handling or escrow",
      "Physical vehicle transport",
      "Guarantee of a successful negotiation",
    ],
  },
];

export default function ServicesPage() {
  return (
    <>
      <PageHeader
        eyebrow="Services"
        title="Inspection, verification assistance and buyer support"
        description="One package covers the inspection, document review, price evaluation and maintenance estimate. Every deliverable states what is verified, what is estimated and what remains unknown."
      />

      <section className="container-page py-12">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {services.map((service) => (
            <a
              key={service.id}
              href={`#${service.id}`}
              className="card p-5 transition-colors hover:border-brand-300"
            >
              <h2 className="text-base font-semibold">{service.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{service.summary}</p>
            </a>
          ))}
        </div>
      </section>

      <div className="container-page space-y-10 pb-16">
        {services.map((service) => (
          <section key={service.id} id={service.id} className="card scroll-mt-24 p-6 sm:p-8">
            <div className="grid gap-8 lg:grid-cols-2">
              <div>
                <h2 className="text-xl font-semibold">{service.title}</h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">{service.summary}</p>
                <h3 className="mt-6 text-sm font-semibold tracking-wide text-slate-500 uppercase">Included</h3>
                <ul className="mt-3 space-y-2 text-sm text-slate-700">
                  {service.included.map((item) => (
                    <li key={item} className="flex gap-2">
                      <span aria-hidden className="mt-0.5 text-emerald-600">✓</span>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                <h3 className="text-sm font-semibold tracking-wide text-slate-500 uppercase">
                  Not included — stated up front
                </h3>
                <ul className="mt-3 space-y-2 text-sm text-slate-700">
                  {service.excluded.map((item) => (
                    <li key={item} className="flex gap-2">
                      <span aria-hidden className="mt-0.5 text-slate-400">—</span>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
        ))}

        <section className="card p-6 sm:p-8">
          <SectionHeading
            eyebrow="Checklist"
            title="Eight categories, item by item"
            description="Every item is recorded as Pass, Attention, Fail or Not Checked, with notes and photo evidence where required."
          />
          <div className="mt-8 grid gap-5 md:grid-cols-2">
            {CHECKLIST_TEMPLATE.map((category) => (
              <div key={category.slug} className="rounded-2xl border border-slate-200 p-5">
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="text-base font-semibold">{category.name}</h3>
                  <span className="text-xs font-semibold text-slate-500">{category.items.length} items</span>
                </div>
                <p className="mt-1 text-sm text-slate-600">{category.description}</p>
                <ul className="mt-3 space-y-1.5 text-xs text-slate-600">
                  {category.items.slice(0, 4).map((item) => (
                    <li key={item.code}>
                      <span className="font-mono text-slate-400">{item.code}</span> {item.label}
                    </li>
                  ))}
                  {category.items.length > 4 ? (
                    <li className="text-slate-400">+ {category.items.length - 4} more items</li>
                  ) : null}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <Alert tone="warning" title="Inspection limitations — printed on every report">
          <ul className="mt-1 space-y-1">
            {INSPECTION_LIMITATIONS.map((limitation) => (
              <li key={limitation}>• {limitation}</li>
            ))}
          </ul>
        </Alert>

        <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-6 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-semibold">Ready to inspect a specific car?</h2>
            <p className="mt-1 text-sm text-slate-600">
              Book in under two minutes. You can add the vehicle, seller and location details in the same form.
            </p>
          </div>
          <div className="flex gap-3">
            <Link href="/pricing" className="btn-secondary">See pricing</Link>
            <Link href="/register" className="btn-primary">Book inspection</Link>
          </div>
        </div>
      </div>

      <CtaBand primaryLabel="Start a booking" />
    </>
  );
}
