# CarTrust — Buy Used Cars With Confidence

A complete used-car inspection, verification-assistance and buyer-support platform launching in **Belagavi, Karnataka, India**, built for first-time used-car buyers.

CarTrust separates **verified facts** (what an inspector observed), **estimates** (price, repair and maintenance ranges with stated assumptions) and **unknowns** (unavailable vehicle-history data, which is never invented).

---

## 1. What is implemented

| Area | Implementation |
| --- | --- |
| Public website | Home, Services, How it works, Pricing, Sample report, About, FAQ, Contact, Blog + articles, Privacy, Terms, 404, sitemap, robots, JSON-LD |
| Auth | Self-registration (customers), sign-in, sign-out, password reset request + reset, session persistence (30-day httpOnly hashed tokens), rate limiting, role guards on server layouts **and** server actions, edge cookie gate |
| Customer | Dashboard overview, new booking (vehicle/seller/appointment/documents), booking list + detail, photo & document upload, price/maintenance estimates, report view + PDF download, vehicle-history consent, cancellation, support tickets, profile |
| Inspection | 8 categories / 55 checklist items, Pass/Attention/Fail/Not checked per item, notes + evidence photo, cold-start & electrical checks, test-drive section, limitations printed everywhere |
| Inspector | Assigned jobs only, job detail with customer/car docs, checklist batch save, summary/risk, evidence uploads, report submission |
| Admin | Overview metrics, bookings + workflow enforcement, inspector assignment, users, inspectors (create/disable), report review/approve/return, packages & service areas, payments + manual receipting, support replies, settings, integration readiness, audit log |
| Reporting | Server-generated PDF (`pdf-lib`) with vehicle details, checklist, risk flags, document status, repair estimates, price & maintenance estimates, buyer guidance, limitations, photo evidence, provenance |
| Security | zod validation on all inputs, server-side authorization, private file storage (no `public/` uploads), MIME + size restrictions, sha256 hashing, rate limits, audit logs, httpOnly cookies, no secrets in client code |
| SEO | Per-page metadata, canonical URLs, semantic headings, `sitemap.xml`, `robots.txt`, `AutomotiveBusiness` JSON-LD, local Belagavi targeting |

### Deliberate setup states (no fake success)
- **Online payments**: not configured unless `RAZORPAY_KEY_ID` + `RAZORPAY_KEY_SECRET` exist. Bookings proceed without payment; admins record cash/UPI with a receipt.
- **Email / WhatsApp**: in-app notifications always work; external delivery only when provider credentials exist.
- **Vehicle history**: no provider connected ⇒ reports state data is **unavailable**. Consent is recorded; nothing is scraped or invented.
- **Testimonials**: none published, because we cannot verify real feedback yet. The page says so instead of inventing quotes.

---

## 2. Tech stack

- Next.js 16 (App Router, React Server Components, Server Actions)
- TypeScript (strict), Tailwind CSS v4
- PostgreSQL + Drizzle ORM (`drizzle-kit push`)
- `pdf-lib` for PDF generation, `zod` for validation, `tsx` for seeding

### Auth provider note
The sandbox runs against local PostgreSQL, so authentication is implemented as a self-contained, production-shaped provider:

- passwords hashed with **scrypt** (salted, timing-safe compare) — never stored in plain text
- random 32-byte session tokens, stored as **SHA-256 hashes** in `sessions`
- `httpOnly`, `SameSite=Lax`, `Secure` (production) cookies, 30-day expiry, revocable
- password reset tokens are single-use, hashed, and expire in 30 minutes
- rate limiting on sign-in, registration, booking creation, uploads, tickets and contact form
- server-side authorization on every layout/action/route handler, plus a middleware cookie gate

To migrate to **Supabase Auth**, replace `src/lib/auth.ts` (session creation/lookup) and keep the same `getSessionUser()` / `requireRole()` API; then enable Row Level Security policies per table. Example policies are in §6.

---

## 3. Project structure

