import type { Metadata } from "next";
import { desc, eq } from "drizzle-orm";

import { PageHeader, SectionHeading } from "@/components/ui";
import { db } from "@/db";
import { auditLogs, users } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Audit log",
  description: "Administrative and security audit trail.",
};

export default async function AdminAuditPage() {
  await requireAdmin("/admin/audit");

  const rows = await db
    .select({ log: auditLogs, actor: users.fullName, actorEmail: users.email })
    .from(auditLogs)
    .leftJoin(users, eq(users.id, auditLogs.actorUserId))
    .orderBy(desc(auditLogs.createdAt))
    .limit(150);

  return (
    <>
      <PageHeader
        eyebrow="Admin"
        title="Audit log"
        description="Every administrative action, report decision, payment record and account change is recorded with actor, entity and timestamp."
      />
      <div className="container-page py-8">
        <section className="card p-6">
          <SectionHeading eyebrow="Trail" title={`${rows.length} most recent events`} />
          <div className="mt-4 overflow-x-auto">
            <table className="table-base min-w-[820px]">
              <thead>
                <tr>
                  <th scope="col">When</th>
                  <th scope="col">Actor</th>
                  <th scope="col">Action</th>
                  <th scope="col">Entity</th>
                  <th scope="col">IP</th>
                  <th scope="col">Metadata</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ log, actor, actorEmail }) => (
                  <tr key={log.id}>
                    <td className="whitespace-nowrap text-xs">{formatDateTime(log.createdAt)}</td>
                    <td className="text-xs">
                      <p className="font-medium text-navy-950">{actor ?? "System"}</p>
                      <p className="text-slate-500">{actorEmail ?? "—"}</p>
                    </td>
                    <td className="font-mono text-xs">{log.action}</td>
                    <td className="text-xs">
                      {log.entityType}
                      {log.entityId ? <span className="block text-slate-400">{log.entityId.slice(0, 8)}…</span> : null}
                    </td>
                    <td className="text-xs text-slate-500">{log.ipAddress ?? "—"}</td>
                    <td className="max-w-xs truncate text-[11px] text-slate-500">
                      {log.metadata ? JSON.stringify(log.metadata) : "—"}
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
