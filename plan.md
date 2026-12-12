# Commerce Studio implementation plan

## 1. Product brief

Build a working starter e-commerce platform named **Rove Supply**. Rove sells thoughtfully designed carry goods for commuting and short trips: bags, bottles, organizers, and small accessories. The first release is India-first, prices products in INR, accepts guest checkout, and uses Razorpay for payments.

The goal is a coherent small storefront that can be run locally and extended into a real shop. It should support product discovery, product details, a persistent cart, address entry, server-priced orders, Razorpay checkout, payment verification, and an order confirmation screen. Product and order data belong to the .NET API, not a hard-coded frontend catalog.

### Assumptions

- The first release is a guest storefront. Customer accounts, seller tools, inventory administration, shipping-rate integrations, refunds, coupons, and tax invoices are later work.
- The API owns product prices, order totals, stock checks, order state, Razorpay order creation, and payment verification.
- SQLite keeps local setup simple while providing persisted orders. The data layer can move to PostgreSQL or SQL Server later.
- Razorpay test credentials are supplied through environment variables. Secret values never reach the browser.
- Without Razorpay credentials, product browsing and cart interactions still work. Checkout reports the missing server configuration instead of claiming a payment succeeded.
- The first shipping quote is a fixed free-shipping threshold, visible in the cart. The API remains the source of the final merchandise total.

## 2. Repository layout

```text
commerce-studio/
├── plan.md
├── README.md
├── .gitignore
├── .env.example
├── docker-compose.yml                 # optional local API/container setup
├── backend/
│   └── Commerce.Api/
│       ├── Commerce.Api.csproj
│       ├── Program.cs
│       ├── appsettings.json
│       ├── Data/
│       ├── Contracts/
│       ├── Models/
│       └── Services/
└── frontend/
    ├── package.json
    ├── next.config.ts
    ├── tsconfig.json
    ├── app/
    ├── components/
    ├── context/
    ├── lib/
    └── public/
```

The frontend uses the Next.js App Router and TypeScript. The API uses .NET 10 minimal APIs and EF Core with SQLite. The frontend calls the API through one small typed client; the backend groups catalog, order, and payment routes in `Program.cs` or focused endpoint modules as the implementation grows.

## 3. Storefront direction

### Brand and content

Rove Supply is a practical carry-goods shop, not a general marketplace. Product names and copy should sound specific to use: a weatherproof rolltop for the ride home, an insulated bottle that fits a side pocket, and a small organizer that stops cables getting lost. Avoid empty claims such as “premium quality” without a concrete detail.

### Design tokens

| Token | Value | Use |
| --- | --- | --- |
| Pine ink | `#18251F` | Primary text, navigation, dark panels |
| Chalk | `#F3F5EF` | Main page background |
| Trail lime | `#D5EF69` | Key action, selected state, small visual signal |
| Mineral | `#CAD8D1` | Product panels and supporting surfaces |
| Periwinkle | `#AEBBFF` | Occasional product/category contrast |
| White | `#FFFFFF` | Cards, forms, and clear reading surfaces |

Typography uses Space Grotesk for display and DM Sans for interface and body text, with system fallbacks so the app remains readable if remote fonts are unavailable. Headlines stay sentence case. Product details use short lines, clear prices, and visible material / capacity information.

### Layout concept

Desktop storefront:

```text
┌ announcement: Free shipping over ₹2,500 ──────────────────────────┐
│ ROVE       Shop  Bags  Carry notes          Search   Account  Bag │
├───────────────────────────────────────────────────────────────────┤
│                                                                    │
│   Carry less fuss.               [full-height editorial image]    │
│   Make room for the day.         [bag / everyday commute]          │
│   A short description            [small collection marker]         │
│   [Shop the collection]                                            │
│                                                                    │
├───────────────────────────────────────────────────────────────────┤
│ Shop by use:   Commute / Weekend / Small things                    │
├───────────────────────────────────────────────────────────────────┤
│ New arrivals      [product] [product] [product] [product]          │
├───────────────────────────────────────────────────────────────────┤
│ Dark brand panel: useful by design / materials and care            │
├───────────────────────────────────────────────────────────────────┤
│ Footer: shop, shipping, contact, newsletter                        │
└───────────────────────────────────────────────────────────────────┘
```

Mobile storefront:

```text
┌ announcement ─────────────────────────────┐
│ ROVE                         Search  Bag   │
├───────────────────────────────────────────┤
│ Carry less fuss.                           │
│ Make room for the day.                     │
│ [Shop the collection]                      │
│ [edge-to-edge editorial image]             │
├───────────────────────────────────────────┤
│ Shop by use: horizontal scroll             │
│ New arrivals: two-column product grid      │
│ Brand panel and footer                     │
└───────────────────────────────────────────┘
```