```
src/
├─ middleware.ts                     # edge cookie gate for protected paths
├─ app/
│  ├─ layout.tsx  globals.css        # root shell + design tokens
│  ├─ sitemap.ts  robots.ts  not-found.tsx
│  ├─ (marketing)/                   # public website (header + footer layout)
│  │  ├─ page.tsx  services/  how-it-works/  pricing/  sample-report/
│  │  ├─ about/  faq/  contact/  blog/  privacy/  terms/
│  ├─ (auth)/
│  │  ├─ actions.ts                  # register/login/reset/sign-out
│  │  ├─ login/  register/  forgot-password/  reset-password/  admin/login/
│  ├─ (customer)/dashboard/          # buyer area (requireUser layout)
│  │  ├─ actions.ts  page.tsx  new-booking/  bookings/[id]/  bookings/[id]/report/
│  │  ├─ estimates/  profile/  support/
│  ├─ inspector/                     # inspector area (requireInspector layout)
│  │  ├─ actions.ts  page.tsx  schedule/  completed/  jobs/[id]/
│  ├─ admin/                         # admin area (requireAdmin layout)
│  │  ├─ actions.ts  page.tsx  bookings/  users/  inspectors/  reports/[id]/
│  │  ├─ services/  payments/  support/  settings/  audit/
│  └─ api/
│     ├─ health/route.ts             # DB healthcheck
│     ├─ files/[id]/route.ts         # authorized private file delivery
│     └─ reports/[id]/pdf/route.ts   # authorized PDF generation
├─ components/
│  ├─ ui.tsx  forms/action-form.tsx  dashboard/shell.tsx
│  ├─ site/{mobile-nav,site-footer,cta-band}.tsx
│  ├─ customer/{booking-form,booking-actions}.tsx
│  └─ inspector/checklist-form.tsx
├─ db/
│  ├─ index.ts  schema.ts  seed.ts
└─ lib/
   ├─ auth.ts status.ts validation.ts format.ts business.ts checklist.ts
   ├─ estimate.ts report.ts uploads.ts notifications.ts email.ts audit.ts
   └─ rate-limit.ts
```

---

## 4. Local setup

```bash
# 1. install dependencies
npm install

# 2. configure environment
cp .env.example .env        # DATABASE_URL is required

# 3. create the schema (Drizzle push, or run the SQL in §5)
npx drizzle-kit push

# 4. seed clearly-labelled fictional demo data
npx tsx src/db/seed.ts

# 5. run
npm run dev
```

### Demo accounts (fictional, demo data only)

| Role | Email | Password |
| --- | --- | --- |
| Customer | `aarav@example.com` | `Cartrust@123` |
| Customer | `sneha@example.com` | `Cartrust@123` |
| Inspector | `rakesh@cartrust.in` | `Cartrust@123` |
| Inspector | `meera@cartrust.in` | `Cartrust@123` |
| Admin | `admin@cartrust.in` | `Cartrust@123` |

Admin console: `/admin/login` (customer sign-in also redirects admins to `/admin`).

### Validation commands

```bash
npx next typegen
npx tsc --noEmit
npm run build
npm run start          # production server (port 3000)
```

---

## 5. Database schema / SQL

The canonical schema is `src/db/schema.ts` (Drizzle). Apply it with:

```bash
npx drizzle-kit push
```

Tables (all with FK constraints, indexes and timestamps):

`users`, `profiles`, `sessions`, `password_reset_tokens`, `vehicles`, `booking_counters`, `pricing_packages`, `service_areas`, `bookings`, `booking_status_history`, `files`, `vehicle_documents`, `inspection_categories`, `inspection_items`, `inspection_assignments`, `inspections`, `inspection_results`, `inspection_photos`, `reports`, `report_files`, `price_estimates`, `maintenance_estimates`, `vehicle_history_requests`, `payments`, `notifications`, `support_tickets`, `support_messages`, `audit_logs`, `settings`, `blog_posts`, `faqs`.

Enums: `user_role`, `booking_status`, `payment_status`, `inspection_result_status`, `risk_level`, `document_status`, `report_status`, `file_kind`, `ticket_status`, `history_status`.

Key relational constraints:

```sql
-- excerpts (full DDL is generated by drizzle-kit from src/db/schema.ts)
ALTER TABLE bookings
  ADD CONSTRAINT bookings_reference_unique UNIQUE (reference),
  ADD CONSTRAINT bookings_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  ADD CONSTRAINT bookings_vehicle_fk FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE RESTRICT,
  ADD CONSTRAINT bookings_package_fk FOREIGN KEY (package_id) REFERENCES pricing_packages(id) ON DELETE RESTRICT;

CREATE UNIQUE INDEX inspection_assignments_booking_unique ON inspection_assignments (booking_id);
CREATE UNIQUE INDEX inspection_results_unique ON inspection_results (inspection_id, item_id);
CREATE UNIQUE INDEX inspections_booking_unique ON inspections (booking_id);
CREATE INDEX bookings_user_idx ON bookings (user_id);
CREATE INDEX bookings_status_idx ON bookings (status);
CREATE INDEX files_booking_idx ON files (booking_id);
CREATE INDEX audit_logs_created_idx ON audit_logs (created_at);
```

**Booking workflow** (enforced in `src/lib/status.ts`):

```
new → confirmed → inspector_assigned → inspection_scheduled
    → inspection_in_progress → report_under_review → completed
plus: cancelled, rescheduled (and reopen from cancelled → new)
```

---

## 6. Supabase RLS (when you migrate auth)

