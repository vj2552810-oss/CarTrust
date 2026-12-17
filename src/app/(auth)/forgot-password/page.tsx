import Link from "next/link";
import type { Metadata } from "next";

import { forgotPasswordAction } from "@/app/(auth)/actions";
import { ActionForm, TextField } from "@/components/forms/action-form";

export const metadata: Metadata = {
  title: "Forgot password",
  description: "Request a secure CarTrust password reset link.",
  robots: { index: false, follow: false },
};

export default function ForgotPasswordPage() {
  return (
    <div className="w-full max-w-md">
      <div className="card p-6 sm:p-8">
        <p className="eyebrow">Account recovery</p>
        <h1 className="mt-2 text-2xl font-semibold">Reset your password</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Enter the email address on your CarTrust account. If it exists, we generate a single-use reset link that expires in
          30 minutes.
        </p>

        <div className="mt-6">
          <ActionForm action={forgotPasswordAction} submitLabel="Send reset link" pendingLabel="Generating link…" resetOnSuccess>
            <TextField
              name="email"
              label="Email address"
              type="email"
              required
              autoComplete="email"
              inputMode="email"
              placeholder="you@example.com"
            />
          </ActionForm>
        </div>

        <p className="mt-6 border-t border-slate-200 pt-5 text-sm text-slate-600">
          Remembered it?{" "}
          <Link href="/login" className="font-semibold text-brand-600 hover:underline">
            Back to sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
