"use client";

import Link from "next/link";
import { useEffect } from "react";

const STALE_ACTION_PATTERN = /not found on the server|failed to find server action/i;

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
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
    <html lang="en-IN">
      <body style={{ fontFamily: "system-ui, sans-serif", background: "#f8fafc", color: "#0f172a", padding: "48px 24px" }}>
        <div style={{ maxWidth: 560, margin: "0 auto" }}>
          <p style={{ fontSize: 12, letterSpacing: "0.16em", textTransform: "uppercase", color: "#2f6fed", fontWeight: 700 }}>
            CarTrust
          </p>
          <h1 style={{ fontSize: 28, margin: "12px 0" }}>{stale ? "A new version is live" : "Something went wrong"}</h1>
          <p style={{ lineHeight: 1.6, color: "#475569" }}>
            {stale
              ? "This page was rendered by an earlier deployment, so its Server Action IDs no longer exist on the server. Reloading will fetch the current build. Your bookings and data are unaffected."
              : "The application hit an unexpected server error. Nothing was deleted — try again, and contact support if the problem persists."}
          </p>
          {error.digest ? (
            <p style={{ fontFamily: "monospace", fontSize: 12, color: "#64748b" }}>Diagnostic reference: {error.digest}</p>
          ) : null}
          <div style={{ display: "flex", gap: 12, marginTop: 24 }}>
            <button
              type="button"
              onClick={() => {
                sessionStorage.removeItem("cartrust:stale-reloaded");
                reset();
              }}
              style={{
                background: "#2f6fed",
                color: "#fff",
                border: "none",
                borderRadius: 12,
                padding: "10px 18px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Try again
            </button>
            <Link
              href="/"
              style={{
                border: "1px solid #cbd5e1",
                borderRadius: 12,
                padding: "10px 18px",
                fontWeight: 600,
                color: "#0f172a",
                textDecoration: "none",
              }}
            >
              Back to home
            </Link>
          </div>
        </div>
      </body>
    </html>
  );
}