```sql
-- customers can read their own bookings
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;
CREATE POLICY bookings_owner_select ON bookings
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY bookings_owner_insert ON bookings
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- inspectors only see assigned bookings
CREATE POLICY bookings_inspector_select ON bookings
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM inspection_assignments a
            WHERE a.booking_id = bookings.id AND a.inspector_id = auth.uid())
  );

-- admins full access via role claim
CREATE POLICY bookings_admin_all ON bookings
  USING ((auth.jwt() -> 'user_metadata' ->> 'role') = 'admin');

-- private files: never publicly readable
ALTER TABLE files ENABLE ROW LEVEL SECURITY;
CREATE POLICY files_owner ON files
  FOR SELECT USING (auth.uid() = uploaded_by_user_id);
```

Uploads in this build are stored as private DB records and streamed through `/api/files/[id]` after an authorization check — files are never placed in `public/`.

---

## 7. Environment variables

See `.env.example`. Required: `DATABASE_URL`. Optional integrations: `RESEND_API_KEY` + `EMAIL_FROM`, `WHATSAPP_API_TOKEN` + `WHATSAPP_PHONE_NUMBER_ID`, `RAZORPAY_KEY_ID` + `RAZORPAY_KEY_SECRET`, `VEHICLE_HISTORY_PROVIDER_URL` + `VEHICLE_HISTORY_API_KEY`, and Supabase keys if migrating. `NEXT_PUBLIC_SITE_URL` drives canonical URLs, sitemap and email links.

---

## 8. Deployment (Vercel)

1. Push the repository to GitHub and import it in Vercel.
2. Framework preset: **Next.js**. Build command `npm run build`, output default.
3. Add environment variables from `.env.example` (production `DATABASE_URL`, `NEXT_PUBLIC_SITE_URL=https://your-domain`).
4. Provision PostgreSQL (Vercel Postgres / Neon / Supabase) and run `npx drizzle-kit push` plus `npx tsx src/db/seed.ts` against it.
5. In the auth provider configuration, set production **Site URL** `https://your-domain` and add redirect URLs `https://your-domain/login`, `/reset-password`, `/admin/login`.
6. Configure a custom domain, then verify `/sitemap.xml`, `/robots.txt` and `/api/health`.
7. Confirm admin access only from authorised accounts; rotate all demo passwords before launch.

### Deployment consistency (avoiding "Server Action … was not found on the server")

Server Action IDs are content hashes that exist only inside one build output. The
error appears when a browser holds HTML/JS from build **A** while the server runs
build **B** — typically because a build ran while an old server was still serving,
because `.next` was replaced underneath a live process, or because HTML was cached
across deployments.

CarTrust guards against this in four ways:

1. **Clean, single-build pipeline** — `bash scripts/clean-build.sh` stops any
   process on the port, deletes `.next`, re-runs typegen, `tsc --noEmit` and
   `npm run build`, then verifies `.next/BUILD_ID` exists. Never run `next build`
   while a `next start` process is live.
2. **No cached HTML** — `next.config.ts` sends `Cache-Control: no-store` for all
   documents (static hashed assets stay immutable), so a page can never be reused
   from a previous deployment.
3. **Runtime build fingerprint** — `GET /api/version` returns the live
   `.next/BUILD_ID`. `DeploymentGuard` compares it with the build the tab was
   rendered with and reloads once (guarded by `sessionStorage`) on mismatch, on
   tab focus, and every 90 seconds.
4. **Graceful recovery** — `error.tsx` and `global-error.tsx` detect stale-action
   errors, explain the situation and reload the current build instead of failing.

Operational rules:
- Exactly **one** `next start` process per deployment. Do not keep test servers
  (`next start -p 3100`) alive during or after a build.
- If you see the error, do a hard refresh once (Ctrl/Cmd+Shift+R). The guard will
  also self-heal it on the next page focus.
- To confirm what is running: `curl -s localhost:3000/api/version` and compare
  with `cat .next/BUILD_ID`.

### Pre-launch checklist
- [ ] Demo data removed or clearly separated from production data
- [ ] Demo passwords rotated; admin MFA/SSO considered
- [ ] Payment provider keys set (or payment intentionally disabled)
- [ ] Email/WhatsApp providers verified (sender/domain approval)
- [ ] Authorised vehicle-history provider contract + consent wording reviewed by legal
- [ ] Privacy policy and terms reviewed for the operating entity
- [ ] Rate limiting moved to a shared store (Redis) for multi-instance deployments
- [ ] File storage moved to object storage with lifecycle rules (optional; DB storage works at launch scale)
- [ ] Backups + restore drill completed; audit log retention defined

---

## 9. Honest limits

- Inspections are visual/functional assessments — not mechanical diagnoses, warranties or guarantees.
- Price ranges are indicative models, not appraisals.
- Maintenance figures are planning estimates with stated assumptions.
- Vehicle history data is only shown when retrieved from an authorised provider after consent; otherwise it is displayed as unavailable.
- No fabricated testimonials, no invented verification results, no fake success messages.
