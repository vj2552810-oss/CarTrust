import "server-only";

import { createHash } from "node:crypto";
import { eq } from "drizzle-orm";

import { db } from "@/db";
import { files, type StoredFile } from "@/db/schema";

export const MAX_PHOTO_BYTES = 6 * 1024 * 1024;
export const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024;

const ALLOWED_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
const ALLOWED_DOCUMENT_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
];

export type SaveFileInput = {
  file: File;
  uploadedByUserId: string;
  bookingId?: string | null;
  kind: "photo" | "document" | "report" | "avatar";
  label?: string | null;
};

export async function saveUploadedFile(input: SaveFileInput): Promise<{ file?: StoredFile; error?: string }> {
  const { file } = input;
  if (!file || file.size === 0) return { error: "No file received." };

  const isPhoto = input.kind === "photo" || input.kind === "avatar";
  const allowed = isPhoto ? ALLOWED_PHOTO_TYPES : ALLOWED_DOCUMENT_TYPES;
  if (!allowed.includes(file.type)) {
    return {
      error: isPhoto
        ? "Photos must be JPG, PNG or WEBP images."
        : "Documents must be JPG, PNG, WEBP or PDF files.",
    };
  }

  const limit = isPhoto ? MAX_PHOTO_BYTES : MAX_DOCUMENT_BYTES;
  if (file.size > limit) {
    return { error: `File is larger than the ${Math.round(limit / (1024 * 1024))} MB limit.` };
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const sha256 = createHash("sha256").update(buffer).digest("hex");
  const safeName = file.name.replace(/[^\w.\- ]/g, "_").slice(0, 160) || "upload";

  const [stored] = await db
    .insert(files)
    .values({
      uploadedByUserId: input.uploadedByUserId,
      bookingId: input.bookingId ?? null,
      kind: input.kind,
      fileName: safeName,
      mimeType: file.type,
      sizeBytes: file.size,
      sha256,
      contentBase64: buffer.toString("base64"),
      label: input.label ?? null,
    })
    .returning();

  return { file: stored };
}

export async function getFileForViewer(
  fileId: string,
  viewer: { id: string; role: "customer" | "inspector" | "admin" },
): Promise<StoredFile | null> {
  const rows = await db.select().from(files).where(eq(files.id, fileId)).limit(1);
  const file = rows[0];
  if (!file) return null;
  if (viewer.role === "admin" || viewer.role === "inspector") return file;
  if (file.uploadedByUserId === viewer.id) return file;
  if (!file.bookingId) return null;

  const { db: database } = await import("@/db");
  const { bookings } = await import("@/db/schema");
  const bookingRows = await database
    .select({ userId: bookings.userId })
    .from(bookings)
    .where(eq(bookings.id, file.bookingId))
    .limit(1);
  return bookingRows[0]?.userId === viewer.id ? file : null;
}

export function fileToResponse(file: StoredFile): Response {
  const buffer = Buffer.from(file.contentBase64, "base64");
  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": file.mimeType,
      "Content-Length": String(file.sizeBytes),
      "Content-Disposition": `inline; filename="${file.fileName.replace(/"/g, "")}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
