import "server-only";

import { headers } from "next/headers";

import { db } from "@/db";
import { auditLogs } from "@/db/schema";

export async function requestContext(): Promise<{ ipAddress: string | null; userAgent: string | null }> {
  try {
    const headerBag = await headers();
    return {
      ipAddress: headerBag.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
      userAgent: headerBag.get("user-agent")?.slice(0, 400) ?? null,
    };
  } catch {
    return { ipAddress: null, userAgent: null };
  }
}

export async function logAudit(input: {
  actorUserId: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  const { ipAddress } = await requestContext();
  try {
    await db.insert(auditLogs).values({
      actorUserId: input.actorUserId,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId ?? null,
      metadata: input.metadata ?? {},
      ipAddress,
    });
  } catch (error) {
    console.error("audit-log-failed", error);
  }
}
