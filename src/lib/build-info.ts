import "server-only";

import { readFileSync } from "node:fs";
import path from "node:path";

let cachedBuildId: string | null = null;

/**
 * Reads the build identifier that Next.js writes to `.next/BUILD_ID` at the end
 * of a production build. Used to detect stale browser tabs / cached HTML that
 * still reference Server Action IDs from a previous deployment.
 */
export function getBuildId(): string {
  if (cachedBuildId) return cachedBuildId;
  try {
    cachedBuildId = readFileSync(path.join(process.cwd(), ".next", "BUILD_ID"), "utf8").trim() || "unknown";
  } catch {
    cachedBuildId = process.env.NEXT_BUILD_ID ?? "unknown";
  }
  return cachedBuildId;
}
