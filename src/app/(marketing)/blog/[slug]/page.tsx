import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { and, desc, eq, ne } from "drizzle-orm";

import { Badge } from "@/components/ui";
import { db } from "@/db";
import { blogPosts } from "@/db/schema";
import { formatDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const rows = await db.select().from(blogPosts).where(eq(blogPosts.slug, slug)).limit(1);
  const post = rows[0];
  if (!post) return { title: "Guide not found" };
  return {
    title: post.title,
    description: post.seoDescription ?? post.excerpt,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      title: post.title,
      description: post.seoDescription ?? post.excerpt,
      type: "article",
      publishedTime: post.publishedAt.toISOString(),
    },
  };
}

function renderBody(body: string) {
  const blocks = body.split(/\n{2,}/);
  return blocks.map((block, index) => {
    const trimmed = block.trim();
    if (trimmed.startsWith("## ")) {
      return (
        <h2 key={index} className="mt-8 mb-3 text-xl font-semibold">
          {trimmed.replace("## ", "")}
        </h2>
      );
    }
    if (/^\d+\.\s/.test(trimmed)) {
      const items = trimmed.split("\n").filter(Boolean);
      return (
        <ol key={index} className="mb-4 list-decimal space-y-2 pl-5 text-slate-700">
          {items.map((item, itemIndex) => (
            <li key={itemIndex}>{item.replace(/^\d+\.\s*/, "")}</li>
          ))}
        </ol>
      );
    }
    return (
      <p key={index} className="mb-4 leading-relaxed text-slate-700">
        {trimmed}
      </p>
    );
  });
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const rows = await db
    .select()
    .from(blogPosts)
    .where(and(eq(blogPosts.slug, slug), eq(blogPosts.isPublished, true)))
    .limit(1);
  const post = rows[0];
  if (!post) notFound();

  const related = await db
    .select()
    .from(blogPosts)
    .where(and(eq(blogPosts.isPublished, true), ne(blogPosts.id, post.id)))
    .orderBy(desc(blogPosts.publishedAt))
    .limit(2);

  return (
    <article className="container-page py-12">
      <nav aria-label="Breadcrumb" className="text-xs text-slate-500">
        <Link href="/" className="hover:underline">Home</Link> / <Link href="/blog" className="hover:underline">Buyer guides</Link>
      </nav>

      <div className="mx-auto mt-6 max-w-3xl">
        <Badge tone="blue">{post.category}</Badge>
        <h1 className="mt-3 text-3xl font-semibold sm:text-4xl">{post.title}</h1>
        <p className="mt-3 text-base leading-relaxed text-slate-600">{post.excerpt}</p>
        <p className="mt-4 text-xs text-slate-500">
          {post.author} · {formatDate(post.publishedAt)} · {post.readingMinutes} min read
        </p>

        {post.coverImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={post.coverImage}
            alt=""
            className="mt-6 h-64 w-full rounded-2xl object-cover"
            width={1200}
            height={627}
          />
        ) : null}

        <div className="mt-8 max-w-none">{renderBody(post.body)}</div>

        <div className="mt-10 rounded-2xl border border-slate-200 bg-slate-50 p-6">
          <h2 className="text-lg font-semibold">Want this checked on a real car?</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Book a physical inspection in Belagavi and get photo evidence, document review and a plain-language report.
          </p>
          <div className="mt-4 flex gap-3">
            <Link href="/register" className="btn-primary">Book inspection</Link>
            <Link href="/pricing" className="btn-secondary">See pricing</Link>
          </div>
        </div>

        {related.length ? (
          <div className="mt-10">
            <h2 className="text-lg font-semibold">More guides</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {related.map((item) => (
                <Link key={item.id} href={`/blog/${item.slug}`} className="card p-4 hover:border-brand-300">
                  <p className="text-xs font-semibold text-brand-600 uppercase">{item.category}</p>
                  <p className="mt-1 text-sm font-semibold">{item.title}</p>
                </Link>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </article>
  );
}
