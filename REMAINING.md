# Elyvate — Remaining Work

Only work that is **not done yet**, taken from the launch roadmap of 8 Dec 2026.
Done items from the roadmap are not repeated here.

**Owner key:** `[Me]` = code work I can do · `[You]` = needs your account, dashboard or decision · `[Both]` = you supply something, I wire it up.

Status: every line below is **not done** (⬜).

---

## Phase 0 — Decisions to lock first

Locked: no free trial (the switch exists in `rafiixr` and starts OFF), paid Pro and Business
as fixed-length passes, merchant keeps the order money, 50 merchants in month 1.

- ⬜ `[You]` **Domain:** which one? (`elyvateco.com` is assumed everywhere.)
- ⬜ `[You]` **Support channel:** a business email plus WhatsApp or Facebook page.
- ⬜ `[You]` **Legal identity:** your name or business name, address and phone for the Terms and Refund pages.
- ⬜ `[You]` **Hosting cost:** Vercel Hobby is free and does serve wildcard `*.domain`, but its terms allow personal use only. A shop platform is commercial, so the legal free option is a path address (`/store/name`) until Pro ($20/mo) or the first Pro payments cover it.

## Phase 1 — Domain and infrastructure

- ⬜ `[Both]` Buy the domain and add it to Vercel: apex, `www` redirect, and wildcard `*.domain`.
- ⬜ `[You]` Point the registrar at the Vercel nameservers, or delegate `_acme-challenge`.
- ⬜ `[Both]` Send `www` to the apex with a 308 redirect.
- ⬜ `[Me]` Fix the Vercel env vars and redeploy. `NEXT_PUBLIC_ROOT_DOMAIN` is still `elyvateco.runs-on.dev`, which you do not own:

  | Var | Should be |
  |---|---|
  | `NEXT_PUBLIC_ROOT_DOMAIN` | the real domain |
  | `NEXT_PUBLIC_APP_URL` | `https://` + the real domain |
  | `RESEND_FROM_EMAIL` / `RESEND_DOMAIN` | your verified domain |
  | `PAYMENT_SECRET_KEY` | generate once, never rotate |
  | `CRON_SECRET` | 32+ random characters |
  | `HEALTH_KEY` | 12+ random characters |
  | `PLATFORM_ADMIN_EMAILS` | your real admin email |
  | `FRAUD_API_KEY` / `FRAUD_DAILY_CAP` | only if you use the fraud checker |
  | `REQUIRE_EMAIL_CONFIRMATION` | `true` after the email phase |
  | `UDDOKTAPAY_API_KEY` | API key from the UddoktaPay dashboard (needs `payment:checkout` and `payment:verify`) |
  | `UDDOKTAPAY_BASE_URL` | `https://sandbox.uddoktapay.com` for tests, your own UddoktaPay address for live |
  | `UDDOKTAPAY_WEBHOOK_SECRET` | optional; extra check on the payment webhook |

- ⬜ `[You]` Supabase → Auth → URL configuration: site URL and redirect allow-list for the real domain and its subdomains.
- ⬜ `[You]` Run all SQL migrations on the production project in order, then `supabase-audit-rls.sql`, and confirm RLS on every table.
- ⬜ `[You]` Turn on Supabase daily backups (or point-in-time recovery) and do one restore test.
- ⬜ `[Both]` Check that the apex, `www` and one store subdomain all serve over valid HTTPS.

## Phase 2 — Email and login

- ⬜ `[You]` Verify the domain in Resend and add the SPF, DKIM and DMARC records.
- ⬜ `[You]` Set Supabase Auth → SMTP to Resend (port 465, user `resend`, API key as password) and send a test.
- ⬜ `[Both]` Rewrite the Supabase email templates (confirm signup, magic link, reset password, email change): branded, plain English, link to `/welcome`.
- ⬜ `[Both]` Set `REQUIRE_EMAIL_CONFIRMATION=true` and test signup → mail → link → onboarding.
- ⬜ `[Both]` Test the whole loop: signup, confirm, login, logout, forgot password, duplicate email.
- ⬜ `[Both]` Test merchant mail with a real order: merchant "new order" mail and customer confirmation, both with the store name and colour.
- ⬜ `[Me]` Add a "resend confirmation" button and a bounce/complaint note in the ops runbook.
- ⬜ `[You]` Create `support@` inbox with a forwarding rule to you.

