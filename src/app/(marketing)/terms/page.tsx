import type { Metadata } from "next";

import { PageHeader } from "@/components/ui";
import { business } from "@/lib/business";

export const metadata: Metadata = {
  title: "Terms of service",
  description:
    "CarTrust terms of service covering inspection scope, limitations, estimates, vehicle history consent, payments, acceptable use and liability.",
  alternates: { canonical: "/terms" },
};

const sections = [
  {
    title: "1. Service scope",
    body: `CarTrust provides used-car inspection, document review assistance, indicative price evaluation, maintenance cost estimation and buyer assistance in Belagavi, Karnataka. The exact scope depends on the package selected at the time of booking. Services are performed by trained field inspectors using a structured checklist.`,
  },
  {
    title: "2. Inspection is not a diagnosis or guarantee",
    body: `An inspection is a visual and functional condition assessment at a single point in time. It is not a mechanical diagnosis, an engineering certification, a warranty, an extended warranty, a guarantee of future reliability, or a guarantee that the vehicle is free from defects, accident damage, flood damage or odometer tampering. Internal engine, gearbox, differential, ECU and structural conditions cannot be confirmed by visual inspection. Where a test drive is not permitted or not safe, the related items are marked Not Checked.`,
  },
  {
    title: "3. Estimates are estimates",
    body: `Price ranges, repair cost ranges and maintenance estimates are indicative models built on stated assumptions, available data and typical independent garage rates in Belagavi. They are not appraisals, quotations, offers or guarantees of value. You should obtain independent quotes before committing to repairs or a purchase price.`,
  },
  {
    title: "4. Vehicle history data",
    body: `CarTrust accesses vehicle history, ownership, accident, loan or insurance-claim information only through authorised providers, only after you record explicit consent for a specific booking, and only where a lawful basis exists. We do not bypass access controls, scrape restricted systems, or generate history data. When a provider is unavailable or a record cannot be retrieved, the report states that the data is unavailable. Absence of adverse data is not proof that no adverse event occurred.`,
  },
  {
    title: "5. Customer responsibilities",
    body: `You agree to provide accurate vehicle, seller and location information; to ensure the seller or vehicle custodian permits the inspection and any test drive; to upload only documents you are lawfully entitled to share; and to use the platform lawfully. You must not upload malicious files, attempt to access another user's data, or attempt to bypass platform security.`,
  },
  {
    title: "6. Payments and refunds",
    body: `Prices are displayed in Indian Rupees (INR) and include the inspection and report for the selected package. Online payment is enabled only when a payment provider is configured with valid credentials. Until then, our team records payment (cash or UPI) at the inspection and updates the booking. Refunds, where applicable, are processed manually by the admin team and depend on the payment method used. Cancellations made before the inspector is dispatched may be eligible for a refund at our discretion.`,
  },
  {
    title: "7. Reports and intellectual property",
    body: `Reports are provided for your personal decision-making. You may share a report with a seller, lender or family member. You may not resell reports, present them as a certification from a statutory authority, or remove CarTrust attribution. Report content, checklist structure and software remain the intellectual property of CarTrust.`,
  },
  {
    title: "8. Limitation of liability",
    body: `To the maximum extent permitted by law, CarTrust is not liable for indirect, incidental or consequential loss, including loss arising from a purchase decision, undisclosed vehicle defects, third-party data inaccuracies, or reliance on estimates. Our total liability for any claim relating to an inspection is limited to the fee paid for that inspection.`,
  },
  {
    title: "9. Privacy",
    body: `Our collection and use of personal information is described in the Privacy Policy. By creating an account you consent to that processing. You can withdraw consent for optional processing at any time, although this may limit the services we can provide.`,
  },
  {
    title: "10. Demo data",
    body: `This deployment includes fictional demo customers, vehicles, bookings and reports. Demo records are labelled and are not real customer data or real inspection results.`,
  },
  {
    title: "11. Governing law",
    body: `These terms are governed by the laws of India. Courts in Belagavi, Karnataka have exclusive jurisdiction over disputes arising from the use of the platform.`,
  },
  {
    title: "12. Contact",
    body: `Questions about these terms: ${business.supportEmail} · ${business.supportPhone} · ${business.address}. Last updated: ${new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" })}.`,
  },
];

export default function TermsPage() {
  return (
    <>
      <PageHeader
        eyebrow="Legal"
        title="Terms of service"
        description="The scope, limits and responsibilities that apply when you book a CarTrust inspection or use the platform."
      />
      <div className="container-page max-w-3xl py-12">
        <div className="space-y-8">
          {sections.map((section) => (
            <section key={section.title}>
              <h2 className="text-lg font-semibold">{section.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-700">{section.body}</p>
            </section>
          ))}
        </div>
      </div>
    </>
  );
}
