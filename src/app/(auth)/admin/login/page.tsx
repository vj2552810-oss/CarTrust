import Link from "next/link";
import type { Metadata } from "next";

import { loginAction } from "@/app/(auth)/actions";
import { ActionForm, TextField } from "@/components/forms/action-form";
import { demoCredentials } from "@/lib/business";

export const metadata: Metadata = {
  title: "Admin sign in",
  description: "Protected CarTrust operations console.",
  robots: { index: false, follow: false },
};

export default function AdminLoginPage() {
  return (
    <div className="w-full max-w-md">
      <div className="card p-6 sm:p-8">
        <p className="eyebrow">Operations console</p>
        <h1 className="mt-2 text-2xl font-semibold">Admin sign in</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          This area is restricted to authorised CarTrust administrators. Every action is recorded in the audit log.
        </p>

        <div className="mt-6">
          <ActionForm action={loginAction} submitLabel="Sign in to admin" pendingLabel="Checking credentials…">
            <input type="hidden" name="next" value="/admin" />
            <TextField name="email" label="Admin email" type="email" required autoComplete="email" inputMode="email" />
            <TextField name="password" label="Password" type="password" required autoComplete="current-password" />
          </ActionForm>
        </div>

        <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4">
          <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">Demo admin account</p>
          <p className="mt-2 font-mono text-xs text-slate-700">
            {demoCredentials.admin.email} · {demoCredentials.admin.password}
          </p>
          <p className="mt-2 text-xs text-slate-500">Fictional demo credentials for this environment only.</p>
        </div>

        <p className="mt-6 border-t border-slate-200 pt-5 text-sm text-slate-600">
          <Link href="/login" className="font-semibold text-brand-600 hover:underline">
            Back to standard sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
