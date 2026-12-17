import Link from "next/link";
import type { Metadata } from "next";

import { registerAction } from "@/app/(auth)/actions";
import { ActionForm, CheckboxField, TextField } from "@/components/forms/action-form";

export const metadata: Metadata = {
  title: "Create your account",
  description: "Register with CarTrust to book used-car inspections in Belagavi and download your reports.",
  robots: { index: false, follow: false },
};

export default function RegisterPage() {
  return (
    <div className="w-full max-w-lg">
      <div className="card p-6 sm:p-8">
        <p className="eyebrow">Get started</p>
        <h1 className="mt-2 text-2xl font-semibold">Create your CarTrust account</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Register as a buyer to book inspections, upload vehicle documents and receive your report. Inspector accounts are
          created by the CarTrust operations team.
        </p>

        <div className="mt-6">
          <ActionForm action={registerAction} submitLabel="Create account" pendingLabel="Creating account…">
            <TextField name="fullName" label="Full name" required autoComplete="name" placeholder="Aarav Desai" />
            <TextField
              name="email"
              label="Email address"
              type="email"
              required
              autoComplete="email"
              inputMode="email"
              placeholder="you@example.com"
              hint="Your booking confirmations and report-ready alerts are linked to this email."
            />
            <TextField
              name="phone"
              label="Mobile number (optional)"
              autoComplete="tel"
              inputMode="tel"
              placeholder="98440 00000"
              hint="10-digit Indian mobile number, used only for inspection coordination."
            />
            <div className="grid gap-5 sm:grid-cols-2">
              <TextField
                name="password"
                label="Password"
                type="password"
                required
                autoComplete="new-password"
                placeholder="At least 8 characters"
                hint="Use at least 8 characters with a letter and a number."
              />
              <TextField
                name="confirmPassword"
                label="Confirm password"
                type="password"
                required
                autoComplete="new-password"
                placeholder="Repeat password"
              />
            </div>
            <CheckboxField
              name="consent"
              label="I agree to the CarTrust terms of service and privacy policy, and I understand inspections are visual condition assessments, not mechanical diagnoses or guarantees."
            />
          </ActionForm>
        </div>

        <p className="mt-6 border-t border-slate-200 pt-5 text-sm text-slate-600">
          Already registered?{" "}
          <Link href="/login" className="font-semibold text-brand-600 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
