import type { Metadata } from "next";
import Link from "next/link";

import { CtaBand } from "@/components/site/cta-band";
import { PageHeader } from "@/components/ui";
import { business, demoNotice } from "@/lib/business";

export const metadata: Metadata = {
  title: "About CarTrust — used-car buyer assistance in Belagavi",
  description:
    "CarTrust is a Belagavi-based used-car inspection and buyer-assistance platform built for first-time buyers in Karnataka. Learn how we work, what we verify and what we refuse to claim.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <>
      <PageHeader
        eyebrow="About CarTrust"
        title="Built for the first-time used-car buyer in Belagavi"
        description="Most buyers in North Karnataka rely on a mechanic friend, a seller's word and a quick look around the car. CarTrust exists to make the second opinion structured, documented and honest."
      />

      <section className="container-page grid gap-10 py-14 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6">
          <div>
            <h2 className="text-2xl font-semibold">Why we started</h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-700">
              A used car is often the second-largest purchase a family in Belagavi will make. The information gap is brutal:
              sellers know the car, buyers do not. Online classifieds reward good photos, not good maintenance. And a
              five-minute look at a parking lot tells you almost nothing about what the next year of ownership will cost.
            </p>
            <p className="mt-3 text-sm leading-relaxed text-slate-700">
              We built CarTrust around one rule: separate what we can verify from what we estimate, and say clearly what we
              could not check. A report that admits its limits is more useful than one that pretends to certainty.
            </p>
          </div>

          <div>
            <h2 className="text-2xl font-semibold">How we operate</h2>
            <ul className="mt-4 space-y-3 text-sm leading-relaxed text-slate-700">
              <li>
                <strong className="text-navy-950">Local field inspectors.</strong> Inspections are completed in person in
                Belagavi by trained inspectors using a fixed checklist — not a call centre, not a photo review.
              </li>
              <li>
                <strong className="text-navy-950">Evidence, not adjectives.</strong> Attention and Fail findings need a photo
                or a note. &quot;Seems fine&quot; is not an inspection result.
              </li>
              <li>
                <strong className="text-navy-950">Quality review before delivery.</strong> A second person checks the draft
                before you receive it.
              </li>
              <li>
                <strong className="text-navy-950">Consent-first data.</strong> Vehicle history access is only requested with
                recorded consent through authorised providers.
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-2xl font-semibold">What we will not claim</h2>
            <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm leading-relaxed text-amber-900">
              <p>
                CarTrust inspections are visual and functional condition assessments. They are not mechanical diagnoses,
                warranties, guarantees of condition, certified appraisals or legal verification of ownership. We do not
                invent vehicle history, we do not scrape restricted systems, and we do not promise exact resale values.
              </p>
            </div>
          </div>
        </div>

        <aside className="space-y-5">
          <div className="card p-6">
            <h2 className="text-lg font-semibold">Launch details</h2>
            <dl className="mt-4 space-y-3 text-sm">
              {[
                ["Launch city", `${business.launchCity}, ${business.state}`],
                ["Coverage", business.coverage],
                ["Service hours", business.hours],
                ["Email", business.supportEmail],
                ["Phone", business.supportPhone],
                ["Registered office", business.address],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt className="text-xs tracking-wide text-slate-500 uppercase">{label}</dt>
                  <dd className="mt-1 font-medium text-navy-950">{value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="card p-6">
            <h2 className="text-lg font-semibold">Roles on the platform</h2>
            <ul className="mt-3 space-y-3 text-sm text-slate-700">
              <li>
                <strong className="text-navy-950">Buyers</strong> book inspections, upload documents, download reports and raise
                support tickets.
              </li>
              <li>
                <strong className="text-navy-950">Inspectors</strong> see only their assigned jobs, complete checklists and
                submit drafts.
              </li>
              <li>
                <strong className="text-navy-950">Administrators</strong> assign work, review and approve reports, manage
                packages, payments and support — with every action audit-logged.
              </li>
            </ul>
          </div>

          <div className="card border-dashed p-6">
            <h2 className="text-lg font-semibold">Demo environment</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{demoNotice}</p>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Demo accounts are listed on the sign-in page. You can explore the customer, inspector and admin workflows without
              affecting real records.
            </p>
            <Link href="/register" className="btn-primary mt-4 w-full">
              Try the booking flow
            </Link>
          </div>
        </aside>
      </section>

      <CtaBand
        title="See the process before you commit"
        description="The sample report shows exactly what you receive, including the limitations section that most reports leave out."
        primaryLabel="View sample report"
        primaryHref="/sample-report"
        secondaryLabel="Talk to our team"
        secondaryHref="/contact"
      />
    </>
  );
}