## Phase 3 — Money

Built: UddoktaPay checkout, return check and webhook; price editor in `rafiixr` → Billing;
merchant Billing page; expiry date, plan log and renewal banner.

- ⬜ `[You]` Run `supabase-migration-billing.sql` on the production database.
- ⬜ `[You]` Create the UddoktaPay account, add your bKash/Nagad number, and make an API key.
- ⬜ `[You]` Add `UDDOKTAPAY_API_KEY` and `UDDOKTAPAY_BASE_URL` in Vercel, then redeploy.
- ⬜ `[Both]` Test one sandbox payment: Pro starts, the webhook logs it, the plan ends on the right date.
- ⬜ `[Both]` Test the merchant payment loop in one real store: COD, bKash sandbox then live, Nagad sandbox then live, and check `/api/cron/reconcile-payments`.
- ⬜ `[You]` Write the refund policy for your own subscription revenue.

## Phase 4 — Legal pages

- ⬜ `[You]` Fill the `[bracketed]` details in `/terms`, `/privacy`, `/refund-policy` and `/acceptable-use`: who you are, contact details, data you store, sub-processors, refunds, termination, prohibited products, merchant responsibility for their own orders and taxes.
- ⬜ `[You]` Decide VAT/tax handling for subscription revenue and note it on the terms.
- ⬜ `[Me]` Add a cookie notice only if you add analytics or tracking cookies.

## Phase 5 — Product holes

- ⬜ `[Me]` Compress `public/mascot/mascot.webp` (about 6.4 MB) and make sized variants.
- ⬜ `[Both]` QA the storefront at 360, 390, 768 and 1280 px: landing (hero done), products, product detail, cart, checkout, order success, track order, customer account.
- ⬜ `[Both]` Time the merchant onboarding walkthrough. Trim a step if it takes more than about 10 minutes.
- ⬜ `[Me]` Add admin empty states and real error copy (no products, no orders, Supabase timeout).
- ⬜ `[You]` Run 2–3 pilot merchants through onboarding before launch.

## Phase 6 — Operations and monitoring

Built: `/rafiixr` → **Uptime** (platform, health check and 10 newest stores, Telegram
phone alerts, "Check now") and **Analytics** (cookie-free page views per store and page).
Both need `supabase-migration-monitoring.sql` on the production database.

- ⬜ `[You]` Run `supabase-migration-monitoring.sql`, and add `HEALTH_KEY` if it is not set yet, so the uptime check can call `/api/health`.
- ⬜ `[You]` Optional: free scheduler (cron-job.org) → `/api/cron/uptime?key=<HEALTH_KEY>` every 5 min, because Vercel Hobby runs cron once a day.
- ⬜ `[Both]` Weekly Supabase export to your own storage plus a written restore procedure in the repo.
- ⬜ `[Both]` Secrets inventory: every env var, what breaks if it is rotated, who can regenerate it.
- ⬜ `[You]` Write the abuse policy: what you do with a store that sells prohibited goods (suspend via `status`).

## Launch gate

- ⬜ Apex, `www` and `*.domain` all serve over valid HTTPS from the same deployment.
- ⬜ A new person can sign up from a phone, confirm the email, create a store, add a product and share the store link in under 15 minutes, without help.
- ⬜ A real COD order reaches the merchant by email and shows in their admin.
- ⬜ Password reset works end to end.
- ⬜ Terms, privacy and refund pages are filled in and linked from signup and the footer.
- ⬜ RLS is on for every table and `/api/health` is green.
- ⬜ Backups run and one restore is proven.
- ⬜ Support inbox is monitored and uptime alerts reach your phone.
- ⬜ Two pilot merchants finished a full cycle.

## After launch (first 30 days)

- ⬜ Watch the error log and payment reconcile daily for the first week.
- ⬜ Add automated tests for signup → store creation, checkout → order, and admin order fulfil.
- ⬜ Check `rafiixr` → Billing weekly: paid count and money received.
- ⬜ Write a subdomain policy for inactive stores and squatted names.
- ⬜ Write a one-page "how Elyvate works" doc for merchants.
