import type { Metadata } from "next";
import Link from "next/link";

import { CtaBand } from "@/components/site/cta-band";
import { Alert, PageHeader } from "@/components/ui";
import { BOOKING_STATUS_DESCRIPTIONS, BOOKING_STATUS_FLOW, BOOKING_STATUS_LABELS } from "@/lib/status";

export const metadata: Metadata = {
  title: "How CarTrust inspections work",
  description:
    "From booking to approved PDF report: how CarTrust confirms, assigns and completes used-car inspections in Belagavi, with the exact booking status workflow.",
  alternates: { canonical: "/how-it-works" },
};

const steps = [
  {
    title: "Create your booking",
    body: "Enter the car's make, model, variant, year, registration, kilometres, seller details and the inspection address. Choose a package and a time slot in Belagavi. You can add photos and documents before the inspection if you already have them.",
  },
  {
    title: "Confirmation and inspector assignment",
    body: "Our operations team confirms the slot (usually within one working hour during business hours) and assigns a field inspector. The assignment is recorded with a timestamp and the inspector sees only their own jobs.",
  },
  {
    title: "On-site inspection",
    body: "The inspector completes the checklist, photographs evidence, reviews documents and records test-drive observations only where the seller permits and it is lawful. Notes are added per item — nothing is marked Pass without being looked at.",
  },
  {
    title: "Quality review",
    body: "The draft report moves to Report Under Review. A reviewer checks for consistency, evidence for attention/fail items and clarity of buyer guidance before approving it.",
  },
  {
    title: "Report delivery",
    body: "You are notified when the report is approved and can download the PDF from your booking page. The report separates verified observations from estimates and lists what remains unknown.",
  },
  {
    title: "After the report",
    body: "Raise a support ticket if something needs clarification, request a re-inspection, or ask for buyer assistance for negotiation and transfer guidance.",
  },
];

export default function HowItWorksPage() {
  return (
    <>
      <PageHeader
        eyebrow="How it works"
        title="A workflow you can follow, not a black box"
        description="Every booking moves through defined statuses. You can see exactly where your inspection is, and each status change is recorded in your booking timeline."
      />

      <section className="container-page py-14">
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {steps.map((step, index) => (
            <div key={step.title} className="card p-6">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-navy-900 text-sm font-semibold text-white">
                {index + 1}
              </span>
              <h2 className="mt-4 text-lg font-semibold">{step.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{step.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-y border-slate-200 bg-slate-50">
        <div className="container-page py-14">
          <h2 className="text-2xl font-semibold">Booking status workflow</h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600">
            Transitions are enforced on the server. A status cannot skip steps, and every change is written to the booking
            timeline with the reason and the person who made it.
          </p>
          <ol className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {BOOKING_STATUS_FLOW.map((status, index) => (
              <li key={status} className="card p-5">
                <p className="text-xs font-semibold tracking-wide text-brand-600 uppercase">Step {index + 1}</p>
                <p className="mt-2 text-base font-semibold">{BOOKING_STATUS_LABELS[status]}</p>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{BOOKING_STATUS_DESCRIPTIONS[status]}</p>
              </li>
            ))}
          </ol>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            <div className="card p-5">
              <p className="text-base font-semibold">Rescheduled</p>
              <p className="mt-2 text-sm text-slate-600">
                Moving an appointment creates a rescheduled status with the new date and a notification to you and the
                inspector.
              </p>
            </div>
            <div className="card p-5">
              <p className="text-base font-semibold">Cancelled</p>
              <p className="mt-2 text-sm text-slate-600">
                Cancellations require a reason and are logged. If a payment was recorded, the admin team handles any refund
                manually and the record is updated.
              </p>
            </div>
            <div className="card p-5">
              <p className="text-base font-semibold">Sent back for changes</p>
              <p className="mt-2 text-sm text-slate-600">
                If a reviewer finds gaps in evidence, the report returns to the inspector instead of being approved.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="container-page py-14">
        <div className="grid gap-8 lg:grid-cols-2">
          <div>
            <h2 className="text-2xl font-semibold">Who does what</h2>
            <div className="mt-5 space-y-4">
              {[
                {
                  title: "You (the buyer)",
                  body: "Provide accurate vehicle and seller details, grant consent for any history check, upload documents you have, and ask questions through support.",
                },
                {
                  title: "Field inspector",
                  body: "Completes the assigned checklist, captures evidence, records observations and submits the draft report. Inspectors cannot see unassigned jobs or approve reports.",
                },
                {
                  title: "Quality reviewer / admin",
                  body: "Assigns jobs, reviews reports, manages packages and payments, handles support tickets and approves final reports. All admin actions are audit-logged.",
                },
              ].map((role) => (
                <div key={role.title} className="card p-5">
                  <h3 className="text-base font-semibold">{role.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{role.body}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="space-y-4">
            <Alert tone="warning" title="What an inspection is not">
              It is not a mechanical diagnosis, an extended warranty, a guarantee of past accident-free history, or an exact
              valuation. Where we cannot verify something, the report says so plainly.
            </Alert>
            <Alert tone="info" title="Privacy by default">
              Photos and documents are stored privately and served only through authenticated routes. Your vehicle and
              personal information is never used for advertising.
            </Alert>
            <div className="card p-6">
              <h2 className="text-lg font-semibold">Ready when you are</h2>
              <p className="mt-2 text-sm text-slate-600">
                Bookings take about two minutes. You will need the registration number and the seller&apos;s contact details.
              </p>
              <div className="mt-4 flex gap-3">
                <Link href="/register" className="btn-primary">Create account</Link>
                <Link href="/pricing" className="btn-secondary">View pricing</Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <CtaBand primaryLabel="Book your inspection" />
    </>
  );
}
