# Rove Supply

Rove Supply is a small India-first carry-goods storefront with a Next.js App Router frontend and a .NET 10 API. The API owns the product catalog, order totals, Razorpay order creation, and payment verification. The guest cart stays in the browser until checkout.

## What is included

- Responsive storefront, collection filters, product pages, cart, checkout, and order status page.
- SQLite-backed catalog and order records, with demo products seeded on first API start.
- Razorpay Checkout using a server-created Razorpay order and server-side HMAC verification.
- Razorpay webhook signature verification for captured and failed payments.
- `lucide-react` icons, Framer Motion transitions, keyboard focus styles, and reduced-motion support.

## Requirements

- .NET SDK 10.0 or newer.
- Node.js 20.9 or newer and npm.
- Razorpay test credentials to complete checkout. Browsing and cart features work without them.

## Start the API

In a terminal, move to `backend/Commerce.Api` and run:

```powershell
$env:ASPNETCORE_URLS = "http://localhost:5080"
$env:Frontend__Origins__0 = "http://localhost:3000"
$env:RAZORPAY_KEY_ID = "rzp_test_your_key_id"
$env:RAZORPAY_KEY_SECRET = "your_test_key_secret"
$env:RAZORPAY_WEBHOOK_SECRET = "your_webhook_secret"
dotnet run
```

On first start, the API creates `commerce.db` in its working directory and adds sample products. Check `http://localhost:5080/api/health` for `{ "status": "ok" }` and `http://localhost:5080/api/products` for the seeded catalog.

To browse without Razorpay credentials, omit the three `RAZORPAY_*` variables. The API will return a clear `503` if a customer tries to start checkout.

## Start the storefront

In another terminal, move to `frontend` and run:

```powershell
Copy-Item .env.example .env.local
npm install
npm run dev
```

Open `http://localhost:3000`. Set `NEXT_PUBLIC_API_BASE_URL` in `frontend/.env.local` if the API runs somewhere else. Restart Next.js after changing environment variables.

## Razorpay test checkout

1. Add the Razorpay test key ID and key secret to the API environment. Never add the key secret to a `NEXT_PUBLIC_*` variable or frontend file.
2. Use Razorpay test payment details in Checkout. Razorpay supplies the test credentials and supported payment methods in its dashboard.
3. Set a webhook endpoint in the Razorpay dashboard to `https://<public-api-host>/api/payments/razorpay/webhook` and configure the same webhook secret as `RAZORPAY_WEBHOOK_SECRET` on the API. Local webhook testing requires a secure tunnel that forwards this route to port `5080`.
4. Enable `payment.captured` and `payment.failed` events. The browser callback is verified separately; the webhook can reconcile an order if the customer closes the checkout window.

Razorpay Checkout requires a browser connection to `checkout.razorpay.com`. The app will not mark an order as paid based on the checkout return URL or a client-only flag.

## API routes

| Method | Route | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | API liveness |
| `GET` | `/api/products` | Catalog, optional `category` and `search` query filters |
| `GET` | `/api/products/{slug}` | Product detail |
| `POST` | `/api/orders` | Validate cart and address, price on the server, create a pending order and Razorpay order |
| `POST` | `/api/payments/verify` | Check checkout signature and mark the matching order paid |
| `POST` | `/api/payments/razorpay/webhook` | Validate Razorpay webhook and reconcile payment events |
| `GET` | `/api/orders/{orderNumber}` | Safe order status and line-item summary |

All amounts are integer paise and all orders use INR. Orders under ₹2,500 include a ₹99 delivery charge. Orders at or above ₹2,500 ship free. The API calculates the total from current product records; client-submitted prices are ignored.

## Configuration

The root `.env.example` lists the local environment variable names. .NET reads double-underscore names such as `Frontend__Origins__0` as configuration paths. The frontend reads only `NEXT_PUBLIC_API_BASE_URL`; Razorpay secrets are API-only.

For a deployed storefront, set `Frontend__Origins__0` to its exact HTTPS origin and allow only trusted origins. Configure HTTPS before accepting real payments. Put secrets in the hosting provider's secret store, not in source control.

## Checks

From `frontend`:

```powershell
npm run lint
npm run typecheck
npm run build
```

From the project root:

```powershell
dotnet build Commerce.slnx
```

## Project structure

```text
backend/Commerce.Api/   .NET API, SQLite model, catalog seed, Razorpay integration
frontend/app/           Next.js routes and global styles
frontend/components/     Storefront and reusable interface components
frontend/context/        Persistent guest cart
frontend/lib/            API client, shared types, money formatting
plan.md                 Product, architecture, design, security, and delivery plan
```

## Current scope

This is a starter storefront for local development and Razorpay test mode. It does not yet include customer accounts, administration, shipping carrier APIs, email notifications, refund handling, coupons, production migrations, or payment reconciliation through a scheduled job. Stock is checked when an order starts but is not reserved across concurrent orders.
