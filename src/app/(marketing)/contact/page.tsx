import type { Metadata } from "next";
import Link from "next/link";

import { contactAction } from "@/app/(marketing)/contact/actions";
import { ActionForm, SelectField, TextAreaField, TextField } from "@/components/forms/action-form";
import { Alert, PageHeader } from "@/components/ui";
import { business } from "@/lib/business";

export const metadata: Metadata = {
  title: "Contact CarTrust Belagavi",
  description:
    "Contact the CarTrust team in Belagavi about used-car inspections, reports, pricing or support. Address, phone, email and service areas across North Karnataka.",
  alternates: { canonical: "/contact" },
};

const topics = [
  { value: "booking", label: "New inspection booking" },
  { value: "existing-booking", label: "Existing booking or reschedule" },
  { value: "report", label: "Report question" },
  { value: "pricing", label: "Pricing and packages" },
  { value: "partnership", label: "Workshop or business partnership" },
  { value: "other", label: "Something else" },
];

export default function ContactPage() {
  return (
    <>
      <PageHeader
        eyebrow="Contact"
        title="Talk to the Belagavi team"
        description="Questions about a specific car, a booking or a report? Send a message and our operations team will reply within one working day."
      />

      <section className="container-page grid gap-10 py-14 lg:grid-cols-[1fr_1.2fr]">
        <div className="space-y-5">
          <div className="card p-6">
            <h2 className="text-lg font-semibold">CarTrust · Belagavi</h2>
            <dl className="mt-4 space-y-4 text-sm">
              <div>
                <dt className="text-xs tracking-wide text-slate-500 uppercase">Address</dt>
                <dd className="mt-1 leading-relaxed text-navy-950">{business.address}</dd>
              </div>
              <div>
                <dt className="text-xs tracking-wide text-slate-500 uppercase">Phone</dt>
                <dd className="mt-1">
                  <a href={`tel:${business.supportPhone.replace(/\s/g, "")}`} className="font-medium text-brand-600 hover:underline">
                    {business.supportPhone}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-xs tracking-wide text-slate-500 uppercase">Email</dt>
                <dd className="mt-1">
                  <a href={`mailto:${business.supportEmail}`} className="font-medium text-brand-600 hover:underline">
                    {business.supportEmail}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-xs tracking-wide text-slate-500 uppercase">Hours</dt>
                <dd className="mt-1 text-navy-950">{business.hours}</dd>
              </div>
            </dl>
          </div>

          <div className="card p-6">
            <h2 className="text-lg font-semibold">Service areas</h2>
            <ul className="mt-3 space-y-3 text-sm text-slate-700">
              <li>
                <span className="font-semibold text-navy-950">Belagavi (live)</span> — Nehru Nagar, Tilakwadi, Camp, Bauxite
                Road, Khanapur Road, Udyog Bhavan area and the 25 km radius.
              </li>
              <li>
                <span className="font-semibold text-navy-950">Hubballi & Dharwad (coming soon)</span> — register interest using
                the form and we will notify you.
              </li>
            </ul>
          </div>

          <Alert tone="info" title="Existing booking?">
            Sign in and open your booking to raise a support ticket with the right context attached. Signed-in tickets are
            prioritised and appear in your dashboard.
            <div className="mt-3">
              <Link href="/login" className="btn-secondary btn-sm">Sign in</Link>
            </div>
          </Alert>
        </div>

        <div className="card p-6 sm:p-8">
          <h2 className="text-xl font-semibold">Send us a message</h2>
          <p className="mt-2 text-sm text-slate-600">
            Fields marked with * are required. We only use your details to respond to this enquiry.
          </p>
          <div className="mt-6">
            <ActionForm action={contactAction} submitLabel="Send message" pendingLabel="Sending…" resetOnSuccess>
              <div className="grid gap-5 sm:grid-cols-2">
                <TextField name="name" label="Your name" required placeholder="Aarav Desai" autoComplete="name" />
                <TextField
                  name="email"
                  label="Email address"
                  type="email"
                  required
                  inputMode="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                />
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <TextField name="phone" label="Mobile number" inputMode="tel" autoComplete="tel" placeholder="98440 00000" />
                <SelectField
                  name="topic"
                  label="What is this about?"
                  options={topics}
                  placeholder="Choose a topic"
                />
              </div>
              <TextAreaField
                name="message"
                label="How can we help?"
                required
                rows={6}
                placeholder="Tell us about the car, your booking reference, or the question you have."
                hint="Please do not include sensitive documents or full ID numbers in this form."
              />
            </ActionForm>
          </div>
        </div>
      </section>
    </>
  );
}
