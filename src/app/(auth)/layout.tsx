import Link from "next/link";
import type { ReactNode } from "react";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <div className="border-b border-slate-200 bg-white">
        <div className="container-page flex h-16 items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5" aria-label="CarTrust home">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-navy-900 text-sm font-bold text-white">
              CT
            </span>
            <span className="text-base font-semibold text-navy-950">CarTrust</span>
          </Link>
          <Link href="/contact" className="text-sm font-medium text-slate-600 hover:text-navy-950">
            Need help?
          </Link>
        </div>
      </div>
      <main className="container-page flex flex-1 items-start justify-center py-10 sm:py-14">{children}</main>
      <div className="container-page pb-8 text-center text-xs text-slate-500">
        <p>
          By continuing you agree to our{" "}
          <Link href="/terms" className="font-medium text-brand-600 hover:underline">Terms</Link> and{" "}
          <Link href="/privacy" className="font-medium text-brand-600 hover:underline">Privacy Policy</Link>.
        </p>
      </div>
    </div>
  );
}
