import Link from "next/link";
import type { ReactNode } from "react";

import { initials } from "@/lib/format";

export type NavItem = { href: string; label: string; badge?: string };

export function DashboardShell({
  name,
  role,
  nav,
  children,
  context,
}: {
  name: string;
  role: "customer" | "inspector" | "admin";
  nav: NavItem[];
  children: ReactNode;
  context: string;
}) {
  return (
    <div className="min-h-screen bg-slate-50">
      <div className="border-b border-slate-200 bg-white">
        <div className="container-page flex flex-wrap items-center justify-between gap-3 py-4">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex h-9 w-9 items-center justify-center rounded-xl bg-navy-900 text-sm font-bold text-white">
              CT
            </Link>
            <div>
              <p className="text-sm font-semibold text-navy-950">CarTrust {context}</p>
              <p className="text-xs text-slate-500">Belagavi, Karnataka</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/" className="btn-ghost btn-sm hidden sm:inline-flex">Public site</Link>
            <div className="flex items-center gap-2 rounded-full border border-slate-200 px-2 py-1.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-50 text-xs font-semibold text-brand-700">
                {initials(name)}
              </span>
              <span className="pr-1 text-xs font-medium text-slate-700">{name}</span>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-slate-500 uppercase">
                {role}
              </span>
            </div>
          </div>
        </div>
        <div className="border-t border-slate-200">
          <div className="container-page -mb-px flex gap-1 overflow-x-auto py-2">
            {nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-navy-950"
              >
                {item.label}
                {item.badge ? (
                  <span className="ml-2 rounded-full bg-brand-50 px-1.5 py-0.5 text-[10px] font-semibold text-brand-700">
                    {item.badge}
                  </span>
                ) : null}
              </Link>
            ))}
          </div>
        </div>
      </div>
      <main className="container-page py-8">{children}</main>
    </div>
  );
}
