import type { Metadata } from "next";
import { ActionForm, SelectField, TextAreaField, TextField } from "@/components/forms/action-form";
import { Alert, Badge, PageHeader, SectionHeading } from "@/components/ui";
import { savePackageAction, togglePackageActiveAction, toggleServiceAreaAction } from "@/app/admin/actions";
import { db } from "@/db";
import { pricingPackages, serviceAreas } from "@/db/schema";
import { asc } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";
import { formatInr } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Services & pricing",
  description: "Manage inspection packages, pricing and service areas.",
};

export default async function AdminServicesPage() {
  await requireAdmin("/admin/services");
  const [packages, areas] = await Promise.all([
    db.select().from(pricingPackages).orderBy(asc(pricingPackages.sortOrder)),
    db.select().from(serviceAreas).orderBy(asc(serviceAreas.city)),
  ]);

  return (
    <>
      <PageHeader
        eyebrow="Admin"
        title="Services, pricing and coverage"
        description="Update package pricing and inclusions, and control which cities are live. Public pricing pages read directly from these records."
      />
      <div className="container-page space-y-6 py-8">
        <Alert tone="info" title="Pricing changes are public immediately">
          The marketing pricing page and the booking flow both read from this table. Keep inclusions accurate — customers rely on
          them to choose a package.
        </Alert>

        <div className="grid gap-5 lg:grid-cols-3">
          {packages.map((pkg) => (
            <section key={pkg.id} className={`card p-5 ${pkg.isActive ? "" : "opacity-70"}`}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold">{pkg.name}</h2>
                  <p className="text-xs text-slate-500">{pkg.slug}</p>
                </div>
                <Badge tone={pkg.isActive ? "green" : "slate"}>{pkg.isActive ? "Live" : "Hidden"}</Badge>
              </div>
              <p className="mt-2 text-xl font-semibold text-navy-950">{formatInr(pkg.priceInr)}</p>
              <p className="text-xs text-slate-500">
                {pkg.checksCount} checks · {pkg.turnaroundHours}h report
              </p>
              <form action={togglePackageActiveAction} className="mt-3">
                <input type="hidden" name="packageId" value={pkg.id} />
                <button type="submit" className="btn-secondary btn-sm w-full">
                  {pkg.isActive ? "Hide from pricing" : "Show on pricing"}
                </button>
              </form>

              <div className="mt-4 border-t border-slate-200 pt-4">
                <ActionForm action={savePackageAction} submitLabel="Save package" pendingLabel="Saving…" resetOnSuccess={false}>
                  <input type="hidden" name="slug" value={pkg.slug} />
                  <TextField name="name" label="Name" required defaultValue={pkg.name} />
                  <TextField name="tagline" label="Tagline" defaultValue={pkg.tagline ?? ""} />
                  <div className="grid grid-cols-2 gap-3">
                    <TextField name="priceInr" label="Price (₹)" type="number" required defaultValue={pkg.priceInr} />
                    <TextField name="checksCount" label="Checks" type="number" required defaultValue={pkg.checksCount} />
                  </div>
                  <TextField name="turnaroundHours" label="Turnaround (h)" type="number" required defaultValue={pkg.turnaroundHours} />
                  <TextAreaField name="description" label="Description" rows={2} defaultValue={pkg.description ?? ""} />
                  <TextAreaField
                    name="features"
                    label="Features (one per line)"
                    rows={4}
                    defaultValue={(pkg.features ?? []).join("\n")}
                  />
                  <div className="space-y-2 text-xs text-slate-700">
                    <label className="flex items-center gap-2">
                      <input type="checkbox" name="includesHistory" defaultChecked={pkg.includesHistory} /> History check included
                    </label>
                    <label className="flex items-center gap-2">
                      <input type="checkbox" name="includesTestDrive" defaultChecked={pkg.includesTestDrive} /> Test drive included
                    </label>
                    <label className="flex items-center gap-2">
                      <input type="checkbox" name="includesDocumentReview" defaultChecked={pkg.includesDocumentReview} /> Document review
                    </label>
                  </div>
                  <TextField name="sortOrder" label="Sort order" type="number" defaultValue={pkg.sortOrder} />
                </ActionForm>
              </div>
            </section>
          ))}
        </div>

        <section className="card p-6">
          <SectionHeading eyebrow="Coverage" title="Service areas" />
          <div className="mt-4 overflow-x-auto">
            <table className="table-base min-w-[620px]">
              <thead>
                <tr>
                  <th scope="col">City</th>
                  <th scope="col">State</th>
                  <th scope="col">Pincode prefix</th>
                  <th scope="col">Travel surcharge</th>
                  <th scope="col">Status</th>
                  <th scope="col">Action</th>
                </tr>
              </thead>
              <tbody>
                {areas.map((area) => (
                  <tr key={area.id}>
                    <td className="font-medium text-navy-950">{area.city}</td>
                    <td>{area.state}</td>
                    <td>{area.pincodePrefixes ?? "—"}</td>
                    <td>{formatInr(area.travelSurchargeInr)}</td>
                    <td>
                      <Badge tone={area.isActive ? "green" : "slate"}>{area.isActive ? "Live" : "Coming soon"}</Badge>
                    </td>
                    <td>
                      <form action={toggleServiceAreaAction}>
                        <input type="hidden" name="areaId" value={area.id} />
                        <button type="submit" className="btn-secondary btn-sm">
                          {area.isActive ? "Disable" : "Enable"}
                        </button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-slate-500">
            Only active areas can be selected during booking. New cities should be enabled deliberately, with travel surcharge
            reviewed first.
          </p>
        </section>

        <section className="card p-6">
          <SectionHeading eyebrow="New package" title="Create a package" />
          <div className="mt-4">
            <ActionForm action={savePackageAction} submitLabel="Create package" pendingLabel="Creating…">
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField name="slug" label="Slug" required placeholder="workshop-inspection" />
                <TextField name="name" label="Name" required placeholder="Workshop Inspection" />
                <TextField name="tagline" label="Tagline" placeholder="Deeper mechanical review" />
                <TextField name="priceInr" label="Price (₹)" type="number" required placeholder="4999" />
                <TextField name="checksCount" label="Checks" type="number" required placeholder="160" />
                <TextField name="turnaroundHours" label="Turnaround (h)" type="number" required placeholder="24" />
              </div>
              <TextAreaField name="description" label="Description" rows={2} />
              <TextAreaField name="features" label="Features (one per line)" rows={3} />
              <TextField name="sortOrder" label="Sort order" type="number" defaultValue={4} />
              <SelectField
                name="includesHistory"
                label="History check included"
                options={[{ value: "on", label: "Yes" }]}
                placeholder="No"
              />
            </ActionForm>
          </div>
        </section>
      </div>
    </>
  );
}
