import Link from "next/link";
import type { Metadata } from "next";
import { asc, eq } from "drizzle-orm";

import { BookingForm } from "@/components/customer/booking-form";
import { db } from "@/db";
import { pricingPackages, profiles, serviceAreas } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { todayIso } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "New inspection booking",
  description: "Create a used-car inspection booking in Belagavi.",
};

export default async function NewBookingPage() {
  const user = await requireUser("/dashboard/new-booking");

  const [packages, areas, profileRows] = await Promise.all([
    db.select().from(pricingPackages).where(eq(pricingPackages.isActive, true)).orderBy(asc(pricingPackages.sortOrder)),
    db.select().from(serviceAreas).orderBy(asc(serviceAreas.city)),
    db.select().from(profiles).where(eq(profiles.userId, user.id)).limit(1),
  ]);

  const profile = profileRows[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">New booking</p>
          <h1 className="mt-1 text-2xl font-semibold">Book a used-car inspection</h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-600">
            Add the vehicle, seller and location details. Our Belagavi team confirms the slot and assigns an inspector — you
            will see each status change in your dashboard.
          </p>
        </div>
        <Link href="/pricing" className="btn-secondary btn-sm">Compare packages</Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div className="card p-6">
          <BookingForm
            packages={packages}
            serviceAreas={areas}
            defaultCity={profile?.city ?? "Belagavi"}
            defaultAddress={profile?.addressLine ?? ""}
            defaultPincode={profile?.pincode ?? ""}
            today={todayIso()}
          />
        </div>

        <aside className="space-y-4">
          <div className="card p-5">
            <h2 className="text-base font-semibold">What happens after you submit</h2>
            <ol className="mt-3 space-y-2 text-sm text-slate-600">
              <li>1. Booking reference generated instantly.</li>
              <li>2. Operations confirms the slot (usually within one working hour).</li>
              <li>3. An inspector is assigned and you are notified.</li>
              <li>4. Inspection completed on site with photo evidence.</li>
              <li>5. Report reviewed, approved and made available to download.</li>
            </ol>
          </div>
          <div className="card p-5">
            <h2 className="text-base font-semibold">Documents that help</h2>
            <p className="mt-2 text-sm text-slate-600">
              If you already have them, upload the RC, insurance, PUC, loan NOC and service records from the booking page after
              creating it. They speed up the document review.
            </p>
          </div>
          <div className="card border-amber-200 bg-amber-50 p-5">
            <h2 className="text-base font-semibold text-amber-900">No payment required now</h2>
            <p className="mt-2 text-sm leading-relaxed text-amber-900">
              Online payment is not configured in this environment. No card details are collected. Our team records payment
              (cash or UPI) at the inspection.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
