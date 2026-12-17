import Link from "next/link";
import { asc, desc, eq } from "drizzle-orm";

import { CtaBand, TrustStrip } from "@/components/site/cta-band";
import { Alert, Badge, SectionHeading } from "@/components/ui";
import { db } from "@/db";
import type { BlogPost, Faq, PricingPackage } from "@/db/schema";
import { blogPosts, faqs, pricingPackages } from "@/db/schema";
import { business } from "@/lib/business";
import { CHECKLIST_TEMPLATE } from "@/lib/checklist";
import { formatInr } from "@/lib/format";

export const dynamic = "force-dynamic";

const heroImage =
  "https://images.pexels.com/photos/28380935/pexels-photo-28380935.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200";
const processImage =
  "https://images.pexels.com/photos/40895146/pexels-photo-40895146.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200";

const services = [
  {
    title: "Physical inspection",
    description:
      "An 80–160 point checklist across exterior, interior, tyres, engine bay, visible mechanicals, electricals and documents — with photo evidence for anything that matters.",
    href: "/services#inspection",
  },
  {
    title: "Document review assistance",
    description:
      "We check the RC, insurance, PUC, hypothecation NOC and transfer forms for visible consistency, and flag missing or mismatched paperwork.",
    href: "/services#documents",
  },
  {
    title: "Indicative price evaluation",
    description:
      "A range based on age, kilometres, condition, city and comparable listings — always with the source, date, assumptions and confidence shown.",
    href: "/services#pricing",
  },
  {
    title: "Maintenance cost estimate",
    description:
      "A 12 and 36-month planning estimate built from age, mileage, service history and our inspection findings. Labelled as an estimate, never a quote.",
    href: "/services#maintenance",
  },
  {
    title: "Vehicle history, lawfully",
    description:
      "Designed to work with authorised vehicle-information providers. Access happens only with recorded consent — if data is unavailable, we say so.",
    href: "/services#history",
  },
  {
    title: "Buyer assistance",
    description:
      "Pre-purchase consultation, negotiation points drawn from evidence, and RTO transfer guidance for buyers in Belagavi.",
    href: "/services#assistance",
  },
];

const steps = [
  {
    number: "01",
    title: "Create your booking",
    description:
      "Add the car's make, model, year, registration, seller and location. Choose a package and a slot that suits you in Belagavi.",
  },
  {
    number: "02",
    title: "We confirm and assign",
    description:
      "Our operations team confirms the slot and assigns a field inspector. You see the status change in your dashboard.",
  },
  {
    number: "03",
    title: "Inspection on site",
    description:
      "The inspector works through the checklist, captures photographs, reviews documents and records test-drive notes where permitted.",
  },
  {
    number: "04",
    title: "Review and report",
    description:
      "A quality reviewer checks the draft. You get a structured PDF report with risk flags, repair estimates and buyer guidance.",
  },
];

const faqPreview = [
  {
    question: "Is an inspection a guarantee that the car has no problems?",
    answer: "No. It is a structured visual and functional assessment at one point in time. We list what could not be checked and flag what needs a specialist workshop.",
  },
  {
    question: "Do you check vehicle history and ownership?",
    answer: "Only through authorised providers, and only after recorded consent. If no provider is connected, the report states that data is unavailable — we never invent it.",
  },
  {
    question: "What areas around Belagavi do you cover?",
    answer: "Within a 25 km radius, including Nehru Nagar, Tilakwadi, Camp, Bauxite Road and Khanapur Road. Hubballi and Dharwad are coming soon.",
  },
  {
    question: "How is the price range calculated?",
    answer: "A transparent depreciation model plus a directional scan of comparable listings, adjusted for age, kilometres, condition and city. It is not an appraisal.",
  },
  {
    question: "Can I see a report before I book?",
    answer: "Yes — the sample report page shows the exact structure of a CarTrust report, clearly labelled as a demonstration.",
  },
];

