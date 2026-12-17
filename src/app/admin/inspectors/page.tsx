import type { Metadata } from "next";
import { ActionForm, TextField } from "@/components/forms/action-form";
import { Badge, PageHeader, SectionHeading, StatCard } from "@/components/ui";
import { createInspectorAction, toggleUserStatusAction } from "@/app/admin/actions";
import { db } from "@/db";
import { bookings, inspectionAssignments, inspections, users } from "@/db/schema";
import { and, desc, eq, sql } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Manage inspectors",
  description: "Inspector accounts, assignments and workload.",
};

export default async function AdminInspectorsPage() {
  await requireAdmin("/admin/inspectors");

  const rows = await db
    .select({
      inspector: users,
      assigned: sql<number>`(select count(*) from ${inspectionAssignments} where ${inspectionAssignments.inspectorId} = ${users.id} and ${inspectionAssignments.status} = 'assigned')`,
      completed: sql<number>`(select count(*) from ${inspections} where ${inspections.inspectorId} = ${users.id} and ${inspections.status} = 'report_ready')`,
    })
    .from(users)
    .where(eq(users.role, "inspector"))
    .orderBy(desc(users.createdAt));

  const completedJobs = await db
    .select({ inspectorId: inspections.inspectorId, total: sql<number>`count(*)` })
    .from(inspections)
    .where(eq(inspections.status, "report_ready"))
    .groupBy(inspections.inspectorId);

  void completedJobs;
  void bookings;
  void and;

  return (
    <>
      <PageHeader
        eyebrow="Admin"
        title="Manage inspectors"
        description="Create inspector accounts, monitor workload and disable access when needed. Inspectors only ever see jobs assigned to them."
      />
      <div className="container-page grid gap-6 py-8 lg:grid-cols-[1.4fr_1fr]">
        <section className="card p-6">
          <SectionHeading eyebrow="Team" title={`${rows.length} inspector accounts`} />
          <div className="mt-5 space-y-3">
            {rows.map(({ inspector, assigned, completed }) => (
              <div key={inspector.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4">
                <div>
                  <p className="text-sm font-semibold text-navy-950">{inspector.fullName}</p>
                  <p className="text-xs text-slate-500">
                    {inspector.email} · {inspector.phone ?? "No phone"}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Active assignments: {Number(assigned)} · reports ready: {Number(completed)} · last sign-in{" "}
                    {inspector.lastLoginAt ? formatDateTime(inspector.lastLoginAt) : "never"}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={inspector.isActive ? "green" : "rose"}>{inspector.isActive ? "Active" : "Disabled"}</Badge>
                  <form action={toggleUserStatusAction}>
                    <input type="hidden" name="userId" value={inspector.id} />
                    <button type="submit" className="btn-secondary btn-sm">
                      {inspector.isActive ? "Disable" : "Enable"}
                    </button>
                  </form>
                </div>
              </div>
            ))}
          </div>
        </section>

        <div className="space-y-6">
          <section className="card p-6">
            <SectionHeading eyebrow="New account" title="Add an inspector" />
            <div className="mt-4">
              <ActionForm action={createInspectorAction} submitLabel="Create inspector" pendingLabel="Creating…" resetOnSuccess>
                <TextField name="fullName" label="Full name" required placeholder="Rakesh Naik" />
                <TextField name="email" label="Email" type="email" required placeholder="inspector@cartrust.in" />
                <TextField name="phone" label="Mobile" inputMode="tel" placeholder="98440 00000" />
                <TextField
                  name="password"
                  label="Temporary password"
                  type="text"
                  required
                  placeholder="At least 8 characters"
                  hint="Share securely. Ask the inspector to reset it after first sign-in."
                />
              </ActionForm>
            </div>
          </section>

          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
            <StatCard label="Inspectors" value={rows.length} hint="Active + disabled" />
            <StatCard
              label="Reports ready"
              value={rows.reduce((sum, row) => sum + Number(row.completed), 0)}
              hint="Submitted by inspectors"
            />
          </section>
        </div>
      </div>
    </>
  );
}
