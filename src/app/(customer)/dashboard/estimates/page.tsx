import type { Metadata } from "next";
import { ActionForm, SelectField, TextField } from "@/components/forms/action-form";
import { Alert, Badge, SectionHeading } from "@/components/ui";
import { saveMaintenanceEstimateAction, savePriceEstimateAction } from "@/app/(customer)/dashboard/actions";
import { requireUser } from "@/lib/auth";
import { db } from "@/db";
import { maintenanceEstimates, priceEstimates } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { formatInr } from "@/lib/format";
import { CONDITIONS, SERVICE_HISTORY_OPTIONS } from "@/lib/status";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Price & maintenance estimates",
  description: "Generate indicative price ranges and maintenance cost estimates with clear assumptions.",
};

export default async function EstimatesPage() {
  const user = await requireUser("/dashboard/estimates");
  const [prices, maintenance] = await Promise.all([
    db.select().from(priceEstimates).where(eq(priceEstimates.userId, user.id)).orderBy(desc(priceEstimates.createdAt)).limit(5),
    db
      .select()
      .from(maintenanceEstimates)
      .where(eq(maintenanceEstimates.userId, user.id))
      .orderBy(desc(maintenanceEstimates.createdAt))
      .limit(5),
  ]);

  return (
    <div className="space-y-8">
      <div>
        <p className="eyebrow">Estimates</p>
        <h1 className="mt-1 text-2xl font-semibold">Price evaluation & maintenance cost</h1>
        <p className="mt-1 max-w-3xl text-sm text-slate-600">
          Both tools are transparent models, not appraisals or quotes. Each result stores the sources, assumptions and
          confidence so you can see exactly how the number was produced.
        </p>
      </div>

      <Alert tone="warning" title="These are estimates, not guarantees">
        CarTrust does not promise an exact resale value or a guaranteed maintenance bill. Actual outcomes depend on the
        specific car, its history and the garage you choose.
      </Alert>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-6">
          <SectionHeading eyebrow="Price evaluation" title="Indicative price range" />
          <div className="mt-5">
            <ActionForm action={savePriceEstimateAction} submitLabel="Generate price range" pendingLabel="Calculating…" resetOnSuccess>
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField name="make" label="Make" required placeholder="Maruti Suzuki" />
                <TextField name="model" label="Model" required placeholder="Swift" />
                <TextField name="variant" label="Variant" placeholder="VDI" />
                <TextField name="year" label="Manufacturing year" type="number" min={1990} required placeholder="2019" inputMode="numeric" />
                <TextField name="kilometres" label="Kilometres" type="number" min={0} required placeholder="62400" inputMode="numeric" />
                <TextField name="city" label="City" required defaultValue="Belagavi" />
                <SelectField
                  name="condition"
                  label="Condition"
                  required
                  defaultValue="Good"
                  options={CONDITIONS.map((condition) => ({ value: condition, label: condition }))}
                />
                <TextField name="askingPriceInr" label="Seller asking price (₹)" type="number" min={0} placeholder="525000" inputMode="numeric" />
              </div>
            </ActionForm>
          </div>
        </section>

        <section className="card p-6">
          <SectionHeading eyebrow="Maintenance estimator" title="Likely 12 & 36-month spend" />
          <div className="mt-5">
            <ActionForm action={saveMaintenanceEstimateAction} submitLabel="Generate maintenance estimate" pendingLabel="Calculating…" resetOnSuccess>
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField name="make" label="Make (optional)" placeholder="Honda" />
                <TextField name="year" label="Manufacturing year" type="number" min={1990} required placeholder="2018" inputMode="numeric" />
                <TextField name="kilometres" label="Kilometres" type="number" min={0} required placeholder="88000" inputMode="numeric" />
                <SelectField
                  name="serviceHistory"
                  label="Service history"
                  required
                  options={SERVICE_HISTORY_OPTIONS.map((option) => ({ value: option.value, label: option.label }))}
                />
              </div>
            </ActionForm>
          </div>
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-6">
          <SectionHeading eyebrow="Saved" title="Price evaluations" />
          {prices.length === 0 ? (
            <p className="mt-4 text-sm text-slate-600">No price evaluations saved yet.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {prices.map((estimate) => (
                <li key={estimate.id} className="rounded-xl border border-slate-200 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-navy-950">
                        {estimate.year} {estimate.make} {estimate.model}
                      </p>
                      <p className="text-xs text-slate-500">
                        {(estimate.kilometres ?? 0).toLocaleString("en-IN")} km · {estimate.city} · {estimate.condition}
                      </p>
                    </div>
                    <Badge tone="blue">{estimate.confidence}</Badge>
                  </div>
                  <p className="mt-2 text-sm font-semibold text-navy-950">
                    {formatInr(estimate.estimatedMinInr)} – {formatInr(estimate.estimatedMaxInr)}
                  </p>
                  <details className="mt-2">
                    <summary className="cursor-pointer text-xs font-semibold text-brand-600">Assumptions & sources</summary>
                    <ul className="mt-2 space-y-1 text-[11px] leading-relaxed text-slate-600">
                      {estimate.assumptions.map((assumption) => (
                        <li key={assumption}>• {assumption}</li>
                      ))}
                      {estimate.sources.map((source) => (
                        <li key={source.label}>
                          <strong>{source.label}:</strong> {source.detail}
                        </li>
                      ))}
                    </ul>
                  </details>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card p-6">
          <SectionHeading eyebrow="Saved" title="Maintenance estimates" />
          {maintenance.length === 0 ? (
            <p className="mt-4 text-sm text-slate-600">No maintenance estimates saved yet.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {maintenance.map((estimate) => (
                <li key={estimate.id} className="rounded-xl border border-slate-200 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-navy-950">Year {estimate.year}</p>
                      <p className="text-xs text-slate-500">
                        {estimate.kilometres.toLocaleString("en-IN")} km · {estimate.serviceHistory} service history
                      </p>
                    </div>
                    <Badge tone="amber">Estimate</Badge>
                  </div>
                  <p className="mt-2 text-sm font-semibold text-navy-950">
                    12 mo: {formatInr(estimate.yearOneMinInr)} – {formatInr(estimate.yearOneMaxInr)}
                  </p>
                  <p className="text-xs text-slate-500">
                    36 mo: {formatInr(estimate.threeYearMinInr)} – {formatInr(estimate.threeYearMaxInr)}
                  </p>
                  <details className="mt-2">
                    <summary className="cursor-pointer text-xs font-semibold text-brand-600">Findings & assumptions</summary>
                    <ul className="mt-2 space-y-1 text-[11px] leading-relaxed text-slate-600">
                      {[...estimate.findings, ...estimate.assumptions].map((line) => (
                        <li key={line}>• {line}</li>
                      ))}
                    </ul>
                  </details>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