Content aligns to a centered, wide store frame. The hero is left aligned on desktop so the copy reads like a product promise, with one strong image carrying the visual weight. On mobile the copy precedes the image. Product imagery should be generous and backgrounds quiet; the lime accent belongs to actions and a few small cues, not every card. Motion is restrained: a single hero reveal on entry, small product-image movement on hover, and clear cart / dialog transitions that respond to user input. Every motion path must respect `prefers-reduced-motion`.

### Review of the direction

The brand uses practical carry products to guide both the catalog and the copy. The palette avoids the usual cream, serif, terracotta combination for boutique commerce. Pine ink, mineral green, and a high-visibility trail-lime action feel closer to outdoor equipment without turning the site into a black-and-neon tech page. The hero and product photography carry the character; borders, labels, and motion stay quiet.

## 4. Functional scope

### Storefront

1. Render a responsive landing page with announcement bar, category navigation, editorial hero, collection shortcuts, new-arrival products, a brand/service section, and footer.
2. Load the catalog from `GET /api/products`. Include loading, empty, and error states; if the API cannot be reached, show a useful error rather than silently substituting a second source of truth.
3. Support product detail routes by slug, image gallery treatment, quantity choice, stock state, and add-to-cart action.
4. Search and filter the catalog by category. Sort by featured, price, and newest where the data supports it.
5. Persist the guest cart in local storage. Derive displayed totals from catalog prices, but have the API recalculate all totals when creating an order.
6. Provide an accessible cart drawer or cart page with quantity changes, remove action, subtotal, shipping message, and checkout link.
7. Collect customer name, email, phone, and shipping address during checkout. Validate on both client and server.
8. Load Razorpay Checkout only when needed, create an order through the backend, pass the returned order ID and public key to Checkout, then post the checkout response back to the backend for signature verification.
9. Show the confirmed order reference and a clear next action only after the API confirms payment. Keep unpaid or failed orders out of the success state.

### API and data

#### Product

`Product`: `Id` (stable string), `Slug`, `Name`, `Description`, `Category`, `PriceInPaise`, `CompareAtPriceInPaise` (nullable), `ImageUrl`, `Gallery` (small JSON/string representation if needed), `Color`, `Material`, `StockQuantity`, `IsFeatured`, `CreatedAtUtc`.

The first run seeds a small set of real-looking demo products. Store prices as integer paise, never floating point. Do not accept client-supplied product names, unit prices, or totals as authoritative order data.

#### Order

`Order`: internal ID, human-readable order number, customer contact, shipping address fields, subtotal in paise, shipping in paise, total in paise, currency, status, Razorpay order ID, payment ID, timestamps, and serialized order lines (or normalized `OrderLine` rows). Store the unit price and product name snapshot on each order line so an order remains legible if the catalog changes later.

Initial statuses: `PendingPayment`, `Paid`, `PaymentFailed`, `Cancelled`. Status transitions only move from pending into a terminal result; repeated verified requests are idempotent.

#### API routes

| Method | Route | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Liveness check |
| `GET` | `/api/products` | List products, optional `category` and `search` filters |
| `GET` | `/api/products/{slug}` | Product detail |
| `POST` | `/api/orders` | Validate cart and address, calculate prices, persist pending order, create Razorpay order |
| `POST` | `/api/payments/verify` | Verify Razorpay signature and mark a matching order paid |
| `POST` | `/api/payments/razorpay/webhook` | Verify webhook signature and reconcile captured / failed events |
| `GET` | `/api/orders/{orderNumber}` | Read a safe order confirmation projection |

Return consistent problem details for validation errors, missing products, insufficient stock, and unconfigured payment. Do not include stack traces, credential values, raw provider messages, or customer secrets in API errors.

## 5. Razorpay payment flow and security

1. The browser submits product IDs and quantities plus customer and address fields to `POST /api/orders`.
2. The API loads current products, checks stock, calculates merchandise and shipping totals in paise, saves a pending order, and sends an authenticated request to Razorpay Orders API using the secret held only by the server.
3. The API returns the internal order number, Razorpay order ID, amount, currency, customer prefill fields, and Razorpay public key ID. It never returns the secret.
4. The frontend opens Razorpay Checkout. A successful browser callback is treated as untrusted input, not proof of payment.
5. The API verifies `HMAC-SHA256(razorpay_order_id + "|" + razorpay_payment_id, key_secret)` using a constant-time comparison and confirms that the Razorpay order belongs to the internal order before setting `Paid`.
6. The webhook endpoint independently checks `X-Razorpay-Signature` using the webhook secret and handles duplicate events idempotently. It can reconcile the order if the browser closes before the callback completes.
7. The confirmation page reads the safe order projection. A return URL alone never marks an order as paid.

