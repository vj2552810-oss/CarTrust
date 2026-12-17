import type { ReactNode } from "react";

import { DashboardShell } from "@/components/dashboard/shell";
import { requireInspector } from "@/lib/auth";

const nav = [
  { href: "/inspector", label: "My jobs" },
  { href: "/inspector/schedule", label: "Schedule" },
  { href: "/inspector/completed", label: "Completed" },
];

export default async function InspectorLayout({ children }: { children: ReactNode }) {
  const user = await requireInspector("/inspector");

  return (
    <DashboardShell name={user.fullName} role="inspector" nav={nav} context="Inspector workspace">
      {children}
    </DashboardShell>
  );
}
