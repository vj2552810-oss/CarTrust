"use client";

import Link from "next/link";
import { useEffect } from "react";

const STALE_ACTION_PATTERN = /not found on the server|failed to find server action/i;

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const stale = Boolean(error.message && STALE_ACTION_PATTERN.test(error.message));

  useEffect(() => {
    if (stale) {
      if (sessionStorage.getItem("cartrust:stale-reloaded") !== "1") {
        sessionStorage.setItem("cartrust:stale-reloaded", "1");
        window.location.reload();
      }
    }
  }, [stale]);

  return (
    <div className="container-page flex min-h-[70vh] flex-col items-center justify-center py-16 text-center">
      <p className="eyebrow">{stale ? "New deployment detected" : "Something went wrong"}</p>
      <h1 className="mt-3 text-3xl font-semibold">
        {stale ? "This page is from an earlier build" : "We could not load this page"}
      </h1>
      <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-600">
        {stale
          ? "The page was rendered by a previous deployment, so its Server Action IDs no longer exist on the server. Reload to fetch the current build — your bookings, reports and account data are unaffected."
          : "The CarTrust server hit an unexpected error while rendering this screen. Your data is safe — nothing was deleted. Try again, or contact support if the problem continues."}
      </p>
      {error.digest ? (
        <p className="mt-4 rounded-lg bg-slate-100 px-3 py-2 font-mono text-xs text-slate-600">
          Diagnostic reference: {error.digest}
        </p>
      ) : null}
      <p className="mt-2 max-w-xl break-words font-mono text-xs text-slate-500">{error.message}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={() => {
            sessionStorage.removeItem("cartrust:stale-reloaded");
            reset();
          }}
          className="btn-primary"
        >
          Try again
        </button>
        <button
          type="button"
          onClick={() => {
            sessionStorage.removeItem("cartrust:stale-reloaded");
            window.location.reload();
          }}
          className="btn-secondary"
        >
          Reload current build
        </button>
        <Link href="/" className="btn-ghost">
          Back to home
        </Link>
      </div>
      <p className="mt-6 max-w-xl text-xs leading-relaxed text-slate-500">
        If this started after a deployment, do a hard refresh once. Check <code>/api/version</code> to confirm the running build,
        and <code>/api/health</code> for database connectivity.
      </p>
    </div>
  );
}
