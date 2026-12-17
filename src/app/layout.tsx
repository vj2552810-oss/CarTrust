import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

import { DeploymentGuard } from "@/components/deployment-guard";
import { getBuildId } from "@/lib/build-info";
import "./globals.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "CarTrust — Buy Used Cars With Confidence | Belagavi",
    template: "%s | CarTrust",
  },
  description:
    "CarTrust helps first-time used-car buyers in Belagavi, Karnataka with 80–160 point physical inspections, document review, indicative price evaluation, maintenance estimates and a professional PDF report.",
  keywords: [
    "used car inspection Belagavi",
    "pre purchase car inspection Karnataka",
    "used car verification Belagavi",
    "car inspection report",
    "second hand car inspection",
  ],
  authors: [{ name: "CarTrust" }],
  openGraph: {
    type: "website",
    locale: "en_IN",
    siteName: "CarTrust",
    title: "CarTrust — Buy Used Cars With Confidence",
    description:
      "Physical used-car inspections, document review, indicative price evaluation and maintenance estimates for buyers in Belagavi, Karnataka.",
    url: siteUrl,
  },
  twitter: {
    card: "summary_large_image",
    title: "CarTrust — Buy Used Cars With Confidence",
    description:
      "Physical used-car inspections and buyer assistance in Belagavi, Karnataka. Verified facts, clearly labelled estimates.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  themeColor: "#081c2c",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  const buildId = getBuildId();

  return (
    <html lang="en-IN">
      <body className="bg-white text-slate-900 antialiased">
        <DeploymentGuard buildId={buildId} />
        {children}
      </body>
    </html>
  );
}
