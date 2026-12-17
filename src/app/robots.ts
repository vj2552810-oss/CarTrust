import type { MetadataRoute } from "next";

import { business } from "@/lib/business";

export default function robots(): MetadataRoute.Robots {
  const base = business.siteUrl.replace(/\/$/, "");
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/dashboard", "/inspector", "/admin", "/api/", "/login", "/register", "/forgot-password", "/reset-password"],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
