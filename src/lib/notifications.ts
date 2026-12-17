import "server-only";

import { inArray } from "drizzle-orm";

import { db } from "@/db";
import { notifications, users } from "@/db/schema";

export type NotificationInput = {
  userId: string;
  type: string;
  title: string;
  body: string;
  link?: string | null;
};

export async function notifyUser(input: NotificationInput): Promise<void> {
  await db.insert(notifications).values({
    userId: input.userId,
    type: input.type,
    title: input.title,
    body: input.body,
    link: input.link ?? null,
  });
}

export async function notifyAdmins(input: Omit<NotificationInput, "userId">): Promise<void> {
  const admins = await db
    .select({ id: users.id })
    .from(users)
    .where(inArray(users.role, ["admin"]));
  if (!admins.length) return;
  await db.insert(notifications).values(
    admins.map((admin) => ({
      userId: admin.id,
      type: input.type,
      title: input.title,
      body: input.body,
      link: input.link ?? null,
    })),
  );
}