export default async function HomePage() {
  let packages: PricingPackage[] = [];
  let posts: BlogPost[] = [];
  let faqRows: Faq[] = [];
  let dataWarning = false;

  try {
    [packages, posts, faqRows] = await Promise.all([
      db
        .select()
        .from(pricingPackages)
        .where(eq(pricingPackages.isActive, true))
        .orderBy(asc(pricingPackages.sortOrder)),
      db
        .select()
        .from(blogPosts)
        .where(eq(blogPosts.isPublished, true))
        .orderBy(desc(blogPosts.publishedAt))
        .limit(3),
      db
        .select()
        .from(faqs)
        .where(eq(faqs.isPublished, true))
        .orderBy(asc(faqs.sortOrder))
        .limit(5),
    ]);
  } catch (error) {
    // Keep the marketing homepage usable even if optional content tables are
    // unreachable. The rest of the site (and /api/health) still reports status.
    dataWarning = true;
    console.error("[cartrust] homepage content query failed", error);
  }

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "AutomotiveBusiness",
    name: business.name,
    description:
      "Used-car inspection, verification assistance and buyer support for first-time buyers in Belagavi, Karnataka.",
    url: business.siteUrl,
    telephone: business.supportPhone,
    email: business.supportEmail,
    address: {
      "@type": "PostalAddress",
      streetAddress: "College Road",
      addressLocality: business.launchCity,
      addressRegion: business.state,
      postalCode: business.pincode,
      addressCountry: "IN",
    },
    areaServed: ["Belagavi", "North Karnataka"],
    priceRange: "₹₹",
  };

  return (
    <>
      {dataWarning ? (
        <div className="container-page pt-6">
          <Alert tone="warning" title="Live content temporarily unavailable">
            Package pricing and buyer guides could not be loaded from PostgreSQL. The homepage is still available — check
            <code className="mx-1">DATABASE_URL</code>, run <code className="mx-1">npx drizzle-kit push</code> and verify
            <code className="mx-1">/api/health</code>.
          </Alert>
        </div>
      ) : null}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      {/* Hero */}
      <section className="relative overflow-hidden bg-navy-950 text-white">
        <div className="container-page grid items-center gap-12 py-16 lg:grid-cols-2 lg:py-24">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-brand-200">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Now inspecting in {business.launchCity}, {business.state}
            </div>
            <h1 className="mt-6 text-4xl font-semibold tracking-tight text-white sm:text-5xl">
              Buy Used Cars <span className="text-brand-300">With Confidence.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
              A physical, evidence-backed inspection of the car you are about to buy — with documents reviewed, price and
              maintenance estimates clearly labelled, and a report written in plain language.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/register" className="btn bg-white text-navy-950 hover:bg-slate-100">
                Book an inspection
              </Link>
              <Link href="/sample-report" className="btn border border-white/25 text-white hover:bg-white/10">
                See a sample report
              </Link>
            </div>
            <dl className="mt-10 grid grid-cols-2 gap-6 sm:grid-cols-3">
              <div>
                <dt className="text-xs tracking-wide text-slate-400 uppercase">Checklist depth</dt>
                <dd className="mt-1 text-lg font-semibold text-white">80–160 points</dd>
              </div>
              <div>
                <dt className="text-xs tracking-wide text-slate-400 uppercase">Report turnaround</dt>
                <dd className="mt-1 text-lg font-semibold text-white">12–48 hours</dd>
              </div>
              <div>
                <dt className="text-xs tracking-wide text-slate-400 uppercase">Starting at</dt>
                <dd className="mt-1 text-lg font-semibold text-white">{formatInr(999)}</dd>
              </div>
            </dl>
          </div>

          <div className="relative">
            <div className="overflow-hidden rounded-3xl border border-white/10 shadow-2xl">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={heroImage}
                alt="Pre-owned car in a premium showroom, the type of vehicle CarTrust inspects in Belagavi"
                className="h-[320px] w-full object-cover sm:h-[420px]"
                width={1200}
                height={627}
              />
            </div>
            <div className="card absolute -bottom-6 left-4 right-4 p-4 sm:left-8 sm:right-8">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">Sample report extract</p>
                  <p className="mt-1 text-sm font-semibold text-navy-950">2019 Maruti Suzuki Swift VDI</p>
                  <p className="text-xs text-slate-500">62,400 km · Belagavi · 2019</p>
                </div>
                <Badge tone="amber">Medium risk</Badge>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                {[
                  { label: "Pass", value: "71", tone: "text-emerald-600" },
                  { label: "Attention", value: "6", tone: "text-amber-600" },
                  { label: "Fail", value: "0", tone: "text-rose-600" },
                ].map((item) => (
                  <div key={item.label} className="rounded-lg bg-slate-50 px-2 py-2">
                    <p className={`text-base font-semibold ${item.tone}`}>{item.value}</p>
                    <p className="text-[10px] font-medium tracking-wide text-slate-500 uppercase">{item.label}</p>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-xs text-slate-500">
                Demonstration figures from fictional demo data. Not a real inspection.
              </p>
            </div>
          </div>
        </div>
      </section>

      <TrustStrip />

      {/* Honesty framing */}
      <section className="container-page py-16">
        <SectionHeading
          eyebrow="What this is"
          title="A structured second opinion, not a crystal ball"
          description="Used-car platforms promise certainty. We think first-time buyers deserve something more useful: evidence, clear limits and honest estimates."
        />
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {[
            {
              title: "What we check",
              points: [
                "Paint, panels, glass and visible accident repair",
                "Interior wear against the displayed odometer",
                "Tyres, wheels and visible brake condition",
                "Engine bay, fluid condition and cold-start behaviour",
                "Electricals, warning lights and safety systems",
                "Documents for visible consistency",
              ],
            },
            {
              title: "What we never claim",
              points: [
                "That a visual inspection is a mechanical diagnosis",
                "That a car is guaranteed problem-free",
                "That price or maintenance figures are exact",
                "That we accessed records without your consent",
                "That history data exists when it does not",
              ],
            },
            {
              title: "What you receive",
              points: [
                "Photo evidence for key findings",
                "Pass / Attention / Fail / Not Checked per item",
                "Document status with what is missing",
                "Indicative price range with assumptions",
                "12 and 36-month maintenance estimates",
                "Plain-language buyer guidance",
              ],
            },
          ].map((group) => (
            <div key={group.title} className="card p-6">
              <h3 className="text-lg font-semibold">{group.title}</h3>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-700">
                {group.points.map((point) => (
                  <li key={point} className="flex gap-2">
                    <span aria-hidden className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" />
                    <span className="leading-relaxed">{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="border-y border-slate-200 bg-slate-50">
        <div className="container-page py-16">
          <SectionHeading
            eyebrow="How it works"
            title="Four steps from booking to a report you can use"
            description="No guesswork about what happens next — the booking status in your dashboard maps exactly to these steps."
            action={
              <Link href="/how-it-works" className="btn-secondary btn-sm">
                Full process
              </Link>
            }
          />
          <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {steps.map((step) => (
              <div key={step.number} className="card p-6">
                <span className="text-sm font-semibold text-brand-600">{step.number}</span>
                <h3 className="mt-3 text-lg font-semibold">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{step.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Services */}
      <section id="services" className="container-page py-16">
        <SectionHeading
          eyebrow="Services"
          title="Everything a first-time buyer needs, in one place"
          description="Book one package and get the inspection, document review, price evaluation and maintenance estimate together."
          action={
            <Link href="/services" className="btn-secondary btn-sm">
              Explore services
            </Link>
          }
        />
        <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {services.map((service) => (
            <Link key={service.title} href={service.href} className="card group p-6 transition-colors hover:border-brand-300">
              <h3 className="text-lg font-semibold group-hover:text-brand-700">{service.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{service.description}</p>
              <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand-600">
                Learn more
                <span aria-hidden>→</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Inspection process */}
      <section className="border-y border-slate-200 bg-navy-950 text-white">
        <div className="container-page grid items-center gap-12 py-16 lg:grid-cols-2">
          <div>
            <p className="eyebrow text-brand-300">The inspection</p>
            <h2 className="mt-2 text-3xl font-semibold text-white">Eight categories. Every item recorded.</h2>
            <p className="mt-4 text-sm leading-relaxed text-slate-300 sm:text-base">
              Inspectors capture photographs for anything marked Attention or Fail, and for items where visual evidence is
              essential. Test-drive observations are recorded only when the seller permits it and it is safe and lawful.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              {CHECKLIST_TEMPLATE.map((category) => (
                <span
                  key={category.slug}
                  className="rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200"
                >
                  {category.name}
                </span>
              ))}
            </div>
            <p className="mt-6 rounded-xl border border-white/10 bg-white/5 p-4 text-xs leading-relaxed text-slate-300">
              <strong className="text-white">Limitations are stated, not hidden.</strong> A visual inspection cannot confirm
              internal engine, gearbox or structural condition. Reports list what could not be checked.
            </p>
          </div>
          <div className="overflow-hidden rounded-3xl border border-white/10">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={processImage}
              alt="Inspector reviewing a car engine during a used-car inspection"
              className="h-[280px] w-full object-cover sm:h-[360px]"
              width={1200}
              height={627}
            />
          </div>
        </div>
      </section>

      {/* Pricing preview */}
      <section className="container-page py-16">
        <SectionHeading
          eyebrow="Pricing"
          title="Clear packages, no hidden add-ons"
          description="Pay only after your booking is confirmed. Online payment is enabled when a payment provider is configured — until then our team records payment at the inspection."
          action={
            <Link href="/pricing" className="btn-secondary btn-sm">
              Compare packages
            </Link>
          }
        />
        <div className="mt-10 grid gap-5 lg:grid-cols-3">
          {packages.map((pkg) => (
            <div
              key={pkg.id}
              className={`card flex flex-col p-6 ${
                pkg.slug === "comprehensive" ? "border-brand-300 ring-1 ring-brand-200" : ""
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-semibold">{pkg.name}</h3>
                  <p className="mt-1 text-sm text-slate-600">{pkg.tagline}</p>
                </div>
                {pkg.slug === "comprehensive" ? <Badge tone="blue">Most chosen</Badge> : null}
              </div>
              <p className="mt-5 text-3xl font-semibold text-navy-950">{formatInr(pkg.priceInr)}</p>
              <p className="mt-1 text-xs text-slate-500">
                {pkg.checksCount}-point checklist · report in {pkg.turnaroundHours} hours
              </p>
              <ul className="mt-5 flex-1 space-y-2 text-sm text-slate-700">
                {(pkg.features ?? []).slice(0, 5).map((feature) => (
                  <li key={feature} className="flex gap-2">
                    <span aria-hidden className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" />
                    {feature}
                  </li>
                ))}
              </ul>
              <Link href="/register" className="btn-dark mt-6 w-full">
                Choose {pkg.name.split(" ")[0]}
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Trust / honesty */}
      <section className="border-y border-slate-200 bg-slate-50">
        <div className="container-page grid gap-10 py-16 lg:grid-cols-2">
          <div>
            <SectionHeading eyebrow="Trust" title="What we will never do" />
            <ul className="mt-6 space-y-3 text-sm text-slate-700">
              {[
                "Invent accident, ownership, loan or service history.",
                "Scrape restricted government or insurer systems.",
                "Display fabricated or paid customer testimonials.",
                "Present an estimate as a verified fact.",
                "Hide an unavailable data point behind vague wording.",
              ].map((item) => (
                <li key={item} className="flex gap-3">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-rose-100 text-xs font-bold text-rose-700">
                    ✕
                  </span>
                  <span className="leading-relaxed">{item}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="card p-6 sm:p-8">
            <h2 className="text-xl font-semibold">On customer testimonials</h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              We only publish feedback that we can verify against a completed inspection, and we never write testimonials on a
              customer&apos;s behalf. Until verified feedback is available, this section stays honest and empty rather than
              filled with invented quotes.
            </p>
            <div className="mt-5 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4">
              <p className="text-sm font-semibold text-navy-950">Verified testimonials: none published yet</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                CarTrust is launching in Belagavi. Real customer feedback will appear here once inspections have been delivered
                and the customer has agreed to share it.
              </p>
            </div>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <div>
                <p className="text-xs tracking-wide text-slate-500 uppercase">Launch city</p>
                <p className="mt-1 text-sm font-medium text-navy-950">Belagavi, Karnataka</p>
              </div>
              <div>
                <p className="text-xs tracking-wide text-slate-500 uppercase">Coverage</p>
                <p className="mt-1 text-sm font-medium text-navy-950">25 km radius</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Blog */}
      {posts.length ? (
        <section className="container-page py-16">
          <SectionHeading
            eyebrow="Buyer guides"
            title="Read before you negotiate"
            description="Practical, locally relevant guides written by the CarTrust team — no sales fluff."
            action={
              <Link href="/blog" className="btn-secondary btn-sm">
                All guides
              </Link>
            }
          />
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {posts.map((post) => (
              <Link key={post.id} href={`/blog/${post.slug}`} className="card group overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={post.coverImage ?? processImage}
                  alt=""
                  className="h-40 w-full object-cover"
                  width={1200}
                  height={627}
                />
                <div className="p-5">
                  <p className="text-xs font-semibold text-brand-600 uppercase">{post.category}</p>
                  <h3 className="mt-2 text-base font-semibold group-hover:text-brand-700">{post.title}</h3>
                  <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-600">{post.excerpt}</p>
                  <p className="mt-3 text-xs text-slate-500">{post.readingMinutes} min read</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {/* FAQ */}
      <section className="border-t border-slate-200 bg-slate-50">
        <div className="container-page grid gap-10 py-16 lg:grid-cols-[1fr_1.4fr]">
          <div>
            <SectionHeading
              eyebrow="Questions"
              title="The things buyers ask us first"
              description="If your question is not here, our team in Belagavi will answer it directly."
            />
            <Link href="/faq" className="btn-secondary mt-6">
              Read all FAQs
            </Link>
            <Link href="/contact" className="btn-ghost mt-3 block">
              Ask a question →
            </Link>
          </div>
          <div className="space-y-3">
            {(faqRows.length ? faqRows : faqPreview).map((item) => (
              <details key={item.question} className="card group p-5">
                <summary className="cursor-pointer list-none text-sm font-semibold text-navy-950 marker:hidden">
                  <span className="flex items-start justify-between gap-3">
                    {item.question}
                    <span aria-hidden className="text-slate-400 group-open:hidden">
                      +
                    </span>
                    <span aria-hidden className="hidden text-slate-400 group-open:inline">
                      −
                    </span>
                  </span>
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">{item.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
