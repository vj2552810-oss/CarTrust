import type { MetadataRoute } from "next";

import { db } from "@/db";
import { blogPosts } from "@/db/schema";
import { business } from "@/lib/business";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = business.siteUrl.replace(/\/$/, "");
  const staticRoutes = [
    "",
    "/services",
    "/how-it-works",
    "/pricing",
    "/sample-report",
    "/about",
    "/blog",
    "/faq",
    "/contact",
    "/privacy",
    "/terms",
  ].map((route) => ({
    url: `${base}${route}`,
    lastModified: new Date(),
    changeFrequency: (route === "" ? "weekly" : "monthly") as "weekly" | "monthly",
    priority: route === "" ? 1 : route === "/pricing" || route === "/services" ? 0.9 : 0.7,
  }));

  let postRoutes: MetadataRoute.Sitemap = [];
  try {
    const postsPromise = db.select().from(blogPosts).where(eq(blogPosts.isPublished, true));
    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error("Sitemap database timeout")), 3000)
    );
    const posts = await Promise.race([postsPromise, timeoutPromise]);
    postRoutes = posts.map((post) => ({
      url: `${base}/blog/${post.slug}`,
      lastModified: post.publishedAt,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    }));
  } catch {
    postRoutes = [];
  }

  return [...staticRoutes, ...postRoutes];
}
