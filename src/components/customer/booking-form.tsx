"use client";

import { ActionForm, CheckboxField, FileField, SelectField, TextAreaField, TextField } from "@/components/forms/action-form";
import { Alert } from "@/components/ui";
import { createBookingAction, uploadBookingFileAction } from "@/app/(customer)/dashboard/actions";
import { FUEL_TYPES, INSPECTION_TYPES, TIME_SLOTS, TRANSMISSIONS } from "@/lib/status";
import { formatInr } from "@/lib/format";
import type { PricingPackage, ServiceArea } from "@/db/schema";

const POPULAR_MODELS = [
  "Maruti Suzuki Alto",
  "Maruti Suzuki Swift",
  "Maruti Suzuki Wagon R",
  "Maruti Suzuki Baleno",
  "Maruti Suzuki Dzire",
  "Maruti Suzuki Ertiga",
  "Hyundai i20",
  "Hyundai Grand i10",
  "Hyundai Creta",
  "Hyundai Venue",
  "Hyundai Verna",
  "Honda City",
  "Honda Amaze",
  "Tata Nexon",
  "Tata Punch",
  "Tata Altroz",
  "Mahindra XUV300",
  "Mahindra Scorpio",
  "Mahindra Thar",
  "Toyota Innova Crysta",
  "Kia Seltos",
  "Kia Sonet",
  "Renault Kwid",
  "Volkswagen Virtus",
  "Skoda Slavia",
  "MG Hector",
];

