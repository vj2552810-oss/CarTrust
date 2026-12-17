import Link from "next/link";
import type { Metadata } from "next";

import { resetPasswordAction } from "@/app/(auth)/actions";
import { ActionForm, TextField } from "@/components/forms/action-form";

export const metadata: Metadata = {
  title: "Set a new password",
  robots: { index: false, follow: false },
};

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const params = await searchParams;

  if (!params.token) {
    return (
      <div className="w-full max-w-md card p-6 sm:p-8">
        <h1 className="text-2xl font-semibold">Invalid reset link</h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          This page needs a valid reset token from your email. Request a fresh link to continue.
        </p>
        <Link href="/forgot-password" className="btn-primary mt-6">
          Request a new link
        </Link>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md">
      <div className="card p-6 sm:p-8">
        <p className="eyebrow">Choose a new password</p>
        <h1 className="mt-2 text-2xl font-semibold">Set a new password</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Use at least 8 characters with a letter and a number. All existing sessions are signed out after a reset.
        </p>
        <div className="mt-6">
          <ActionForm action={resetPasswordAction} submitLabel="Update password" pendingLabel="Updating…">
            <input type="hidden" name="token" value={params.token} />
            <TextField
              name="password"
              label="New password"
              type="password"
              required
              autoComplete="new-password"
              placeholder="At least 8 characters"
            />
            <TextField
              name="confirmPassword"
              label="Confirm new password"
              type="password"
              required
              autoComplete="new-password"
              placeholder="Repeat password"
            />
          </ActionForm>
        </div>
      </div>
    </div>
  );
}
