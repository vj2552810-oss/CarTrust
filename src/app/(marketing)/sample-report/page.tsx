import type { Metadata } from "next";
import Link from "next/link";

import { CtaBand } from "@/components/site/cta-band";
import { Alert, Badge, PageHeader, RiskBadge } from "@/components/ui";
import { INSPECTION_LIMITATIONS } from "@/lib/checklist";
import { formatInr } from "@/lib/format";

export const metadata: Metadata = {
  title: "Sample inspection report",
  description:
    "See exactly what a CarTrust used-car inspection report contains: vehicle details, checklist results, risk flags, document status, repair estimates, price and maintenance ranges and buyer guidance.",
  alternates: { canonical: "/sample-report" },
};

const checklistPreview = [
  { code: "EXT-03", label: "Right side panels, doors and sills", status: "pass", note: "No dents or repaint texture observed." },
  { code: "EXT-04", label: "Rear left door and sill", status: "attention", note: "Refinish with slight orange-peel texture. Panel gaps even.", photo: true },
  { code: "INT-01", label: "Seat frames and upholstery", status: "pass", note: "Wear consistent with 62,400 km." },
  { code: "TYR-01", label: "Front tyre tread depth", status: "attention", note: "Approximately 2.5 mm — replacement likely within 3 months.", photo: true },
  { code: "ENG-03", label: "Visible oil or coolant leaks", status: "pass", note: "No active leaks at the valve cover or block." },
  { code: "MEC-01", label: "Suspension and shock absorbers", status: "attention", note: "Minor oil film on front right shock body. Monitor.", photo: true },
  { code: "ELE-01", label: "Dashboard warning lights", status: "pass", note: "No persistent warning lights after start." },
  { code: "DRV-01", label: "Test drive permitted", status: "pass", note: "Permitted by the seller for 3 km on the service road." },
  { code: "DOC-04", label: "Hypothecation / loan NOC", status: "not_checked", note: "Seller states no active loan. No NOC available for review." },
];

