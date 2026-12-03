# Elyvate — Setup Guide

## 1. Clone & Install
```bash
npm install
```

## 2. Environment Variables
Copy `.env.local.example` to `.env.local` and fill in all values:
```bash
cp .env.local.example .env.local
```

## 3. Supabase Setup
1. Go to your Supabase project → SQL Editor → New Query
2. Run `supabase-schema.sql`, then `supabase-migration-multitenant.sql` (compare with your live schema first), then `supabase-migration-bd-payments.sql` (Cash on Delivery, bKash, Nagad), then `supabase-migration-gateways-delivery-admin.sql` (online bKash/Nagad, delivery areas, custom admin address)

## 4. Get Your Supabase Keys
- Project URL → Settings → API → Project URL
- Anon Key → Settings → API → anon public
- Service Role Key → Settings → API → service_role secret

## 4a. Admin panel
Merchants sign up at /signup, create their store, and manage it at `<their-store>/admin`
(the address starts as `/admin` but each merchant can rename it in Settings; `/go-admin` always finds it. On a Vercel URL without a domain preview a store with `/?store=<subdomain>`).
Photos, videos and fonts are added by pasting LINKS — there is no file upload, so no
Storage bucket is needed.

## 5. Resend Setup
1. Sign up at resend.com (free)
2. Add your domain or use their test email
3. Get your API key from dashboard
4. Set RESEND_FROM_EMAIL and ADMIN_EMAIL

## 6. 2Checkout Setup
1. Sign up at 2checkout.com
2. Get Seller ID and Secret Key from dashboard
3. Set webhook URL to: `https://yourdomain.com/api/checkout/webhook`

## 7. Run Locally
```bash
npm run dev
```
Open http://localhost:3000

## 8. Admin Panel
Visit http://localhost:3000/admin

## 9. Deploy to Vercel
1. Push to GitHub
2. Import project in Vercel
3. Add all environment variables
4. Deploy!

## Pages
| URL | Description |
|-----|-------------|
| / | Homepage |
| /products | All products |
| /products/[slug] | Product detail |
| /cart | Shopping cart |
| /checkout | Checkout |
| /order-success | Order confirmation |
| /admin | Admin dashboard |
| /admin/products | Manage products |
| /admin/orders | View & update orders |
| /admin/hero | Edit hero section |
| /admin/settings | Store settings |

## Logo Studio

Every merchant gets a **Type Garden** at Admin → Logo studio: they type their store
name, roses and stems grow out of the letters, and they can export a poster (PNG/SVG)
or record the loop as an **MP4** and use it as the storefront logo.

- The generator itself is `public/type-garden.html` — a single self-contained file that
also runs on its own (open it in any browser).
- Video/image uploads go through `POST /api/admin/media` into the public
  `store-media` Supabase Storage bucket and return a URL.
- The saved URL lives in `site_settings.logo_video_url`; when set, the navbar renders
the loop instead of the text name. The same link can be pasted into Hero → background video.

First-time setup: run `supabase-migration-logo-studio.sql` in Supabase (adds the
column and creates the `store-media` bucket).

## Theme Library

Merchants choose a full storefront design in **Admin → Themes** (8 themes, 3 premium).
See [THEMES.md](./THEMES.md) for how it works and how to add one. First-time setup:
run `supabase-migration-themes.sql` in Supabase. Sanity-check the registry any time with
`npm run themes:check`.
