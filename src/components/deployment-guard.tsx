"use client";

import { useEffect } from "react";

const STORAGE_KEY = "cartrust:build-id";
const STALE_ACTION_PATTERN = /not found on the server|failed to find server action|unexpected response from server/i;

function safeReload() {
  const target = new URL(window.location.href);
  target.searchParams.set("__build", Date.now().toString(36));
  window.location.replace(target.toString());
}

/**
 * Detects a deployment that replaced the build the current tab was rendered
 * with (the cause of "Server Action ... was not found on the server") and
 * reloads once, safely, instead of leaving the user stuck on a broken page.
 */
export function DeploymentGuard({ buildId }: { buildId: string }) {
  useEffect(() => {
    // Statically prerendered pages may embed no build id; skip the guard there.
    if (!buildId || buildId === "unknown") return;
    let cancelled = false;

    const check = async () => {
      try {
        const response = await fetch("/api/version", { cache: "no-store", credentials: "same-origin" });
        if (!response.ok) return;
        const data = (await response.json()) as { buildId?: string };
        if (!data.buildId || data.buildId === buildId) return;
        if (sessionStorage.getItem(STORAGE_KEY) === data.buildId) return;
        sessionStorage.setItem(STORAGE_KEY, data.buildId);
        if (!cancelled) safeReload();
      } catch {
        // Offline or transient failure: ignore, retry on next visibility change.
      }
    };

    const onVisibility = () => {
      if (document.visibilityState === "visible") void check();
    };

    const onError = (event: ErrorEvent) => {
      if (event.message && STALE_ACTION_PATTERN.test(event.message)) {
        if (sessionStorage.getItem("cartrust:stale-reloaded") === "1") return;
        sessionStorage.setItem("cartrust:stale-reloaded", "1");
        safeReload();
      }
    };

    void check();
    const interval = window.setInterval(check, 90_000);
    window.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("error", onError);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
      window.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("error", onError);
    };
  }, [buildId]);

  return null;
}