Credentials are read from environment variables or .NET user secrets: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET`. The frontend only needs the API URL; its Razorpay script is loaded at checkout and uses the public key returned by the API. CORS allows only configured local / deployed frontend origins. Production deployment requires HTTPS. Log order IDs and provider status for troubleshooting, but not secrets, full addresses, or payment payloads.

## 6. Frontend component plan

- `SiteHeader`: responsive navigation, search affordance, cart count, mobile menu.
- `AnnouncementBar`: shipping threshold and short store note.
- `HeroSection`: brand statement, action, editorial image, reduced-motion-aware entrance.
- `CategoryRail`: category filters / shortcuts.
- `ProductGrid` and `ProductCard`: API-backed catalog, product image, price, category, quick add.
- `ProductDetails`: product specifics, stock feedback, quantity and add action.
- `CartProvider`: local-storage cart state, totals, quantity changes, and clear-after-confirmation action.
- `CartDrawer` or `CartPage`: accessible focusable controls and empty-cart recovery link.
- `CheckoutForm`: client-side required-field feedback and Razorpay integration.
- `OrderConfirmation`: confirmation state fetched from the API, with order number.
- Shared `Button`, `Price`, `Toast`, and form controls use the same visual tokens.

Use `lucide-react` for purposeful interface icons and `framer-motion` for the hero/cart/product interactions. Do not use icon glyphs as decoration. Set visible focus states, semantic labels, image alt text, keyboard-operable menus/dialogs, and reduced-motion fallbacks.

## 7. Backend implementation plan

1. Create an ASP.NET Core .NET 10 Web API project with `Microsoft.EntityFrameworkCore.Sqlite`.
2. Define EF Core product, order, and order-line entities plus request / response records. Configure decimal-free money fields as `long` paise.
3. Seed an initial catalog on startup and create the local SQLite schema. Keep initialization safe to run more than once.
4. Add catalog endpoints and a health endpoint. Configure JSON, CORS, and development exception handling.
5. Build a Razorpay REST service with an injected `HttpClient`, server-side Basic authentication, configurable base URL for tests, and typed provider responses.
6. Add order creation, total calculation, item and stock validation, and persistence. If credentials are absent, return a clear `503` problem response.
7. Add signature verification, order ownership checks, idempotent updates, webhook verification, and the safe order lookup endpoint.
8. Add structured logging that avoids payment secrets and unnecessary personal data.

## 8. Build sequence

1. Write this plan and settle the product, brand, architecture, and payment rules.
2. Create the application folders, project files, environment template, and run instructions.
3. Implement and restore the .NET API, seed catalog data, add Razorpay services, and build the API.
4. Implement the Next.js shell, visual tokens, catalog client, and responsive landing / collection / product routes.
5. Add cart state and checkout page, including real Razorpay Checkout wiring and clear missing-configuration feedback.
6. Run frontend lint/type checks/build and .NET restore/build. Fix failures found by those checks.
7. Review setup instructions and ensure a developer can start API and frontend independently.

## 9. Local configuration and commands

Expected local addresses:

- Next.js: `http://localhost:3000`
- .NET API: `http://localhost:5080`
- API health: `http://localhost:5080/api/health`

Frontend environment:

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:5080
```

Backend environment:

```env
ASPNETCORE_URLS=http://localhost:5080
ConnectionStrings__Commerce=Data Source=commerce.db
Frontend__Origins__0=http://localhost:3000
RAZORPAY_KEY_ID=rzp_test_...
RAZORPAY_KEY_SECRET=...
RAZORPAY_WEBHOOK_SECRET=...
```

The README will document the expected `dotnet run` and `npm run dev` commands, Razorpay test-key setup, and the webhook URL to configure in a Razorpay test account.

## 10. Acceptance checks

- The app starts with the documented commands and the product catalog loads from the API.
- The layout works at mobile and desktop widths, keeps focus visible, and respects reduced motion.
- Search / category selection, product details, cart add / quantity / remove, and local cart persistence work.
- The API rejects unknown products, invalid quantities, insufficient stock, and tampered totals by recalculating from the catalog.
- Order creation returns an actionable configuration error when Razorpay credentials are missing.
- With Razorpay test credentials, Checkout receives only the public key and server-created order ID; a valid signature marks the matching order paid.
- Invalid signatures and signatures for another order never mark an order paid. Duplicate verification / webhook requests are safe.
- `npm run lint`, `npm run typecheck`, `npm run build`, and `dotnet build` pass.

## 11. Deliberately deferred work

The first implementation does not add customer authentication, an admin dashboard, product image uploads, inventory reservation across concurrent checkout requests, shipping carrier APIs, refunds, coupons, multi-currency pricing, email delivery, or a production database migration service. The order and payment boundaries are structured so those features can be added without moving payment trust into the browser.

## 12. Execution record

This document is the implementation checklist. As each section is completed, update this record with the implemented scope and validation results.

- [x] API and data model
- [x] Storefront and catalog routes
- [x] Persistent cart and checkout
- [x] Razorpay order / verify / webhook flow
- [ ] Build and setup verification

Implemented the .NET 10 minimal API, SQLite seed catalog, storefront pages, local cart, Razorpay Checkout wiring, order signature verification, signed webhook handling, local environment examples, and setup guide. Build checks are being run after implementation.
