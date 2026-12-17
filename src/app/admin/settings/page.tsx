import type { Metadata } from "next";
import { ActionForm, CheckboxField, TextField } from "@/components/forms/action-form";
import { Alert, Badge, PageHeader, SectionHeading } from "@/components/ui";
import { updateSettingsAction } from "@/app/admin/actions";
import { db } from "@/db";
import { settings } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";
import {
  emailIntegrationStatus,
  historyIntegrationStatus,
  paymentIntegrationStatus,
  whatsAppIntegrationStatus,
} from "@/lib/email";
import { formatDateTime } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Settings & integrations",
  description: "Operational settings and integration readiness for CarTrust.",
};

type BusinessSettings = { supportEmail?: string; supportPhone?: string; address?: string; hours?: string };
type InspectionSettings = { radiusKm?: number; maxJobsPerInspectorPerDay?: number; reportSlaHours?: number };
type FeatureSettings = {
  allowNewRegistrations?: boolean;
  onlinePaymentsEnabled?: boolean;
  whatsappEnabled?: boolean;
  emailEnabled?: boolean;
  historyProviderConfigured?: boolean;
};

export default async function AdminSettingsPage() {
  await requireAdmin("/admin/settings");

  const rows = await db.select().from(settings);
  const business = (rows.find((row) => row.key === "business")?.value ?? {}) as BusinessSettings;
  const inspection = (rows.find((row) => row.key === "inspection")?.value ?? {}) as InspectionSettings;
  const features = (rows.find((row) => row.key === "features")?.value ?? {}) as FeatureSettings;

  const integrations = [
    { title: "Email delivery", status: emailIntegrationStatus() },
    { title: "WhatsApp notifications", status: whatsAppIntegrationStatus() },
    { title: "Online payments", status: paymentIntegrationStatus() },
    { title: "Vehicle history provider", status: historyIntegrationStatus() },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Admin"
        title="Settings and integrations"
        description="Operational rules and the readiness of each external integration. Missing credentials are shown as a setup state — never simulated."
      />
      <div className="container-page grid gap-6 py-8 lg:grid-cols-2">
        <div className="space-y-6">
          <section className="card p-6">
            <SectionHeading eyebrow="Business" title="Public contact details" />
            <div className="mt-4">
              <ActionForm action={updateSettingsAction} submitLabel="Save business details" pendingLabel="Saving…">
                <input type="hidden" name="key" value="business" />
                <TextField name="supportEmail" label="Support email" defaultValue={business.supportEmail ?? ""} />
                <TextField name="supportPhone" label="Support phone" defaultValue={business.supportPhone ?? ""} />
                <TextField name="address" label="Office address" defaultValue={business.address ?? ""} />
                <TextField name="hours" label="Service hours" defaultValue={business.hours ?? ""} />
              </ActionForm>
            </div>
          </section>

          <section className="card p-6">
            <SectionHeading eyebrow="Operations" title="Inspection rules" />
            <div className="mt-4">
              <ActionForm action={updateSettingsAction} submitLabel="Save inspection rules" pendingLabel="Saving…">
                <input type="hidden" name="key" value="inspection" />
                <div className="grid gap-4 sm:grid-cols-3">
                  <TextField name="radiusKm" label="Radius (km)" type="number" defaultValue={inspection.radiusKm ?? 25} />
                  <TextField
                    name="maxJobsPerInspectorPerDay"
                    label="Jobs / inspector / day"
                    type="number"
                    defaultValue={inspection.maxJobsPerInspectorPerDay ?? 4}
                  />
                  <TextField name="reportSlaHours" label="Report SLA (h)" type="number" defaultValue={inspection.reportSlaHours ?? 24} />
                </div>
              </ActionForm>
            </div>
          </section>
        </div>

        <div className="space-y-6">
          <section className="card p-6">
            <SectionHeading eyebrow="Feature flags" title="Platform switches" />
            <div className="mt-4">
              <ActionForm action={updateSettingsAction} submitLabel="Save feature flags" pendingLabel="Saving…">
                <input type="hidden" name="key" value="features" />
                <div className="space-y-3">
                  <CheckboxField
                    name="allowNewRegistrations"
                    defaultChecked={features.allowNewRegistrations ?? true}
                    label="Allow new customer self-registration"
                  />
                  <CheckboxField
                    name="onlinePaymentsEnabled"
                    defaultChecked={features.onlinePaymentsEnabled ?? false}
                    label="Show online payment option (requires provider keys)"
                  />
                  <CheckboxField
                    name="emailEnabled"
                    defaultChecked={features.emailEnabled ?? false}
                    label="Email notifications enabled (requires provider keys)"
                  />
                  <CheckboxField
                    name="whatsappEnabled"
                    defaultChecked={features.whatsappEnabled ?? false}
                    label="WhatsApp notifications enabled (requires provider keys)"
                  />
                  <CheckboxField
                    name="historyProviderConfigured"
                    defaultChecked={features.historyProviderConfigured ?? false}
                    label="Authorised vehicle-history provider connected"
                  />
                </div>
              </ActionForm>
            </div>
          </section>

          <section className="card p-6">
            <SectionHeading eyebrow="Integrations" title="Setup status" />
            <div className="mt-4 space-y-3">
              {integrations.map((integration) => (
                <div key={integration.title} className="rounded-xl border border-slate-200 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold text-navy-950">{integration.title}</p>
                    <Badge tone={integration.status.configured ? "green" : "amber"}>
                      {integration.status.configured ? "Configured" : "Not configured"}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">{integration.status.note}</p>
                  {!integration.status.configured ? (
                    <p className="mt-1 font-mono text-[11px] text-slate-500">
                      Missing: {integration.status.missingKeys.join(", ")}
                    </p>
                  ) : null}
                </div>
              ))}
            </div>
          </section>

          <section className="card p-6">
            <SectionHeading eyebrow="Records" title="Stored settings" />
            <ul className="mt-3 space-y-2 text-xs text-slate-600">
              {rows.map((row) => (
                <li key={row.key} className="flex items-center justify-between gap-2">
                  <span className="font-medium text-navy-950">{row.key}</span>
                  <span>updated {formatDateTime(row.updatedAt)}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </>
  );
}
