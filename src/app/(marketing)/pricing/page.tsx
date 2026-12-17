import type { Metadata } from "next";
import Link from "next/link";
import { asc, eq } from "drizzle-orm";

import { CtaBand } from "@/components/site/cta-band";
import { Alert, Badge, PageHeader } from "@/components/ui";
import { db } from "@/db";
import { pricingPackages } from "@/db/schema";
import { paymentIntegrationStatus } from "@/lib/email";
import { formatInr } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Inspection packages and pricing",
  description:
    "CarTrust inspection packages in Belagavi: Essential ₹999, Comprehensive ₹1,999 and Premium ₹3,499. Clear inclusions, stated exclusions and no hidden add-ons.",
  alternates: { canonical: "/pricing" },
};

const comparison = [
  { label: "Exterior, interior, tyres, engine bay", values: ["Yes", "Yes", "Yes"] },
  { label: "Electricals and dashboard warning lights", values: ["Basic", "Full", "Full"] },
  { label: "Test-drive observations (where lawful)", values: ["No", "Yes", "Yes"] },
  { label: "Document consistency review", values: ["Yes", "Yes", "Yes"] },
  { label: "Photo evidence for key findings", values: ["Yes", "Yes", "Yes"] },
  { label: "Indicative price range with assumptions", values: ["Summary", "Full", "Full"] },
  { label: "12 / 36-month maintenance estimate", values: ["Summary", "Full", "Full"] },
  { label: "Vehicle history (authorised provider, with consent)", values: ["On request", "Included", "Included"] },
  { label: "Quality review before delivery", values: ["Yes", "Yes", "Yes"] },
  { label: "Buyer consultation call", values: ["No", "No", "Yes"] },
  { label: "RTO transfer guidance", values: ["No", "No", "Yes"] },
  { label: "Report turnaround", values: ["48 hours", "24 hours", "12 hours"] },
];

export default async function PricingPage() {
  const payment = paymentIntegrationStatus();
  let packages: (typeof pricingPackages.$inferSelect)[] = [];
  let dataWarning = false;
  try {
    packages = await db
      .select()
      .from(pricingPackages)
      .where(eq(pricingPackages.isActive, true))
      .orderBy(asc(pricingPackages.sortOrder));
  } catch (error) {
    dataWarning = true;
    console.error("[cartrust] pricing query failed", error);
  }

  return (
    <>
      <PageHeader
        eyebrow="Pricing"
        title="Simple packages for a complicated decision"
        description="All prices are inclusive of the on-site inspection in Belagavi, photo evidence and the PDF report. Estimates and history data are always labelled with their source and limits."
      />

      <section className="container-page py-12">
        {dataWarning ? (
          <div className="mb-6">
            <Alert tone="warning" title="Pricing data unavailable">
              We could not load packages from the database. Check <code>DATABASE_URL</code> and run{" "}
              <code>npx drizzle-kit push</code>. Contact the Belagavi team for current pricing.
            </Alert>
          </div>
        ) : null}
        <div className="grid gap-5 lg:grid-cols-3">
          {packages.map((pkg) => (
            <div
              key={pkg.id}
              className={`card flex flex-col p-6 ${
                pkg.slug === "comprehensive" ? "border-brand-300 ring-1 ring-brand-200" : ""
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold">{pkg.name}</h2>
                  <p className="mt-1 text-sm text-slate-600">{pkg.tagline}</p>
                </div>
                {pkg.slug === "comprehensive" ? <Badge tone="blue">Most chosen</Badge> : null}
              </div>
              <p className="mt-5 text-3xl font-semibold text-navy-950">{formatInr(pkg.priceInr)}</p>
              <p className="mt-1 text-xs text-slate-500">
                {pkg.checksCount}-point checklist · report in {pkg.turnaroundHours} hours
              </p>
              <p className="mt-4 text-sm leading-relaxed text-slate-600">{pkg.description}</p>
              <ul className="mt-5 flex-1 space-y-2 text-sm text-slate-700">
                {(pkg.features ?? []).map((feature) => (
                  <li key={feature} className="flex gap-2">
                    <span aria-hidden className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" />
                    {feature}
                  </li>
                ))}
              </ul>
              <Link href="/register" className="btn-dark mt-6 w-full">
                Book {pkg.name.split(" ")[0]}
              </Link>
            </div>
          ))}
        </div>

        <div className="mt-6">
          <Alert tone={payment.configured ? "success" : "info"} title="Payment status">
            {payment.note}
          </Alert>
        </div>

        <div className="card mt-10 overflow-hidden">
          <div className="border-b border-slate-200 p-6">
            <h2 className="text-xl font-semibold">Compare inclusions</h2>
            <p className="mt-2 text-sm text-slate-600">
              A visual inspection is a condition assessment, not a mechanical diagnosis — no package changes that.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="table-base min-w-[720px]">
              <thead>
                <tr>
                  <th scope="col">Included</th>
                  {packages.map((pkg) => (
                    <th key={pkg.id} scope="col">{pkg.name.split(" ")[0]}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {comparison.map((row) => (
                  <tr key={row.label}>
                    <td className="font-medium text-navy-950">{row.label}</td>
                    {row.values.map((value, index) => (
                      <td key={index} className={value === "No" ? "text-slate-400" : "text-slate-700"}>
                        {value}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {[
            {
              title: "Cancellation & rescheduling",
              body: "Cancel or reschedule from your booking page before the inspector is dispatched. A reason is recorded and support confirms any refund manually — online refunds depend on the payment provider.",
            },
            {
              title: "Travel surcharge",
              body: "Inspections within the Belagavi 25 km radius have no surcharge. Locations outside the radius may need a travel adjustment, confirmed with you before the visit.",
            },
            {
              title: "What we do not charge for",
              body: "No charge for report re-issues within 30 days, clarification calls on a delivered report, or re-inspection of the same vehicle for items our inspector missed.",
            },
          ].map((item) => (
            <div key={item.title} className="card p-5">
              <h2 className="text-base font-semibold">{item.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      <CtaBand
        title="Not sure which package fits?"
        description="Tell us the car and how you plan to use it. For most first-time buyers the Comprehensive package is the right balance of depth and cost."
        primaryLabel="Book Comprehensive"
        secondaryLabel="Ask a question"
        secondaryHref="/contact"
      />
    </>
  );
}
