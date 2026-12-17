import type { Metadata } from "next";
import Link from "next/link";
import { desc, eq } from "drizzle-orm";

import { CtaBand } from "@/components/site/cta-band";
import { Alert, PageHeader } from "@/components/ui";
import { db } from "@/db";
import { blogPosts } from "@/db/schema";
import { formatDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Used-car buyer guides for Belagavi",
  description:
    "Practical guides from CarTrust on used-car documents, inspection reports, maintenance costs and buying confidently in Belagavi, Karnataka.",
  alternates: { canonical: "/blog" },
};

export default async function BlogIndexPage() {
  let posts: (typeof blogPosts.$inferSelect)[] = [];
  let dataWarning = false;
  try {
    posts = await db
      .select()
      .from(blogPosts)
      .where(eq(blogPosts.isPublished, true))
      .orderBy(desc(blogPosts.publishedAt));
  } catch (error) {
    dataWarning = true;
    console.error("[cartrust] blog index query failed", error);
  }

  return (
    <>
      <PageHeader
        eyebrow="Buyer guides"
        title="Read before you negotiate"
        description="Short, practical guides from the CarTrust inspection team. No sales fluff, no invented customer stories."
      />

      <section className="container-page py-12">
        {dataWarning ? (
          <div className="mb-6">
            <Alert tone="warning" title="Guides temporarily unavailable">
              We could not reach the database. Please try again shortly.
            </Alert>
          </div>
        ) : null}
        {posts.length === 0 ? (
          <p className="card p-8 text-center text-sm text-slate-600">Guides are being prepared. Check back soon.</p>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {posts.map((post) => (
              <Link key={post.id} href={`/blog/${post.slug}`} className="card group overflow-hidden">
                {post.coverImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={post.coverImage}
                    alt=""
                    className="h-44 w-full object-cover"
                    width={1200}
                    height={627}
                  />
                ) : null}
                <div className="p-5">
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <span className="font-semibold text-brand-600 uppercase">{post.category}</span>
                    <span className="text-slate-500">{formatDate(post.publishedAt)}</span>
                  </div>
                  <h2 className="mt-2 text-lg font-semibold group-hover:text-brand-700">{post.title}</h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{post.excerpt}</p>
                  <p className="mt-3 text-xs text-slate-500">
                    {post.author} · {post.readingMinutes} min read
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <CtaBand
        title="Put the reading into practice"
        description="A physical inspection turns general advice into evidence about the specific car you are considering."
        primaryLabel="Book an inspection"
      />
    </>
  );
}
