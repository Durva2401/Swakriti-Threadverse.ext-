# Swakriti: verified handmade marketplace (MVP)

> "Amazon sells products; Swakriti backs the maker behind them."

Phase 1 is the complete **customer side**: home page, shop with search and filters, product and maker pages,
cart, coupons, checkout (COD + simulated online payment), order confirmation with the revenue split,
order tracking and cancellation, order history, wishlist, verified-buyer reviews, notifications, global search,
and full authentication (email/password + Google via Supabase, plus an "Explore Demo" role picker).

Phase 2 adds the three workspaces:

- **Maker studio** (`/maker`): 5-step onboarding wizard with private document upload and verification status,
  then Overview, My Shop, Products (editor with split preview, sent for review), Orders (fulfilment), My Pod,
  Tasks, Earnings, Analytics, Profile, Settings. Selling and pod features unlock once verified.
- **Freelancer workspace** (`/freelancer`): application, admin review, 3-step onboarding, then Overview, My Pod,
  Assigned Maker (with the 8-step starter kit), Tasks kanban (drag and drop, deliverables, comments),
  Deliverables, Earnings (a third of the pod's 15%), Performance, Profile.
- **Admin** (`/admin`): metrics, maker verification queue (approve / reject / request resubmission, private
  documents via short-lived signed links), freelancer management, pods (create, assign members by role,
  assign to a maker, auto-assign by role with manual fallback), product moderation, all orders, split-payout
  ledger with **simulated** payouts (Pending / Processing / Paid / Failed), task monitoring, store launches and
  the pilot tracker (20 makers / 60 freelancers).
- **Notifications** for new orders, new tasks, task deadlines, verification decisions and product approval.

## Run it locally

```bash
npm install
cp .env.example .env.local      # Windows: copy .env.example .env.local   (then fill in keys)
npm run dev                     # http://localhost:3000
```

Without Supabase keys the app runs entirely in **demo mode** (seeded data, saved in the browser).

Open **http://localhost:3000/setup** to check which build is running and which keys the app can see.
The footer shows the build tag too. If you don't see "Login / Sign Up" in the top-right, you are running an older copy
or you are still signed in to a demo account (use "Reset demo data" in the yellow bar, or log out from the avatar menu).

What you get without any keys: Login / Sign Up (demo accounts, password `demo1234`), the customer dashboard at
`/account`, and checkout with a **sample UPI QR** (simulated). With Razorpay TEST keys, checkout opens the real
Razorpay window with a scannable UPI QR, even in demo mode. Google sign-in needs Supabase.

## Connect Supabase (one time)

1. Supabase -> **SQL Editor** -> New query -> paste all of `supabase/setup.sql` -> **Run**.
   It creates every table, the security rules (RLS), storage buckets and the demo catalogue.
2. Supabase -> **Authentication -> URL Configuration**: Site URL `http://localhost:3000`,
   Redirect URLs include `http://localhost:3000/auth/callback` (add your live domain later).
3. Google provider: Client ID and Secret entered in Supabase (Authentication -> Providers -> Google).
4. To make yourself an admin, sign up once, then run in the SQL Editor:
   `update public.profiles set role = 'admin' where email = 'you@example.com';`

**Already ran `setup.sql` for phase 1?** Run only `supabase-0004-workspaces.sql` (migration 0004 plus the
refreshed seed). It is safe to run more than once.

**Trying the seeded workspaces with a real login:** sign up with the account you want to use, then link it:

```sql
-- become the seeded maker Nisha Patel (Aangan Studio)
update public.maker_profiles set user_id = (select id from public.profiles where email = 'you@example.com') where id = 'mk_nisha';
update public.profiles set role = 'maker' where email = 'you@example.com';
-- or become a seeded freelancer
update public.freelancer_profiles set user_id = (select id from public.profiles where email = 'you@example.com') where id = 'fl_07';
update public.profiles set role = 'freelancer' where email = 'you@example.com';
```

New sign-ups pick "Sell my craft" or "Join a pod" and go straight to onboarding. Google sign-ups start as
customers and choose maker or freelancer the first time they open `/maker` or `/freelancer`.

## Payments: Google Pay / UPI via Razorpay

Checkout offers **Google Pay / UPI, cards & netbanking** (Razorpay) and Cash on Delivery.

1. Razorpay Dashboard -> switch to **Test Mode** -> Account & Settings -> API Keys -> Generate Test Key.
2. Add `NEXT_PUBLIC_RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` and `SUPABASE_SERVICE_ROLE_KEY` to `.env.local`
   (see `.env.example`). Restart `npm run dev`.
3. If you ran `setup.sql` before payments were added, also run `supabase/migrations/0003_razorpay.sql` once.

Flow: the browser places the order (payment pending, stock reserved) -> `POST /api/payments/razorpay/order`
creates a Razorpay order on the server for the amount stored in the database -> Razorpay Checkout opens with
**Google Pay first** (opens the GPay app on phones; QR or UPI ID on desktop), then other UPI apps, then
cards/netbanking -> `POST /api/payments/razorpay/verify` checks the HMAC signature with the secret and only then
marks the order paid. Closing the payment window cancels the order and releases the stock. An unpaid order
shows a **Complete payment** button. `POST /api/payments/razorpay/webhook` (events `payment.captured`,
`order.paid`) is a safety net once the site has a public URL.

In test mode, use UPI ID `success@razorpay` to simulate a successful UPI payment (or `failure@razorpay`).

## Modes

| Mode | When | Auth | Data |
|---|---|---|---|
| Supabase | keys in `.env.local` | Real Supabase auth (email + Google) | Postgres with RLS |
| Demo | no keys, or "Explore Demo" clicked | Mock accounts in localStorage (clearly labelled) | Seed data in localStorage |

Demo accounts (password `demo1234`): `aarav.demo@swakriti.in` (customer), `nisha.demo@swakriti.in` (maker),
`riya.demo@swakriti.in` (freelancer), `admin.demo@swakriti.in` (admin). A banner shows whenever demo mode is on,
with "Exit demo" to return to real sign-in.

## Architecture

- **Next.js 16 App Router + TypeScript + Tailwind v4.** Pages are client components that read through one
  `Repository` interface (`src/lib/data/repository.ts`). `DemoRepository` and `SupabaseRepository` implement it,
  so the demo backend can be swapped for Supabase without touching screens.
- **Orders are placed on the server** by the Postgres function `place_order()`: it re-prices items, checks
  stock, applies the coupon, computes shipping and the per-maker revenue split, decrements inventory and writes
  notifications, all in one transaction. The browser never decides prices.
- **Security:** only the public anon/publishable key is used in the browser. RLS policies restrict every table
  (customers see their own orders, makers see orders containing their products, verification documents are
  owner + admin only, users cannot promote themselves to admin).
- **Revenue split engine** (`src/lib/services/revenue-split.ts`, mirrored in SQL): 65% maker / 15% pod / 20%
  platform by default, configured in `src/lib/config/business.ts` and the `platform_settings` table. Shares
  always add up to the eligible amount. Shipping, GST, gateway fees and refunds are deliberately excluded and
  will be configured separately before launch. Payouts are simulated; no money moves.
- **Payments**: Razorpay (UPI with Google Pay first, cards, netbanking) and COD in live mode; COD and a
  simulated payment in demo mode. The database refuses simulated payments outside demo mode.
- **Product imagery:** seed products use bundled SVG still-life illustrations so the demo never shows broken
  images. Real photos uploaded to the `product-images` bucket (table `product_images`) take precedence.

## Database

`supabase/migrations/0001_schema.sql` (tables), `0002_security.sql` (functions, RLS, storage, grants),
`0003_razorpay.sql` (payment gateway columns and server-only confirm functions), `0004_workspaces.sql`
(workspace functions: verification review, pod assignment, moderation, payouts, starter-kit roll-up, deadline
notifications, plus guard triggers so users can't approve or publish themselves), `seed.sql` (generated from
`src/lib/seed` by `npm run db:seed-sql`). `setup.sql` is all of them in one file.

Storage: `product-images` (public), `maker-documents` (private, owner + admin), `task-deliverables` (private,
pod members, the pod's maker and admin).

Tables: profiles, platform_settings, categories, maker_profiles, maker_verification, shops, products,
product_images, freelancer_profiles, pods, pod_members, pod_assignments, tasks, task_comments, starter_kits,
starter_kit_items, carts, cart_items, wishlists, reviews, orders, order_items, order_status_history, payments,
revenue_splits (transaction ledger), payout_transactions, notifications, newsletter_subscribers, leads.

Seed: 8 categories, 12 verified makers, 26 products, 20 reviews, 12 freelancers, 4 pods, 15 tasks, 2 products awaiting review,
5 maker applications, 8 demo orders, starter kits for every maker. All seed data is illustrative.

## Next phase

Real payouts (RazorpayX or bank transfer) once GST, shipping and fee rules are settled, email/WhatsApp
notifications, and deployment.

## Skills parser (freelancer resumes, DigiLocker results, certificates)

Freelancers open **/freelancer/skills**, upload a resume, DigiLocker PDFs, certificates and award proofs, type their
LinkedIn / social links (never scraped) or paste text, and get tags (skills, domains, education, languages,
achievements, experience level) to review and confirm. Admins use **/admin/talent** to filter by tag, open the private
documents, verify tags and rank freelancers for a task by skill and domain fit.

1. Supabase -> SQL Editor -> run `supabase/migrations/0005_talent.sql` (safe to re-run).
2. Add an AI key to `.env.local` (server only):
   - **Groq (default, free):** create a key at https://console.groq.com/keys -> `GROQ_API_KEY=gsk_...`
     Default model `openai/gpt-oss-120b`. Free tier is about 8K tokens a minute, so long documents are trimmed
     (`AI_MAX_INPUT_CHARS`, default 14000) and a busy minute returns "limit reached, wait a minute".
   - **OpenRouter:** `OPENROUTER_API_KEY=...` from https://openrouter.ai/settings/keys (default model `openrouter/free`).
   - **Anthropic (optional, paid):** `ANTHROPIC_API_KEY=...`; reads scans natively.
   - Pick one explicitly with `AI_PROVIDER=groq|openrouter|anthropic|rules`; override the model with `AI_MODEL=...`.
3. Restart `npm run dev` and check **/setup**: the "skills parser" row shows the provider and model.

Scanned PDFs and photos are read with free offline OCR (tesseract.js, English) before the text goes to Groq/OpenRouter.
Without any key, or if the AI call fails, the parser falls back to keyword rules. Each person can parse 10 times a day.
DigiLocker: people download the PDF from DigiLocker and upload it; a direct DigiLocker API integration needs partner approval.
