import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container-page flex min-h-[70vh] flex-col items-center justify-center py-16 text-center">
      <p className="eyebrow">404</p>
      <h1 className="mt-3 text-3xl font-semibold">This page is not on the route</h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-600">
        The page you were looking for does not exist, or it belongs to a protected dashboard you do not have access to.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link href="/" className="btn-primary">Back to home</Link>
        <Link href="/contact" className="btn-secondary">Contact support</Link>
      </div>
    </div>
  );
}
