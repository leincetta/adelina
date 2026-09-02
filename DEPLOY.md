# Deploy / environment setup

How to pick this repo up on a new machine (or a new Claude Code session)
and get it running and deployable, without re-deriving anything from
scratch. For how the *content* side works (Sanity Studio, seeding starter
flavors, editing copy), see [README.md](README.md) — this file is about
secrets, environments, and shipping.

## Fastest path (same Vercel account)

If you have access to the `adelina` project on Vercel (ask Leandro to add
you as a member if not):

```bash
npm install
vercel link      # links this checkout to the existing Vercel project
vercel env pull .env.local
npm run dev
```

That restores every secret currently stored in Vercel — Sanity, Resend,
Notion, GA, and the test-mode Stripe key. Two things it will **not**
restore, because they're intentionally never stored in Vercel:

- `SANITY_API_TOKEN` — only needed to run `npm run seed` (seeds starter
  flavor/story content into a *new* Sanity project). Not needed for normal
  dev work against the existing project. Create one at
  [sanity.io/manage](https://www.sanity.io/manage) → your project → API →
  Tokens (Editor permissions) if you need it.
- `STRIPE_WEBHOOK_SECRET` — see "Testing the shop locally" below. It's
  machine-specific by nature (Stripe's CLI prints a fresh one per
  `stripe listen` session), so there's nothing to restore — just generate
  your own when you need it.

No Vercel access, or starting a project of your own? Follow README.md's
setup from scratch instead (Sanity project, Resend account, etc.) — the
env var names below are the same either way.

## All environment variables

| Variable | Required for | Where to get it |
|---|---|---|
| `NEXT_PUBLIC_SANITY_PROJECT_ID` | CMS content (flavors, story, site settings) | [sanity.io/manage](https://www.sanity.io/manage) |
| `NEXT_PUBLIC_SANITY_DATASET` | ″ | usually `production` |
| `NEXT_PUBLIC_SANITY_API_VERSION` | ″ | optional, defaults to `2024-06-01` |
| `SANITY_API_TOKEN` | `npm run seed` only | sanity.io/manage → API → Tokens (Editor) |
| `RESEND_API_KEY` | Booking form + Pint Club emails | [resend.com/api-keys](https://resend.com/api-keys) |
| `BOOKING_NOTIFICATION_EMAIL` | Booking form | inbox that should receive inquiries |
| `BOOKING_FROM_EMAIL` | Booking form | optional; needs a verified Resend domain |
| `RESEND_AUDIENCE_ID` | Pint Club signup (`/join`) | [resend.com/audiences](https://resend.com/audiences) |
| `PINT_CLUB_FROM_EMAIL` | Pint Club welcome email + shop order emails | optional; needs a verified Resend domain |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | Google Analytics | [analytics.google.com](https://analytics.google.com), only loads in production builds |
| `STRIPE_SECRET_KEY` | Pint shop checkout | [dashboard.stripe.com/apikeys](https://dashboard.stripe.com/apikeys) — a **restricted** key with only "Checkout Sessions: Write" (+ "Debugging Tools: Write" if you'll use `stripe listen` locally) |
| `STRIPE_WEBHOOK_SECRET` | Pint shop order fulfillment | see below — differs for local dev vs. production |
| `NOTION_API_KEY` | Pint shop inventory + order log | [notion.so/my-integrations](https://www.notion.so/my-integrations) — must be explicitly shared with both the "Pint Drops" and "Pint Club Orders" databases in Notion (per-database, per-integration) |
| `NOTION_INVENTORY_DATA_SOURCE_ID` | ″ | the "Pint Drops" database's data source ID (not the page URL) |
| `NOTION_ORDERS_DATA_SOURCE_ID` | ″ | the "Pint Club Orders" database's data source ID |

Copy [`.env.example`](.env.example) to `.env.local` and fill in what you
need — every feature degrades gracefully when its variables are unset
(placeholder content, a "not configured yet" message, etc.), so you never
need all of them just to run `npm run dev`.

## Testing the pint shop locally

The shop needs a live Stripe webhook to actually fulfill an order
(decrement Notion stock, log the order, send confirmation emails) — Stripe
can't reach `localhost` directly, so forward events through the Stripe CLI:

```bash
brew install stripe/stripe-cli/stripe   # first time only
stripe listen --api-key <your STRIPE_SECRET_KEY> \
  --events checkout.session.completed \
  --forward-to localhost:3000/api/webhooks/stripe
```

It prints a signing secret (`whsec_...`) — put that in `.env.local` as
`STRIPE_WEBHOOK_SECRET` and restart `npm run dev`. This secret is tied to
that one `stripe listen` session; generate a fresh one each time you start
it on a new machine.

Test a purchase with Stripe's test card `4242 4242 4242 4242`, any future
expiry, any CVC. If Stripe Link prompts for email verification in test
mode, the bypass code is `000000`.

**Inventory and orders live in Notion, not this repo** — add/edit pint
drops (flavor, quantity, price, pickup windows) directly in the "Pint
Drops" Notion database; completed orders land as rows in "Pint Club
Orders". Nothing about the shop's live state is stored in Sanity or git.

## Deploying

```bash
git push origin main       # pushes code; Vercel auto-deploys a preview
vercel --prod               # promotes to production (adelina.nyc) — ask before running this
```

**Known, deliberate gap:** `STRIPE_SECRET_KEY` is set on **Preview only**,
not Production, in Vercel. The pint shop's checkout won't work on the live
site until a live-mode (`sk_live_...` or a restricted `rk_live_...`) key is
added to Production — this was intentional, to avoid a broken/test-mode
checkout reaching real customers. When that's ready:

1. Add a live-mode `STRIPE_SECRET_KEY` to Production in Vercel.
2. Register a webhook endpoint at `https://adelina.nyc/api/webhooks/stripe`
   in the [Stripe dashboard](https://dashboard.stripe.com/webhooks)
   (production, not test mode), listening for `checkout.session.completed`.
3. Add the webhook's signing secret as `STRIPE_WEBHOOK_SECRET` in Production
   in Vercel — this is a different value from the local `stripe listen` one.
4. Fill in the "Pickup address" field in `/studio` → Site Settings → Shop
   group — it's deliberately never fetched by any public page, only
   revealed to a customer after they've paid.

For everything else (custom domain, Sanity CORS origins, first-time Vercel
project setup), see README.md's "Deploying to Vercel" and "Pointing your
custom domain" sections — unchanged by the shop feature.
