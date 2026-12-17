import { getBuildId } from "@/lib/build-info";

export const dynamic = "force-dynamic";

/**
 * Deployment version endpoint. Always no-store so the browser can compare the
 * build it was rendered with against the build the server is currently running.
 */
export async function GET() {
  return Response.json(
    { buildId: getBuildId(), generatedAt: new Date().toISOString() },
    {
      headers: {
        "Cache-Control": "no-store, no-cache, max-age=0, must-revalidate",
        Pragma: "no-cache",
      },
    },
  );
}
