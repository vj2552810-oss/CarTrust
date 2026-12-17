import type { ReactNode } from "react";

import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/mobile-nav";
import { business } from "@/lib/business";
import { dashboardPathForRole, getSessionUser } from "@/lib/auth";
import { signOutAction } from "@/app/(auth)/actions";

export default async function MarketingLayout({ children }: { children: ReactNode }) {
  const user = await getSessionUser();

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader
        session={
          user
            ? {
                name: user.fullName,
                role: user.role,
                dashboardHref: dashboardPathForRole(user.role),
                signOutAction,
              }
            : null
        }
      />
      <main className="flex-1">{children}</main>
      <SiteFooter supportEmail={business.supportEmail} supportPhone={business.supportPhone} />
    </div>
  );
}
