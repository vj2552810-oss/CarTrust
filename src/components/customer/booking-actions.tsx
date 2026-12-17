"use client";

import { ActionForm, CheckboxField, SelectField, TextAreaField } from "@/components/forms/action-form";
import { cancelBookingAction, requestHistoryCheckAction } from "@/app/(customer)/dashboard/actions";

export function CancelBookingForm({ bookingId }: { bookingId: string }) {
  return (
    <ActionForm action={cancelBookingAction} submitLabel="Cancel booking" submitClassName="btn border border-rose-300 text-rose-700 hover:bg-rose-50" pendingLabel="Cancelling…">
      <input type="hidden" name="bookingId" value={bookingId} />
      <TextAreaField
        name="reason"
        label="Reason for cancellation"
        rows={3}
        placeholder="Tell us why so we can improve (optional)."
        hint="Cancelling releases the slot. Refunds, where applicable, are handled manually by our team."
      />
    </ActionForm>
  );
}

export function HistoryConsentForm({ bookingId, consented }: { bookingId: string; consented: boolean }) {
  return (
    <ActionForm action={requestHistoryCheckAction} submitLabel="Record consent" pendingLabel="Recording…" resetOnSuccess={false}>
      <input type="hidden" name="bookingId" value={bookingId} />
      <CheckboxField
        name="consent"
        defaultChecked={consented}
        label="I consent to CarTrust requesting authorised vehicle history information for this booking, where a provider is available. I understand that unavailable data will be shown as unavailable and will never be invented."
      />
    </ActionForm>
  );
}

export function SimpleActionForm({
  action,
  hidden,
  submitLabel,
  className,
  children,
}: {
  action: (state: { ok: boolean; message?: string }, formData: FormData) => Promise<{ ok: boolean; message?: string }>;
  hidden: Record<string, string>;
  submitLabel: string;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <ActionForm action={action} submitLabel={submitLabel} submitClassName={className ?? "btn-secondary"}>
      {Object.entries(hidden).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      {children}
    </ActionForm>
  );
}

export function TicketReplyForm({ ticketId }: { ticketId: string }) {
  return (
    <ActionForm action={async (state, formData) => {
      const { replyTicketAction } = await import("@/app/(customer)/dashboard/actions");
      return replyTicketAction(state, formData);
    }} submitLabel="Send reply" pendingLabel="Sending…" resetOnSuccess>
      <input type="hidden" name="ticketId" value={ticketId} />
      <TextAreaField name="message" label="Your reply" rows={3} required />
    </ActionForm>
  );
}

export function StatusSelectForm({
  action,
  bookingId,
  options,
  defaultValue,
  submitLabel,
}: {
  action: (state: { ok: boolean; message?: string }, formData: FormData) => Promise<{ ok: boolean; message?: string }>;
  bookingId: string;
  options: { value: string; label: string }[];
  defaultValue: string;
  submitLabel: string;
}) {
  return (
    <ActionForm action={action} submitLabel={submitLabel} pendingLabel="Updating…" resetOnSuccess={false}>
      <input type="hidden" name="bookingId" value={bookingId} />
      <SelectField name="status" label="New status" options={options} defaultValue={defaultValue} required />
      <TextAreaField name="note" label="Note (optional)" rows={2} />
    </ActionForm>
  );
}
