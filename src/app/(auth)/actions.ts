"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";

import { db } from "@/db";
import { passwordResetTokens, profiles, sessions, users } from "@/db/schema";
import { logAudit } from "@/lib/audit";
import {
  createSession,
  dashboardPathForRole,
  destroySession,
  hashPassword,
  hashToken,
  verifyPassword,
} from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { emailIntegrationStatus, sendTransactionalEmail } from "@/lib/email";
import { randomBytes } from "node:crypto";
import {
  fieldErrors,
  firstIssue,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  type ActionState,
} from "@/lib/validation";

function safeNext(next: string | undefined): string {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return "";
  return next;
}

export async function registerAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = registerSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { ok: false, message: firstIssue(parsed.error), fieldErrors: fieldErrors(parsed.error) };
  }

  const limit = rateLimit(`register:${parsed.data.email}`, 5, 15 * 60 * 1000);
  if (!limit.ok) {
    return { ok: false, message: `Too many attempts. Please try again in ${limit.retryAfterSeconds} seconds.` };
  }

  const email = parsed.data.email;
  const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
  if (existing.length) {
    return { ok: false, message: "An account with this email already exists. Please sign in instead." };
  }

  // New self-service registrations are always customers. Admin and inspector
  // accounts are created only from the admin dashboard.
  const [created] = await db
    .insert(users)
    .values({
      email,
      fullName: parsed.data.fullName,
      phone: parsed.data.phone || null,
      passwordHash: await hashPassword(parsed.data.password),
      role: "customer",
    })
    .returning();

  await db.insert(profiles).values({ userId: created.id });

  await logAudit({
    actorUserId: created.id,
    action: "auth.register",
    entityType: "user",
    entityId: created.id,
    metadata: { email, role: "customer" },
  });

  await createSession(created.id);
  redirect(dashboardPathForRole("customer"));
}

export async function loginAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = loginSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { ok: false, message: firstIssue(parsed.error), fieldErrors: fieldErrors(parsed.error) };
  }

  const limit = rateLimit(`login:${parsed.data.email}`, 8, 10 * 60 * 1000);
  if (!limit.ok) {
    return { ok: false, message: `Too many sign-in attempts. Try again in ${limit.retryAfterSeconds} seconds.` };
  }

  const rows = await db.select().from(users).where(eq(users.email, parsed.data.email)).limit(1);
  const user = rows[0];
  const valid = user ? await verifyPassword(parsed.data.password, user.passwordHash) : false;

  if (!user || !valid) {
    return { ok: false, message: "Email or password is incorrect." };
  }
  if (!user.isActive) {
    return { ok: false, message: "This account is disabled. Contact CarTrust support for help." };
  }

  await db.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, user.id));
  await createSession(user.id);
  await logAudit({
    actorUserId: user.id,
    action: "auth.login",
    entityType: "user",
    entityId: user.id,
    metadata: { role: user.role },
  });

  const next = safeNext(parsed.data.next);
  redirect(next || dashboardPathForRole(user.role));
}

export async function forgotPasswordAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = forgotPasswordSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { ok: false, message: firstIssue(parsed.error), fieldErrors: fieldErrors(parsed.error) };
  }

  const limit = rateLimit(`forgot:${parsed.data.email}`, 4, 15 * 60 * 1000);
  if (!limit.ok) {
    return { ok: false, message: `Too many requests. Try again in ${limit.retryAfterSeconds} seconds.` };
  }

  const rows = await db.select({ id: users.id }).from(users).where(eq(users.email, parsed.data.email)).limit(1);
  const user = rows[0];

  const genericMessage =
    "If an account exists for that email, a password reset link has been generated. Reset links expire after 30 minutes.";

  if (!user) return { ok: true, message: genericMessage };

  const token = randomBytes(32).toString("base64url");
  await db.insert(passwordResetTokens).values({
    userId: user.id,
    tokenHash: hashToken(token),
    expiresAt: new Date(Date.now() + 30 * 60 * 1000),
  });

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const resetUrl = `${siteUrl}/reset-password?token=${token}`;
  const emailStatus = emailIntegrationStatus();

  if (emailStatus.configured) {
    await sendTransactionalEmail({
      to: parsed.data.email,
      subject: "Reset your CarTrust password",
      text: `Use this link within 30 minutes to reset your password: ${resetUrl}\n\nIf you did not request this, ignore this email.`,
    });
    return { ok: true, message: genericMessage };
  }

  await logAudit({
    actorUserId: user.id,
    action: "auth.password_reset_requested",
    entityType: "user",
    entityId: user.id,
    metadata: { delivery: "email_not_configured" },
  });

  // Labelled setup state: without an email provider we expose the link to the
  // account owner in the app instead of pretending an email was delivered.
  return {
    ok: true,
    message: `Password reset requested. Email delivery is not configured in this environment, so use this link within 30 minutes: ${resetUrl}`,
  };
}

export async function resetPasswordAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = resetPasswordSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { ok: false, message: firstIssue(parsed.error), fieldErrors: fieldErrors(parsed.error) };
  }

  const rows = await db
    .select()
    .from(passwordResetTokens)
    .where(eq(passwordResetTokens.tokenHash, hashToken(parsed.data.token)))
    .limit(1);
  const record = rows[0];

  if (!record || record.usedAt || record.expiresAt < new Date()) {
    return { ok: false, message: "This reset link is invalid or has expired. Request a new one." };
  }

  await db
    .update(users)
    .set({ passwordHash: await hashPassword(parsed.data.password), updatedAt: new Date() })
    .where(eq(users.id, record.userId));

  await db.update(passwordResetTokens).set({ usedAt: new Date() }).where(eq(passwordResetTokens.id, record.id));
  await db.update(sessions).set({ revokedAt: new Date() }).where(eq(sessions.userId, record.userId));

  await logAudit({
    actorUserId: record.userId,
    action: "auth.password_reset_completed",
    entityType: "user",
    entityId: record.userId,
  });

  redirect("/login?reset=1");
}

export async function signOutAction(): Promise<void> {
  await destroySession();
  redirect("/");
}
