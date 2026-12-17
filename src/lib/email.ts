import "server-only";

import { db } from "@/db";
import { settings } from "@/db/schema";
import { eq } from "drizzle-orm";

export type IntegrationStatus = {
  configured: boolean;
  provider: string;
  missingKeys: string[];
  note: string;
};

export function emailIntegrationStatus(): IntegrationStatus {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  const missingKeys = [!apiKey ? "RESEND_API_KEY" : null, !from ? "EMAIL_FROM" : null].filter(
    Boolean,
  ) as string[];
  return {
    configured: missingKeys.length === 0,
    provider: "Resend (transactional email)",
    missingKeys,
    note:
      missingKeys.length === 0
        ? "Email delivery is configured. Booking, appointment and report notifications will be emailed."
        : "Email delivery is not configured. Notifications are recorded in-app only until RESEND_API_KEY and EMAIL_FROM are set.",
  };
}

export function whatsAppIntegrationStatus(): IntegrationStatus {
  const missingKeys = [
    !process.env.WHATSAPP_API_TOKEN ? "WHATSAPP_API_TOKEN" : null,
    !process.env.WHATSAPP_PHONE_NUMBER_ID ? "WHATSAPP_PHONE_NUMBER_ID" : null,
  ].filter(Boolean) as string[];
  return {
    configured: missingKeys.length === 0,
    provider: "WhatsApp Business Cloud API",
    missingKeys,
    note:
      missingKeys.length === 0
        ? "WhatsApp notifications are enabled for approved message templates."
        : "WhatsApp notifications are disabled. Set WHATSAPP_API_TOKEN and WHATSAPP_PHONE_NUMBER_ID to enable approved-template messaging.",
  };
}

export function paymentIntegrationStatus(): IntegrationStatus {
  const missingKeys = [
    !process.env.RAZORPAY_KEY_ID ? "RAZORPAY_KEY_ID" : null,
    !process.env.RAZORPAY_KEY_SECRET ? "RAZORPAY_KEY_SECRET" : null,
  ].filter(Boolean) as string[];
  return {
    configured: missingKeys.length === 0,
    provider: "Razorpay",
    missingKeys,
    note:
      missingKeys.length === 0
        ? "Online payment collection is enabled. Customers can pay securely at checkout."
        : "Online payment collection is not enabled yet. Bookings can be created and the admin team records payment manually (cash/UPI at inspection). No payment is ever requested without confirmation.",
  };
}

export function historyIntegrationStatus(): IntegrationStatus {
  const missingKeys = [
    !process.env.VEHICLE_HISTORY_PROVIDER_URL ? "VEHICLE_HISTORY_PROVIDER_URL" : null,
    !process.env.VEHICLE_HISTORY_API_KEY ? "VEHICLE_HISTORY_API_KEY" : null,
  ].filter(Boolean) as string[];
  return {
    configured: missingKeys.length === 0,
    provider: "Authorised vehicle information provider",
    missingKeys,
    note:
      missingKeys.length === 0
        ? "An authorised vehicle-information provider is connected. Requests are made only after recorded customer consent."
        : "No authorised vehicle-history provider is connected. CarTrust does not scrape restricted systems or invent ownership, accident or loan records — unavailable data is shown as unavailable.",
  };
}

export async function getSetting<T>(key: string): Promise<T | null> {
  const rows = await db.select().from(settings).where(eq(settings.key, key)).limit(1);
  if (!rows[0]) return null;
  return rows[0].value as T;
}

export async function sendTransactionalEmail(input: {
  to: string;
  subject: string;
  text: string;
}): Promise<{ delivered: boolean; reason?: string }> {
  const status = emailIntegrationStatus();
  if (!status.configured) {
    return { delivered: false, reason: status.note };
  }
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM,
        to: [input.to],
        subject: input.subject,
        text: input.text,
      }),
    });
    if (!response.ok) {
      return { delivered: false, reason: `Provider responded ${response.status}` };
    }
    return { delivered: true };
  } catch {
    return { delivered: false, reason: "Email provider request failed" };
  }
}
