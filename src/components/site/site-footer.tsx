import Link from "next/link";

export function SiteFooter({ supportEmail, supportPhone }: { supportEmail: string; supportPhone: string }) {
  return (
    <footer className="border-t border-navy-800 bg-navy-950 text-slate-300">
      <div className="container-page grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-sm font-bold text-navy-900">
              CT
            </span>
            <span className="text-lg font-semibold text-white">CarTrust</span>
          </div>
          <p className="mt-4 text-sm leading-relaxed">
            Buy Used Cars With Confidence. Physical inspections, document review and clear reporting for first-time buyers in
            Belagavi, Karnataka.
          </p>
          <p className="mt-4 text-xs leading-relaxed text-slate-400">
            CarTrust inspections are visual and functional condition assessments. They are not mechanical diagnoses,
            warranties or guarantees.
          </p>
        </div>

        <div>
          <h2 className="text-sm font-semibold text-white">Platform</h2>
          <ul className="mt-4 space-y-2 text-sm">
            <li><Link href="/services" className="hover:text-white">Services</Link></li>
            <li><Link href="/how-it-works" className="hover:text-white">How it works</Link></li>
            <li><Link href="/pricing" className="hover:text-white">Pricing</Link></li>
            <li><Link href="/sample-report" className="hover:text-white">Sample report</Link></li>
            <li><Link href="/faq" className="hover:text-white">FAQs</Link></li>
          </ul>
        </div>

        <div>
          <h2 className="text-sm font-semibold text-white">Company</h2>
          <ul className="mt-4 space-y-2 text-sm">
            <li><Link href="/about" className="hover:text-white">About CarTrust</Link></li>
            <li><Link href="/blog" className="hover:text-white">Buyer guides</Link></li>
            <li><Link href="/contact" className="hover:text-white">Contact</Link></li>
            <li><Link href="/privacy" className="hover:text-white">Privacy policy</Link></li>
            <li><Link href="/terms" className="hover:text-white">Terms of service</Link></li>
          </ul>
        </div>

        <div>
          <h2 className="text-sm font-semibold text-white">Belagavi office</h2>
          <ul className="mt-4 space-y-2 text-sm">
            <li>College Road, Belagavi</li>
            <li>Karnataka 590001, India</li>
            <li>
              <a href={`tel:${supportPhone.replace(/\s/g, "")}`} className="hover:text-white">{supportPhone}</a>
            </li>
            <li>
              <a href={`mailto:${supportEmail}`} className="hover:text-white">{supportEmail}</a>
            </li>
            <li className="text-slate-400">Mon–Sat, 09:00–19:00 IST</li>
          </ul>
          <Link href="/register" className="btn-primary btn-sm mt-5">Book an inspection</Link>
        </div>
      </div>

      <div className="border-t border-navy-800">
        <div className="container-page flex flex-col gap-2 py-5 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} CarTrust. All rights reserved.</p>
          <p>Launch city: Belagavi, Karnataka · Serving North Karnataka</p>
        </div>
      </div>
    </footer>
  );
}
