"use client";

import { createContext, useContext, useActionState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";

import { Alert, Field } from "@/components/ui";
import type { ActionState } from "@/lib/validation";

const initialState: ActionState = { ok: false };

type FieldContextValue = { errors: Record<string, string> };

const FieldContext = createContext<FieldContextValue>({ errors: {} });

export function SubmitButton({
  label,
  pendingLabel = "Please wait…",
  className = "btn-primary",
  disabled = false,
}: {
  label: string;
  pendingLabel?: string;
  className?: string;
  disabled?: boolean;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending || disabled}>
      {pending ? pendingLabel : label}
    </button>
  );
}

export function ActionForm({
  action,
  children,
  submitLabel,
  submitClassName = "btn-primary",
  pendingLabel = "Saving…",
  successMessage,
  footer,
  hideSubmit = false,
  resetOnSuccess = false,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  children: ReactNode;
  submitLabel: string;
  submitClassName?: string;
  pendingLabel?: string;
  successMessage?: string;
  footer?: ReactNode;
  hideSubmit?: boolean;
  resetOnSuccess?: boolean;
}) {
  const [state, formAction] = useActionState(action, initialState);

  return (
    <FieldContext.Provider value={{ errors: state.fieldErrors ?? {} }}>
      <form action={formAction} className="space-y-5" key={resetOnSuccess && state.ok ? "reset" : "form"}>
        {state.message ? (
          <Alert tone={state.ok ? "success" : "error"}>{state.message}</Alert>
        ) : successMessage && state.ok ? (
          <Alert tone="success">{successMessage}</Alert>
        ) : null}
        {children}
        {hideSubmit ? null : (
          <div className="flex flex-wrap items-center gap-3">
            <SubmitButton label={submitLabel} pendingLabel={pendingLabel} className={submitClassName} />
            {footer}
          </div>
        )}
      </form>
    </FieldContext.Provider>
  );
}

function useFieldErrors() {
  return useContext(FieldContext).errors;
}

type BaseFieldProps = {
  name: string;
  label: string;
  hint?: string;
  required?: boolean;
  defaultValue?: string | number | null;
  placeholder?: string;
  className?: string;
};

export function TextField({
  name,
  label,
  hint,
  required,
  defaultValue,
  placeholder,
  className,
  type = "text",
  autoComplete,
  min,
  max,
  step,
  inputMode,
  list,
  disabled,
}: BaseFieldProps & {
  type?: string;
  autoComplete?: string;
  min?: number | string;
  max?: number | string;
  step?: number | string;
  inputMode?: "text" | "numeric" | "tel" | "email" | "url";
  list?: string;
  disabled?: boolean;
}) {
  const errors = useFieldErrors();
  return (
    <Field label={label} htmlFor={name} hint={hint} error={errors[name]} required={required} className={className}>
      <input
        id={name}
        name={name}
        type={type}
        autoComplete={autoComplete}
        required={required}
        disabled={disabled}
        placeholder={placeholder}
        defaultValue={defaultValue ?? ""}
        min={min}
        max={max}
        step={step}
        inputMode={inputMode}
        list={list}
        className={`field ${errors[name] ? "field-error" : ""}`}
      />
    </Field>
  );
}

export function TextAreaField({
  name,
  label,
  hint,
  required,
  defaultValue,
  placeholder,
  className,
  rows = 4,
}: BaseFieldProps & { rows?: number }) {
  const errors = useFieldErrors();
  return (
    <Field label={label} htmlFor={name} hint={hint} error={errors[name]} required={required} className={className}>
      <textarea
        id={name}
        name={name}
        rows={rows}
        required={required}
        placeholder={placeholder}
        defaultValue={defaultValue ?? ""}
        className={`field ${errors[name] ? "field-error" : ""}`}
      />
    </Field>
  );
}

export function SelectField({
  name,
  label,
  hint,
  required,
  defaultValue,
  options,
  className,
  placeholder = "Select…",
}: BaseFieldProps & { options: { value: string; label: string }[]; placeholder?: string }) {
  const errors = useFieldErrors();
  return (
    <Field label={label} htmlFor={name} hint={hint} error={errors[name]} required={required} className={className}>
      <select
        id={name}
        name={name}
        required={required}
        defaultValue={defaultValue ? String(defaultValue) : ""}
        className={`field ${errors[name] ? "field-error" : ""}`}
      >
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </Field>
  );
}

export function CheckboxField({
  name,
  label,
  hint,
  defaultChecked,
}: {
  name: string;
  label: string;
  hint?: string;
  defaultChecked?: boolean;
}) {
  const errors = useFieldErrors();
  return (
    <div>
      <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-3">
        <input
          type="checkbox"
          name={name}
          defaultChecked={defaultChecked}
          className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
        />
        <span className="text-sm leading-relaxed text-slate-700">{label}</span>
      </label>
      {hint ? <p className="hint">{hint}</p> : null}
      {errors[name] ? <p className="mt-1 text-xs font-medium text-rose-600">{errors[name]}</p> : null}
    </div>
  );
}

export function FileField({
  name,
  label,
  hint,
  accept,
  required,
  multiple,
}: {
  name: string;
  label: string;
  hint?: string;
  accept?: string;
  required?: boolean;
  multiple?: boolean;
}) {
  const errors = useFieldErrors();
  return (
    <Field label={label} htmlFor={name} hint={hint} error={errors[name]} required={required}>
      <input
        id={name}
        name={name}
        type="file"
        accept={accept}
        required={required}
        multiple={multiple}
        className="block w-full cursor-pointer rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-navy-900 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-navy-800"
      />
    </Field>
  );
}

export function InlineError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="text-sm font-medium text-rose-600">{message}</p>;
}
