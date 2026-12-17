"use client";

import Link from "next/link";
import { useState } from "react";

export type NavSession = {
  name: string;
  role: "customer" | "inspector" | "admin";
  dashboardHref: string;
  signOutAction: () => Promise<void>;
} | null;

const links = [
  { href: "/services", label: "Services" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/pricing", label: "Pricing" },
  { href: "/sample-report", label: "Sample report" },
  { href: "/blog", label: "Blog" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export function SiteHeader({ session }: { session: NavSession }) {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="container-page flex h-16 items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2.5" aria-label="CarTrust home">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-navy-900 text-sm font-bold text-white">
            CT
          </span>
          <span className="leading-tight">
            <span className="block text-base font-semibold text-navy-950">CarTrust</span>
            <span className="block text-[10px] font-semibold tracking-[0.14em] text-brand-600 uppercase">
              Belagavi
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-6 lg:flex" aria-label="Main navigation">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className="text-sm font-medium text-slate-700 hover:text-navy-950">
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          {session ? (
            <>
              <Link href={session.dashboardHref} className="btn-secondary btn-sm">
                {session.role === "admin" ? "Admin" : session.role === "inspector" ? "My jobs" : "Dashboard"}
              </Link>
              <form action={session.signOutAction}>
                <button type="submit" className="btn-ghost btn-sm">
                  Sign out
                </button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className="btn-ghost btn-sm">
                Sign in
              </Link>
              <Link href="/register" className="btn-primary btn-sm">
                Book inspection
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          className="btn-secondary btn-sm lg:hidden"
          aria-expanded={open}
          aria-controls="mobile-nav"
        >
          {open ? "Close" : "Menu"}
        </button>
      </div>

      {open ? (
        <div id="mobile-nav" className="border-t border-slate-200 bg-white lg:hidden">
          <nav className="container-page flex flex-col gap-1 py-3" aria-label="Mobile navigation">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                {link.label}
              </Link>
            ))}
            <div className="mt-2 flex flex-col gap-2 border-t border-slate-200 pt-3">
              {session ? (
                <>
                  <Link href={session.dashboardHref} className="btn-primary w-full" onClick={() => setOpen(false)}>
                    {session.role === "admin" ? "Admin dashboard" : session.role === "inspector" ? "My jobs" : "My dashboard"}
                  </Link>
                  <form action={session.signOutAction}>
                    <button type="submit" className="btn-secondary w-full">
                      Sign out
                    </button>
                  </form>
                </>
              ) : (
                <>
                  <Link href="/login" className="btn-secondary w-full" onClick={() => setOpen(false)}>
                    Sign in
                  </Link>
                  <Link href="/register" className="btn-primary w-full" onClick={() => setOpen(false)}>
                    Book inspection
                  </Link>
                </>
              )}
            </div>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
