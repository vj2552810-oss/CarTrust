import type { Metadata } from "next";
import { desc, eq, sql } from "drizzle-orm";

import { Alert, Badge, PageHeader, SectionHeading } from "@/components/ui";
import { toggleUserStatusAction } from "@/app/admin/actions";
import { db } from "@/db";
import { bookings, profiles, users } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Manage users",
  description: "Customer accounts, contact details and access status.",
};

export default async function AdminUsersPage() {
  await requireAdmin("/admin/users");

  const rows = await db
    .select({
      user: users,
      profile: profiles,
      bookingCount: sql<number>`(select count(*) from ${bookings} where ${bookings.userId} = ${users.id})`,
    })
    .from(users)
    .leftJoin(profiles, eq(profiles.userId, users.id))
    .where(eq(users.role, "customer"))
    .orderBy(desc(users.createdAt));

  return (
    <>
      <PageHeader
        eyebrow="Admin"
        title="Manage users"
        description="Customer accounts, contact details and account status. Disabling an account blocks sign-in immediately."
      />
      <div className="container-page space-y-5 py-8">
        <Alert tone="info" title="Customer data protection">
          Only authorised administrators can view customer records. Access to personal data is limited to operational needs and
          recorded in the audit log where changes are made.
        </Alert>

        <section className="card p-6">
          <SectionHeading eyebrow="Customers" title={`${rows.length} registered buyer accounts`} />
          <div className="mt-5 overflow-x-auto">
            <table className="table-base min-w-[820px]">
              <thead>
                <tr>
                  <th scope="col">Customer</th>
                  <th scope="col">Contact</th>
                  <th scope="col">Location</th>
                  <th scope="col">Bookings</th>
                  <th scope="col">Last sign-in</th>
                  <th scope="col">Status</th>
                  <th scope="col">Action</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ user, profile, bookingCount }) => (
                  <tr key={user.id}>
                    <td>
                      <p className="font-medium text-navy-950">{user.fullName}</p>
                      <p className="text-xs text-slate-500">{user.email}</p>
                      {user.isDemo ? <Badge tone="blue">Demo</Badge> : null}
                    </td>
                    <td className="text-xs">{user.phone ?? "—"}</td>
                    <td className="text-xs">
                      {profile?.city ?? "—"}
                      {profile?.pincode ? ` · ${profile.pincode}` : ""}
                    </td>
                    <td>{Number(bookingCount)}</td>
                    <td className="text-xs">{user.lastLoginAt ? formatDateTime(user.lastLoginAt) : "Never"}</td>
                    <td>
                      <Badge tone={user.isActive ? "green" : "rose"}>{user.isActive ? "Active" : "Disabled"}</Badge>
                    </td>
                    <td>
                      <form action={toggleUserStatusAction}>
                        <input type="hidden" name="userId" value={user.id} />
                        <button type="submit" className="btn-secondary btn-sm">
                          {user.isActive ? "Disable" : "Enable"}
                        </button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </>
  );
}
