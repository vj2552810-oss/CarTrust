import Link from "next/link";

export function CtaBand({
  title = "Know the car before you pay for it",
  description = "Book a physical inspection in Belagavi. You get photo evidence, risk flags, document review and a report you can actually read.",
  primaryLabel = "Book an inspection",
  primaryHref = "/register",
  secondaryLabel = "See a sample report",
  secondaryHref = "/sample-report",
}: {
  title?: string;
  description?: string;
  primaryLabel?: string;
  primaryHref?: string;
  secondaryLabel?: string;
  secondaryHref?: string;
}) {
  return (
    <section className="container-page py-14">
      <div className="overflow-hidden rounded-3xl bg-navy-900 px-6 py-10 text-white sm:px-10 sm:py-12">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-semibold text-white sm:text-3xl">{title}</h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">{description}</p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link href={primaryHref} className="btn bg-white text-navy-900 hover:bg-slate-100">
              {primaryLabel}
            </Link>
            <Link href={secondaryHref} className="btn border border-white/30 text-white hover:bg-white/10">
              {secondaryLabel}
            </Link>
          </div>
        </div>
        <p className="mt-6 text-xs text-slate-400">
          Inspections are visual and functional assessments — not mechanical diagnoses, warranties or guarantees.
        </p>
      </div>
    </section>
  );
}

export function TrustStrip() {
  const items = [
    { label: "80–160 point checklist", detail: "Structured, evidence-backed" },
    { label: "Belagavi field team", detail: "Local inspectors, real photos" },
    { label: "Report in 12–48 hours", detail: "Depends on your package" },
    { label: "Estimates labelled", detail: "Never disguised as facts" },
  ];
  return (
    <div className="border-y border-slate-200 bg-slate-50">
      <div className="container-page grid grid-cols-2 gap-6 py-6 lg:grid-cols-4">
        {items.map((item) => (
          <div key={item.label}>
            <p className="text-sm font-semibold text-navy-950">{item.label}</p>
            <p className="mt-1 text-xs text-slate-600">{item.detail}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
