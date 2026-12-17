import type { Metadata } from "next";
import Link from "next/link";
import { asc, eq } from "drizzle-orm";

import { CtaBand } from "@/components/site/cta-band";
import { Alert, PageHeader } from "@/components/ui";
import { db } from "@/db";
import { faqs } from "@/db/schema";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Frequently asked questions",
  description:
    "Answers about CarTrust used-car inspections in Belagavi: what we check, how price and maintenance estimates work, history access, payments, documents and privacy.",
  alternates: { canonical: "/faq" },
};

export default async function FaqPage() {
  let rows: (typeof faqs.$inferSelect)[] = [];
  let dataWarning = false;
  try {
    rows = await db
      .select()
      .from(faqs)
      .where(eq(faqs.isPublished, true))
      .orderBy(asc(faqs.sortOrder));
  } catch (error) {
    dataWarning = true;
    console.error("[cartrust] faq query failed", error);
  }

  const grouped = rows.reduce<Record<string, typeof rows>>((acc, row) => {
    acc[row.category] = acc[row.category] ?? [];
    acc[row.category].push(row);
    return acc;
  }, {});

  return (
    <>
      <PageHeader
        eyebrow="FAQ"
        title="Questions buyers ask before booking"
        description="Straight answers about what an inspection covers, how our estimates are built and where our data comes from. If something is unclear, ask us directly."
      />

      <section className="container-page py-14">
        {dataWarning ? (
          <div className="mb-6">
            <Alert tone="warning" title="FAQ content temporarily unavailable">
              We could not reach the database. Please try again shortly, or contact the Belagavi team directly.
            </Alert>
          </div>
        ) : null}
        <div className="grid gap-10 lg:grid-cols-[220px_1fr]">
          <nav aria-label="FAQ categories" className="space-y-1 text-sm">
            {Object.keys(grouped).map((category) => (
              <a
                key={category}
                href={`#${category.toLowerCase().replace(/\s+/g, "-")}`}
                className="block rounded-lg px-3 py-2 font-medium text-slate-600 hover:bg-slate-100 hover:text-navy-950"
              >
                {category}
              </a>
            ))}
          </nav>

          <div className="space-y-10">
            {Object.entries(grouped).map(([category, items]) => (
              <div key={category} id={category.toLowerCase().replace(/\s+/g, "-")} className="scroll-mt-24">
                <h2 className="text-xl font-semibold">{category}</h2>
                <div className="mt-4 space-y-3">
                  {items.map((item) => (
                    <details key={item.id} className="card group p-5">
                      <summary className="cursor-pointer list-none text-sm font-semibold text-navy-950">
                        <span className="flex items-start justify-between gap-3">
                          {item.question}
                          <span aria-hidden className="text-slate-400 group-open:hidden">+</span>
                          <span aria-hidden className="hidden text-slate-400 group-open:inline">−</span>
                        </span>
                      </summary>
                      <p className="mt-3 text-sm leading-relaxed text-slate-600">{item.answer}</p>
                    </details>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card mt-12 flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-semibold">Still unsure?</h2>
            <p className="mt-1 text-sm text-slate-600">
              Our Belagavi team answers booking and inspection questions Monday to Saturday, 09:00–19:00.
            </p>
          </div>
          <div className="flex gap-3">
            <Link href="/contact" className="btn-secondary">Contact us</Link>
            <Link href="/register" className="btn-primary">Book inspection</Link>
          </div>
        </div>
      </section>

      <CtaBand primaryLabel="Start your booking" />
    </>
  );
}
