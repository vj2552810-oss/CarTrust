import type { Metadata } from "next";
import { ActionForm, CheckboxField, TextField } from "@/components/forms/action-form";
import { Alert, Badge, DemoBanner, SectionHeading } from "@/components/ui";
import { updateProfileAction } from "@/app/(customer)/dashboard/actions";
import { signOutAction } from "@/app/(auth)/actions";
import { requireUser } from "@/lib/auth";
import { db } from "@/db";
import { profiles } from "@/db/schema";
import { eq } from "drizzle-orm";
import { formatDateTime } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Profile & security",
  description: "Manage your CarTrust account details and communication preferences.",
};

export default async function ProfilePage() {
  const user = await requireUser("/dashboard/profile");
  const rows = await db.select().from(profiles).where(eq(profiles.userId, user.id)).limit(1);
  const profile = rows[0];

  return (
    <div className="space-y-8">
      <div>
        <p className="eyebrow">Account</p>
        <h1 className="mt-1 text-2xl font-semibold">Profile & security</h1>
        <p className="mt-1 text-sm text-slate-600">
          Keep your contact details accurate so inspectors and support can reach you about a booking.
        </p>
      </div>

      <DemoBanner />

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <section className="card p-6">
          <SectionHeading eyebrow="Personal details" title="Contact information" />
          <div className="mt-5">
            <ActionForm action={updateProfileAction} submitLabel="Save profile" pendingLabel="Saving…">
              <div className="grid gap-5 sm:grid-cols-2">
                <TextField name="fullName" label="Full name" required defaultValue={user.fullName} autoComplete="name" />
                <TextField name="phone" label="Mobile number" defaultValue={user.phone ?? ""} inputMode="tel" autoComplete="tel" />
                <TextField name="email" label="Email address" defaultValue={user.email} disabled hint="Email is your sign-in identifier and cannot be changed here. Contact support to change it." />
                <TextField name="city" label="City" defaultValue={profile?.city ?? "Belagavi"} />
                <TextField name="state" label="State" defaultValue={profile?.state ?? "Karnataka"} />
                <TextField name="pincode" label="Pincode" defaultValue={profile?.pincode ?? ""} inputMode="numeric" />
                <TextField name="addressLine" label="Address" defaultValue={profile?.addressLine ?? ""} className="sm:col-span-2" />
              </div>
              <CheckboxField
                name="marketingOptIn"
                defaultChecked={profile?.marketingOptIn ?? false}
                label="I would like occasional emails about new service areas and buyer guides. I can opt out at any time."
              />
            </ActionForm>
          </div>
        </section>

        <aside className="space-y-5">
          <section className="card p-6">
            <h2 className="text-base font-semibold">Account status</h2>
            <dl className="mt-3 space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-slate-600">Role</dt>
                <dd><Badge tone="blue">{user.role}</Badge></dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-slate-600">Email</dt>
                <dd className="font-medium text-navy-950">{user.email}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-slate-600">Profile updated</dt>
                <dd className="text-xs text-slate-600">{profile ? formatDateTime(profile.updatedAt) : "Not yet"}</dd>
              </div>
            </dl>
          </section>

          <section className="card p-6">
            <h2 className="text-base font-semibold">Security</h2>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>• Passwords are stored as salted scrypt hashes — never in plain text.</li>
              <li>• Sessions use httpOnly cookies and expire after 30 days.</li>
              <li>• Resetting your password signs out every device.</li>
            </ul>
            <div className="mt-4 flex flex-col gap-2">
              <a href="/forgot-password" className="btn-secondary btn-sm w-full">Change password</a>
              <form action={signOutAction}>
                <button type="submit" className="btn-ghost btn-sm w-full">Sign out of this device</button>
              </form>
            </div>
          </section>

          <Alert tone="info" title="Privacy">
            Your vehicle, document and contact information is visible only to you, the inspector assigned to your booking and
            authorised administrators. Files are served through authenticated routes.
          </Alert>
        </aside>
      </div>
    </div>
  );
}