export function BookingForm({
  packages,
  serviceAreas,
  defaultCity,
  defaultAddress,
  defaultPincode,
  today,
}: {
  packages: PricingPackage[];
  serviceAreas: ServiceArea[];
  defaultCity: string;
  defaultAddress: string;
  defaultPincode: string;
  today: string;
}) {
  return (
    <div className="space-y-6">
      <Alert tone="info" title="How this works">
        Your booking is created without payment in this environment. Our Belagavi team confirms the slot, assigns an inspector
        and records payment (cash or UPI) at the inspection. You can upload photos and documents after creating the booking.
      </Alert>

      <ActionForm action={createBookingAction} submitLabel="Create inspection booking" pendingLabel="Creating booking…">
        <fieldset className="space-y-5">
          <legend className="mb-1 text-base font-semibold text-navy-950">1. Choose a package</legend>
          <SelectField
            name="packageId"
            label="Inspection package"
            required
            placeholder="Select a package"
            options={packages.map((pkg) => ({
              value: pkg.id,
              label: `${pkg.name} — ${formatInr(pkg.priceInr)} (${pkg.checksCount}-point, ${pkg.turnaroundHours}h report)`,
            }))}
            hint="Package inclusions and stated exclusions are listed on the pricing page."
          />
        </fieldset>

        <fieldset className="space-y-5 border-t border-slate-200 pt-6">
          <legend className="mb-1 text-base font-semibold text-navy-950">2. Vehicle details</legend>
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField name="make" label="Make" required placeholder="Maruti Suzuki" list="make-options" />
            <TextField name="model" label="Model" required placeholder="Swift" list="model-options" />
            <datalist id="model-options">
              {POPULAR_MODELS.map((model) => (
                <option key={model} value={model} />
              ))}
            </datalist>
            <datalist id="make-options">
              {Array.from(new Set(POPULAR_MODELS.map((model) => model.split(" ").slice(0, -1).join(" ")))).map((make) => (
                <option key={make} value={make} />
              ))}
            </datalist>
            <TextField name="variant" label="Variant" placeholder="VDI / SX / ZX CVT" hint="Optional, but improves the price estimate." />
            <TextField
              name="year"
              label="Manufacturing year"
              type="number"
              min={1990}
              max={new Date().getFullYear() + 1}
              required
              placeholder={String(new Date().getFullYear() - 5)}
              inputMode="numeric"
            />
            <TextField
              name="registrationNumber"
              label="Registration number"
              placeholder="KA09AB1234"
              hint="Optional at booking, but required for document checks. Format: KA09AB1234."
            />
            <SelectField
              name="fuelType"
              label="Fuel type"
              options={FUEL_TYPES.map((value) => ({ value, label: value }))}
            />
            <SelectField
              name="transmission"
              label="Transmission"
              options={TRANSMISSIONS.map((value) => ({ value, label: value }))}
            />
            <TextField
              name="kilometres"
              label="Odometer reading (km)"
              type="number"
              min={0}
              required
              inputMode="numeric"
              placeholder="62400"
              hint="As displayed on the dashboard. We do not independently verify odometer authenticity."
            />
            <TextField name="colour" label="Colour" placeholder="Pearl Midnight Black" />
            <TextField name="ownerCount" label="Number of owners" type="number" min={1} max={8} placeholder="1" />
            <TextField
              name="askingPriceInr"
              label="Seller's asking price (₹)"
              type="number"
              min={0}
              inputMode="numeric"
              placeholder="525000"
              hint="Optional. Used to compare against the indicative range."
            />
          </div>
        </fieldset>

        <fieldset className="space-y-5 border-t border-slate-200 pt-6">
          <legend className="mb-1 text-base font-semibold text-navy-950">3. Seller details</legend>
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField name="sellerName" label="Seller name" required placeholder="Prakash Naik" />
            <TextField name="sellerPhone" label="Seller mobile" inputMode="tel" placeholder="98446 67777" />
            <TextField name="sellerRelationship" label="Relationship to the car" placeholder="Owner / family / agent" />
          </div>
        </fieldset>

        <fieldset className="space-y-5 border-t border-slate-200 pt-6">
          <legend className="mb-1 text-base font-semibold text-navy-950">4. Appointment and location</legend>
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField name="scheduledDate" label="Preferred inspection date" type="date" required defaultValue={today} min={today} />
            <SelectField
              name="timeSlot"
              label="Time slot"
              required
              options={TIME_SLOTS.map((slot) => ({ value: slot, label: slot }))}
              hint="Slots are confirmed by our team; the final slot may shift by 30 minutes."
            />
            <SelectField
              name="inspectionType"
              label="Inspection type"
              required
              defaultValue="seller_location"
              options={INSPECTION_TYPES.map((type) => ({ value: type.value, label: type.label }))}
            />
            <SelectField
              name="city"
              label="City"
              required
              defaultValue={defaultCity}
              options={serviceAreas.map((area) => ({
                value: area.city,
                label: area.isActive ? `${area.city} (live)` : `${area.city} (coming soon)`,
              }))}
            />
            <TextField name="state" label="State" required defaultValue="Karnataka" />
            <TextField name="pincode" label="Pincode" defaultValue={defaultPincode} placeholder="590010" inputMode="numeric" />
            <TextField
              name="addressLine"
              label="Inspection address"
              required
              className="sm:col-span-2"
              defaultValue={defaultAddress}
              placeholder="House / street / landmark, Belagavi"
              hint="Where the inspector should meet the seller."
            />
          </div>
          <TextAreaField
            name="customerNotes"
            label="Anything we should focus on?"
            rows={3}
            placeholder="e.g. seller mentioned a minor accident in 2022; please check the rear left door closely."
          />
        </fieldset>

        <fieldset className="space-y-4 border-t border-slate-200 pt-6">
          <legend className="mb-1 text-base font-semibold text-navy-950">5. Consent</legend>
          <CheckboxField
            name="consentHistoryCheck"
            label="I consent to CarTrust requesting authorised vehicle history information for this booking, where a provider is available. I understand unavailable data will be shown as unavailable."
            hint="Optional. No history data is ever invented, scraped or accessed without consent."
          />
          <CheckboxField
            name="consentTerms"
            label="I understand that the inspection is a visual and functional condition assessment — not a mechanical diagnosis, warranty or guarantee — and I accept the terms of service."
          />
        </fieldset>
      </ActionForm>
    </div>
  );
}

export function UploadForm({
  bookingId,
  kind,
}: {
  bookingId: string;
  kind: "photo" | "document";
}) {
  return (
    <ActionForm
      action={uploadBookingFileAction}
      submitLabel={kind === "photo" ? "Upload photo" : "Upload document"}
      pendingLabel="Uploading…"
      resetOnSuccess
    >
      <input type="hidden" name="bookingId" value={bookingId} />
      <input type="hidden" name="kind" value={kind} />
      {kind === "document" ? (
        <SelectField
          name="docType"
          label="Document type"
          required
          options={[
            { value: "rc", label: "Registration Certificate (RC)" },
            { value: "insurance", label: "Insurance policy" },
            { value: "puc", label: "PUC certificate" },
            { value: "service_history", label: "Service history / bills" },
            { value: "loan_noc", label: "Hypothecation / loan NOC" },
            { value: "seller_id", label: "Seller ID proof" },
            { value: "form_29_30", label: "Form 29 / 30" },
            { value: "other", label: "Other document" },
          ]}
        />
      ) : null}
      <FileField
        name="file"
        label={kind === "photo" ? "Photo (JPG, PNG or WEBP, max 6 MB)" : "Document (JPG, PNG, WEBP or PDF, max 10 MB)"}
        accept={kind === "photo" ? "image/jpeg,image/png,image/webp" : "image/jpeg,image/png,image/webp,application/pdf"}
        required
      />
    </ActionForm>
  );
}
