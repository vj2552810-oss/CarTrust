import Link from "next/link";
import type { Metadata } from "next";

import { loginAction } from "@/app/(auth)/actions";
import { ActionForm, CheckboxField, TextField } from "@/components/forms/action-form";
import { Alert } from "@/components/ui";
import { demoCredentials } from "@/lib/business";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to your CarTrust account to manage inspections, reports and support requests.",
  robots: { index: false, follow: false },
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; reset?: string }>;
}) {
  const params = await searchParams;

  return (
    <div className="w-full max-w-md">
      <div className="card p-6 sm:p-8">
        <p className="eyebrow">Customer, inspector & admin</p>
        <h1 className="mt-2 text-2xl font-semibold">Sign in to CarTrust</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Manage inspection bookings, download reports and track support requests in one place.
        </p>

        {params.reset ? (
          <div className="mt-4">
            <Alert tone="success">Your password was reset. Sign in with your new password.</Alert>
          </div>
        ) : null}

        <div className="mt-6">
          <ActionForm action={loginAction} submitLabel="Sign in" pendingLabel="Signing in…">
            <input type="hidden" name="next" value={params.next ?? ""} />
            <TextField
              name="email"
              label="Email address"
              type="email"
              autoComplete="email"
              inputMode="email"
              required
              placeholder="you@example.com"
            />
            <TextField
              name="password"
              label="Password"
              type="password"
              autoComplete="current-password"
              required
              placeholder="••••••••"
            />
            <div className="flex items-center justify-between gap-4">
              <CheckboxField name="remember" label="Keep me signed in on this device" />
            </div>
            <div className="text-right">
              <Link href="/forgot-password" className="text-sm font-medium text-brand-600 hover:underline">
                Forgot password?
              </Link>
            </div>
          </ActionForm>
        </div>

        <p className="mt-6 border-t border-slate-200 pt-5 text-sm text-slate-600">
          New to CarTrust?{" "}
          <Link href="/register" className="font-semibold text-brand-600 hover:underline">
            Create an account
          </Link>
        </p>
      </div>

      <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-white/70 p-5">
        <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">Demo accounts (fictional)</p>
        <dl className="mt-3 space-y-2 text-sm">
          {[
            { label: "Customer", ...demoCredentials.customer },
            { label: "Inspector", ...demoCredentials.inspector },
            { label: "Admin", ...demoCredentials.admin },
          ].map((item) => (
            <div key={item.label} className="flex flex-wrap items-baseline justify-between gap-2">
              <dt className="font-medium text-slate-700">{item.label}</dt>
              <dd className="font-mono text-xs text-slate-600">
                {item.email} · {item.password}
              </dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-xs leading-relaxed text-slate-500">
          These accounts exist only in this demo environment and hold fictional demo records. Admins sign in at{" "}
          <Link href="/admin/login" className="font-medium text-brand-600 hover:underline">/admin/login</Link>.
        </p>
      </div>
    </div>
  );
}
