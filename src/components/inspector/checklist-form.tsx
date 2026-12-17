"use client";

import { ActionForm } from "@/components/forms/action-form";
import type { InspectionCategory, InspectionItem } from "@/db/schema";

const STATUS_OPTIONS = [
  { value: "pass", label: "Pass" },
  { value: "attention", label: "Attention" },
  { value: "fail", label: "Fail" },
  { value: "not_checked", label: "Not checked" },
];

const STATUS_ACTIVE: Record<string, string> = {
  pass: "border-emerald-500 bg-emerald-50 text-emerald-800",
  attention: "border-amber-500 bg-amber-50 text-amber-900",
  fail: "border-rose-500 bg-rose-50 text-rose-800",
  not_checked: "border-slate-300 bg-slate-50 text-slate-700",
};

type ResultMap = Record<string, { status: string; notes: string | null; hasEvidence: boolean }>;

export function ChecklistForm({
  bookingId,
  categories,
  items,
  results,
  action,
}: {
  bookingId: string;
  categories: InspectionCategory[];
  items: InspectionItem[];
  results: ResultMap;
  action: (state: { ok: boolean; message?: string }, formData: FormData) => Promise<{ ok: boolean; message?: string }>;
}) {
  return (
    <ActionForm action={action} submitLabel="Save checklist progress" pendingLabel="Saving checklist…" successMessage="Checklist saved.">
      <input type="hidden" name="bookingId" value={bookingId} />
      {categories.map((category) => {
        const categoryItems = items.filter((item) => item.categoryId === category.id);
        if (!categoryItems.length) return null;
        const checked = categoryItems.filter((item) => results[item.id] && results[item.id].status !== "not_checked").length;
        return (
          <fieldset key={category.id} className="rounded-2xl border border-slate-200 p-4">
            <legend className="px-2 text-sm font-semibold text-navy-950">
              {category.name}{" "}
              <span className="text-xs font-normal text-slate-500">
                ({checked}/{categoryItems.length} recorded)
              </span>
            </legend>
            <p className="mb-3 text-xs text-slate-500">{category.description}</p>
            <div className="space-y-4">
              {categoryItems.map((item) => {
                const current = results[item.id];
                const selected = current?.status ?? "not_checked";
                return (
                  <div key={item.id} className="rounded-xl border border-slate-200 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-navy-950">
                          <span className="mr-2 font-mono text-xs text-slate-400">{item.code}</span>
                          {item.label}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">{item.helpText}</p>
                      </div>
                      {item.requiresEvidence ? (
                        <span className="badge bg-slate-100 text-slate-600 ring-slate-200">Evidence expected</span>
                      ) : null}
                    </div>

                    <div className="mt-3 grid gap-2 sm:grid-cols-4">
                      {STATUS_OPTIONS.map((option) => (
                        <label
                          key={option.value}
                          className={`flex cursor-pointer items-center justify-center gap-2 rounded-lg border px-2 py-2 text-xs font-semibold transition-colors ${
                            selected === option.value ? STATUS_ACTIVE[option.value] : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                          }`}
                        >
                          <input
                            type="radio"
                            name={`status:${item.id}`}
                            value={option.value}
                            defaultChecked={selected === option.value}
                            className="sr-only"
                          />
                          {option.label}
                        </label>
                      ))}
                    </div>

                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="label text-xs" htmlFor={`notes:${item.id}`}>
                          Observation / note
                        </label>
                        <textarea
                          id={`notes:${item.id}`}
                          name={`notes:${item.id}`}
                          rows={2}
                          defaultValue={current?.notes ?? ""}
                          placeholder="Required for Attention and Fail. Be specific and factual."
                          className="field text-xs"
                        />
                      </div>
                      <div>
                        <label className="label text-xs" htmlFor={`evidence:${item.id}`}>
                          Evidence photo {current?.hasEvidence ? "(already attached)" : ""}
                        </label>
                        <input
                          id={`evidence:${item.id}`}
                          name={`evidence:${item.id}`}
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="block w-full cursor-pointer rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-700 file:mr-2 file:rounded-md file:border-0 file:bg-navy-900 file:px-2 file:py-1 file:text-[11px] file:font-semibold file:text-white"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </fieldset>
        );
      })}
    </ActionForm>
  );
}
