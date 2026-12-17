import type { ReactNode } from "react";

import { DashboardShell } from "@/components/dashboard/shell";
import { requireUser } from "@/lib/auth";

const nav = [
  { href: "/dashboard", label: "Overview" },
  { href: "/dashboard/new-booking", label: "New booking" },
  { href: "/dashboard/bookings", label: "My bookings" },
  { href: "/dashboard/estimates", label: "Price & maintenance" },
  { href: "/dashboard/support", label: "Support" },
  { href: "/dashboard/profile", label: "Profile" },
];

export default async function CustomerLayout({ children }: { children: ReactNode }) {
  const user = await requireUser("/dashboard");

  return (
    <DashboardShell name={user.fullName} role="customer" nav={nav} context="Buyer dashboard">
      {children}
    </DashboardShell>
  );
}
