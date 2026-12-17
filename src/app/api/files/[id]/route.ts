import { eq } from "drizzle-orm";

import { db } from "@/db";
import { bookings } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { fileToResponse, getFileForViewer } from "@/lib/uploads";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return new Response("Unauthorized", { status: 401 });

  const { id } = await params;
  const file = await getFileForViewer(id, user);
  if (!file) return new Response("Not found", { status: 404 });

  return fileToResponse(file);
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const { id } = await params;
  const file = await getFileForViewer(id, user);
  if (!file) return new Response("Not found", { status: 404 });

  if (user.role !== "admin" && file.uploadedByUserId !== user.id) {
    return new Response("Forbidden", { status: 403 });
  }
  await db.delete((await import("@/db/schema")).files).where(eq((await import("@/db/schema")).files.id, id));
  return new Response(null, { status: 204 });
}

export async function HEAD(_request: Request, context: { params: Promise<{ id: string }> }) {
  const response = await GET(_request, context);
  return new Response(null, { status: response.status, headers: response.headers });
}
