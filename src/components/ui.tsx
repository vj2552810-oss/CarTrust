import Link from "next/link";
import type { ReactNode } from "react";

import {
  BOOKING_STATUS_LABELS,
  INSPECTION_STATUS_LABELS,
  INSPECTION_STATUS_STYLES,
  RISK_LABELS,
  RISK_STYLES,
} from "@/lib/status";

export function Badge({
  children,
  tone = "slate",
}: {
  children: ReactNode;
  tone?: "slate" | "blue" | "green" | "amber" | "rose" | "navy";
}) {
  const tones: Record<string, string> = {
    slate: "bg-slate-100 text-slate-700 ring-slate-200",
    blue: "bg-brand-50 text-brand-700 ring-brand-200",
    green: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    amber: "bg-amber-50 text-amber-800 ring-amber-200",
    rose: "bg-rose-50 text-rose-700 ring-rose-200",
    navy: "bg-navy-900 text-white ring-navy-800",
  };
  return <span className={`badge ${tones[tone]}`}>{children}</span>;
}

export function StatusBadge({ status }: { status: string }) {
  const tone =
    status === "completed"
      ? "green"
      : status === "cancelled"
        ? "rose"
        : status === "new"
          ? "amber"
          : "blue";
  return <Badge tone={tone}>{BOOKING_STATUS_LABELS[status] ?? status}</Badge>;
}

export function InspectionStatusBadge({ status }: { status: string }) {
  return (
    <span className={`badge ${INSPECTION_STATUS_STYLES[status] ?? INSPECTION_STATUS_STYLES.not_checked}`}>
      {INSPECTION_STATUS_LABELS[status] ?? status}
    </span>
  );
}

export function RiskBadge({ level }: { level: string }) {
  return (
    <span className={`badge ${RISK_STYLES[level] ?? RISK_STYLES.unknown}`}>
      {RISK_LABELS[level] ?? level}
    </span>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "left",
  action,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  align?: "left" | "center";
  action?: ReactNode;
}) {
  return (
    <div
      className={`flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between ${
        align === "center" ? "text-center sm:text-center" : ""
      }`}
    >
      <div className={align === "center" ? "mx-auto max-w-2xl" : "max-w-3xl"}>
        {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
        <h2 className="mt-2 text-2xl font-semibold sm:text-3xl">{title}</h2>
        {description ? <p className="mt-3 text-base leading-relaxed text-slate-600">{description}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  children?: ReactNode;
}) {
  return (
    <div className="border-b border-slate-200 bg-gradient-to-b from-slate-50 to-white">
      <div className="container-page py-10 sm:py-12">
        {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
        <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">{title}</h1>
        {description ? <p className="mt-3 max-w-3xl text-base leading-relaxed text-slate-600">{description}</p> : null}
        {children ? <div className="mt-6">{children}</div> : null}
      </div>
    </div>
  );
}

export function Alert({
  tone = "info",
  title,
  children,
}: {
  tone?: "info" | "warning" | "error" | "success";
  title?: string;
  children: ReactNode;
}) {
  const styles: Record<string, string> = {
    info: "border-brand-200 bg-brand-50 text-brand-900",
    warning: "border-amber-200 bg-amber-50 text-amber-900",
    error: "border-rose-200 bg-rose-50 text-rose-900",
    success: "border-emerald-200 bg-emerald-50 text-emerald-900",
  };
  return (
    <div className={`rounded-xl border px-4 py-3 text-sm ${styles[tone]}`} role={tone === "error" ? "alert" : "status"}>
      {title ? <p className="font-semibold">{title}</p> : null}
      <div className={title ? "mt-1 leading-relaxed" : "leading-relaxed"}>{children}</div>
    </div>
  );
}

export function Field({
  label,
  htmlFor,
  hint,
  error,
  required,
  children,
  className = "",
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label className="label" htmlFor={htmlFor}>
        {label}
        {required ? <span className="ml-1 text-rose-600">*</span> : null}
      </label>
      {children}
      {hint ? <p className="hint">{hint}</p> : null}
      {error ? <p className="mt-1.5 text-xs font-medium text-rose-600">{error}</p> : null}
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  tone = "default",
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  tone?: "default" | "dark";
}) {
  return (
    <div className={`card p-5 ${tone === "dark" ? "border-navy-800 bg-navy-900" : ""}`}>
      <p className={`text-xs font-semibold tracking-wide uppercase ${tone === "dark" ? "text-brand-200" : "text-slate-500"}`}>
        {label}
      </p>
      <p className={`mt-2 text-2xl font-semibold ${tone === "dark" ? "text-white" : "text-navy-950"}`}>{value}</p>
      {hint ? <p className={`mt-1 text-xs ${tone === "dark" ? "text-slate-300" : "text-slate-500"}`}>{hint}</p> : null}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  actionLabel,
  actionHref,
  icon = "•",
}: {
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
  icon?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50/60 px-6 py-14 text-center">
      <span aria-hidden className="text-2xl">
        {icon}
      </span>
      <h3 className="mt-3 text-lg font-semibold">{title}</h3>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-600">{description}</p>
      {actionLabel && actionHref ? (
        <Link href={actionHref} className="btn-primary mt-5">
          {actionLabel}
        </Link>
      ) : null}
    </div>
  );
}

export function KeyValue({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-semibold tracking-wide text-slate-500 uppercase">{label}</dt>
      <dd className="mt-1 text-sm font-medium text-navy-950">{value}</dd>
    </div>
  );
}

export function DemoBanner() {
  return (
    <Alert tone="info" title="Demo environment">
      This environment contains clearly labelled fictional demo customers, vehicles, bookings and reports so you can explore
      every workflow. Nothing here is a real customer record or a real inspection result.
    </Alert>
  );
}