export default function SampleReportPage() {
  return (
    <>
      <PageHeader
        eyebrow="Sample report"
        title="This is what a CarTrust report looks like"
        description="A demonstration of the structure, depth and honesty of our reports. Every number that is an estimate is labelled as one, and every unknown is stated."
      >
        <div className="max-w-2xl">
          <Alert tone="warning" title="Demonstration only">
            This page is a sample with fictional vehicle and inspection data. It is not a real inspection, a real customer
            record or a verification result. Real reports are generated only after a completed on-site inspection and quality
            review.
          </Alert>
        </div>
      </PageHeader>

      <div className="container-page grid gap-8 py-12 lg:grid-cols-[1fr_320px]">
        <article className="card overflow-hidden">
          <header className="border-b border-slate-200 bg-navy-950 p-6 text-white sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold tracking-[0.16em] text-brand-300 uppercase">Vehicle condition report</p>
                <h2 className="mt-2 text-2xl font-semibold text-white">2019 Maruti Suzuki Swift VDI</h2>
                <p className="mt-2 text-sm text-slate-300">
                  KA09AB4821 · Diesel · Manual · 62,400 km · Belagavi
                </p>
              </div>
              <div className="text-right">
                <Badge tone="navy">Demo report</Badge>
                <p className="mt-2 text-xs text-slate-400">Report CT-2026-0001 · Version 1</p>
                <p className="text-xs text-slate-400">Inspection date: sample data</p>
              </div>
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <RiskBadge level="medium" />
              <span className="text-xs text-slate-300">77 items recorded · 71 Pass · 6 Attention · 0 Fail · 3 Not checked</span>
            </div>
          </header>

          <div className="space-y-8 p-6 sm:p-8">
            <section>
              <h3 className="text-lg font-semibold">Vehicle & inspection details</h3>
              <dl className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {[
                  ["Make / model", "Maruti Suzuki Swift VDI"],
                  ["Manufacturing year", "2019"],
                  ["Registration", "KA09AB4821"],
                  ["Fuel / transmission", "Diesel / Manual"],
                  ["Odometer (as displayed)", "62,400 km"],
                  ["Inspection city", "Belagavi, Karnataka"],
                  ["Inspector", "Field inspector (demo)"],
                  ["Package", "Comprehensive"],
                  ["Seller", "Owner (demo record)"],
                ].map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-xs tracking-wide text-slate-500 uppercase">{label}</dt>
                    <dd className="mt-1 text-sm font-medium text-navy-950">{value}</dd>
                  </div>
                ))}
              </dl>
            </section>

            <section>
              <h3 className="text-lg font-semibold">Checklist extract</h3>
              <p className="mt-1 text-sm text-slate-600">
                A real report lists every item across all eight categories with notes and evidence. This extract shows the
                format.
              </p>
              <div className="mt-4 overflow-x-auto">
                <table className="table-base min-w-[640px]">
                  <thead>
                    <tr>
                      <th scope="col">Code</th>
                      <th scope="col">Item</th>
                      <th scope="col">Result</th>
                      <th scope="col">Observation</th>
                    </tr>
                  </thead>
                  <tbody>
                    {checklistPreview.map((row) => (
                      <tr key={row.code}>
                        <td className="font-mono text-xs text-slate-500">{row.code}</td>
                        <td className="font-medium text-navy-950">{row.label}</td>
                        <td>
                          <Badge
                            tone={
                              row.status === "pass" ? "green" : row.status === "attention" ? "amber" : row.status === "fail" ? "rose" : "slate"
                            }
                          >
                            {row.status.replace("_", " ")}
                          </Badge>
                        </td>
                        <td className="text-slate-600">
                          {row.note}
                          {row.photo ? <span className="ml-1 text-xs text-brand-600">(photo attached)</span> : null}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
                <h3 className="text-sm font-semibold text-amber-900">Risk flags</h3>
                <ul className="mt-2 space-y-1.5 text-sm text-amber-900">
                  <li>• Refinished rear left door (cosmetic).</li>
                  <li>• Front tyres near replacement — near-term spend.</li>
                  <li>• Partial service history limits odometer confidence.</li>
                  <li>• Loan NOC not available — verify before transfer.</li>
                </ul>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                <h3 className="text-sm font-semibold text-navy-950">Document status</h3>
                <ul className="mt-2 space-y-1.5 text-sm text-slate-700">
                  <li>RC — reviewed, numbers matched</li>
                  <li>Insurance — expires in 40 days</li>
                  <li>PUC — valid</li>
                  <li>Loan NOC — not provided</li>
                  <li>Service records — partial (2 invoices)</li>
                </ul>
              </div>
            </section>

            <section>
              <h3 className="text-lg font-semibold">Estimated repair items</h3>
              <p className="mt-1 text-xs text-slate-500">
                Estimates only — based on typical independent garage rates in Belagavi. Not a quote from any workshop.
              </p>
              <div className="mt-3 overflow-x-auto">
                <table className="table-base min-w-[520px]">
                  <thead>
                    <tr>
                      <th scope="col">Item</th>
                      <th scope="col">Severity</th>
                      <th scope="col">Estimated range</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>Front tyre pair replacement</td>
                      <td>Attention</td>
                      <td>{formatInr(11000)} – {formatInr(16000)}</td>
                    </tr>
                    <tr>
                      <td>Rear left door refinish blend</td>
                      <td>Attention</td>
                      <td>{formatInr(3500)} – {formatInr(6000)}</td>
                    </tr>
                    <tr>
                      <td>Shock absorber monitoring / replacement</td>
                      <td>Attention</td>
                      <td>{formatInr(0)} – {formatInr(9000)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>

            <section className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 p-5">
                <h3 className="text-sm font-semibold text-navy-950">Indicative price range</h3>
                <p className="mt-2 text-2xl font-semibold text-navy-950">
                  {formatInr(495000)} – {formatInr(555000)}
                </p>
                <p className="mt-1 text-xs text-slate-500">Confidence: Moderate · generated on sample date</p>
                <p className="mt-3 text-xs leading-relaxed text-slate-600">
                  Source: CarTrust indicative depreciation model with age, kilometres, condition and Belagavi location factors,
                  plus a directional comparable listings scan. Not an appraisal; no guaranteed value.
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 p-5">
                <h3 className="text-sm font-semibold text-navy-950">Maintenance estimate</h3>
                <p className="mt-2 text-2xl font-semibold text-navy-950">
                  {formatInr(14500)} – {formatInr(24000)}
                </p>
                <p className="mt-1 text-xs text-slate-500">Next 12 months · 36 months: {formatInr(52000)} – {formatInr(86000)}</p>
                <p className="mt-3 text-xs leading-relaxed text-slate-600">
                  Assumes 12,000 km/year of city use, independent garage rates, partial service history and the findings above.
                  Excludes accident repair, insurance and fuel.
                </p>
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
              <h3 className="text-sm font-semibold text-navy-950">Buyer guidance</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-700">
                Proceed only if the seller discounts for tyre replacement and the refinished door. Ask for the remaining service
                invoices and confirm the insurance renewal before transfer. This is a visual assessment — budget for a workshop
                ECU scan if you are risk-averse.
              </p>
            </section>

            <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
              <h3 className="text-sm font-semibold text-amber-900">Limitations</h3>
              <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-amber-900">
                {INSPECTION_LIMITATIONS.map((limitation) => (
                  <li key={limitation}>• {limitation}</li>
                ))}
              </ul>
            </section>
          </div>
        </article>

        <aside className="space-y-5">
          <div className="card p-5">
            <h2 className="text-base font-semibold">What is verified vs estimated</h2>
            <div className="mt-3 space-y-3 text-sm">
              <div>
                <Badge tone="green">Verified observation</Badge>
                <p className="mt-1 text-slate-600">What the inspector saw, photographed and recorded on site.</p>
              </div>
              <div>
                <Badge tone="amber">Estimate</Badge>
                <p className="mt-1 text-slate-600">
                  Price range, repair costs and maintenance figures — modelled, with assumptions printed.
                </p>
              </div>
              <div>
                <Badge tone="slate">Unknown / unavailable</Badge>
                <p className="mt-1 text-slate-600">
                  History data, loan status and anything the seller did not provide. Shown as unavailable, never guessed.
                </p>
              </div>
            </div>
          </div>
          <div className="card p-5">
            <h2 className="text-base font-semibold">Get your own report</h2>
            <p className="mt-2 text-sm text-slate-600">
              Book a physical inspection in Belagavi and receive a full report with every checklist item, photo evidence and
              document status.
            </p>
            <Link href="/register" className="btn-primary mt-4 w-full">Book an inspection</Link>
            <Link href="/pricing" className="btn-secondary mt-2 w-full">Compare packages</Link>
          </div>
        </aside>
      </div>

      <CtaBand primaryLabel="Book your inspection" />
    </>
  );
}
