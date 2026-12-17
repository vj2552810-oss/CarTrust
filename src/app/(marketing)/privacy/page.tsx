import type { Metadata } from "next";

import { PageHeader } from "@/components/ui";
import { business } from "@/lib/business";

export const metadata: Metadata = {
  title: "Privacy policy",
  description:
    "How CarTrust collects, uses, stores and protects customer, vehicle and inspection data. Includes consent for vehicle history checks and file storage practices.",
  alternates: { canonical: "/privacy" },
};

const sections = [
  {
    title: "1. Who we are",
    body: `CarTrust (${business.legalName}) operates a used-car inspection and buyer-assistance platform in Belagavi, Karnataka, India. This policy explains what personal information we collect, why we collect it, how long we keep it and the choices you have. Contact: ${business.supportEmail}.`,
  },
  {
    title: "2. Information we collect",
    body: `Account data: name, email address, mobile number, city and address details you choose to provide. Booking data: vehicle make, model, variant, manufacturing year, registration number, fuel type, transmission, odometer reading, seller name and contact details, inspection address, photographs and documents you upload, and support conversations. Technical data: session records with IP address and browser user agent, plus audit logs of administrative actions.`,
  },
  {
    title: "3. Why we use it",
    body: `To create and manage inspection bookings; to assign an inspector and perform the inspection; to generate and deliver reports; to provide customer support; to meet legal and accounting obligations; and to keep the platform secure. We do not sell personal data and we do not use vehicle or document data for advertising.`,
  },
  {
    title: "4. Vehicle history and consent",
    body: `Vehicle history, ownership, accident, loan and insurance-claim data are accessed only through authorised providers, only after you give explicit recorded consent for a specific booking, and only where a lawful basis exists. If no authorised provider is connected, the platform records the data as unavailable. We never scrape restricted government, insurer or RTO systems, and we never invent history data to fill a report.`,
  },
  {
    title: "5. File uploads and storage",
    body: `Photographs and documents are stored as private records and served only through authenticated routes after an authorisation check. Allowed file types are limited to JPG, PNG, WEBP and PDF, with per-file size limits. Customers can access their own files; inspectors can access files for jobs assigned to them; administrators can access files for operational and review purposes.`,
  },
  {
    title: "6. Who can see your information",
    body: `Your account and booking information is visible to you, the inspector assigned to your booking (limited to what they need for the inspection), and authorised CarTrust administrators. We share data with service providers only to operate the platform (for example hosting, email delivery or payment processing), under appropriate safeguards. We may disclose information where required by law.`,
  },
  {
    title: "7. Retention",
    body: `Account and booking records are retained while your account is active and for as long as needed for legal, accounting, dispute-resolution and audit purposes. Password reset tokens expire after 30 minutes. Sessions expire after 30 days and can be revoked by signing out or resetting your password. Inspection reports are retained so you can re-download them.`,
  },
  {
    title: "8. Security",
    body: `Passwords are stored as salted scrypt hashes and never in plain text. Sessions use random tokens stored as hashes in httpOnly, secure cookies. Server-side authorisation is enforced on every protected route and action. Sensitive actions such as sign-in, registration, booking creation and password reset are rate-limited. Administrative actions are written to an immutable audit log. No system is perfectly secure; if you believe your account is compromised, contact us immediately.`,
  },
  {
    title: "9. Your choices",
    body: `You can update your profile, request a copy of the data associated with your account, ask for correction of inaccurate data, or request deletion of your account, subject to our legal retention obligations. To exercise any of these rights, email ${business.supportEmail} from the address on your account.`,
  },
  {
    title: "10. Cookies",
    body: `We use a strictly necessary httpOnly session cookie to keep you signed in. We do not use advertising cookies or third-party trackers on the authenticated platform.`,
  },
  {
    title: "11. Demo environment",
    body: `This deployment contains clearly labelled fictional demo customers, vehicles, bookings and reports for evaluation. Demo records are not real people or real inspection results and should not be treated as verification of any vehicle.`,
  },
  {
    title: "12. Changes",
    body: `We may update this policy as the platform evolves. Material changes will be reflected on this page with a revised date. Last updated: ${new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" })}.`,
  },
];

export default function PrivacyPage() {
  return (
    <>
      <PageHeader
        eyebrow="Legal"
        title="Privacy policy"
        description="How CarTrust handles customer, vehicle and inspection information, including consent-based vehicle history access and private file storage."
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
