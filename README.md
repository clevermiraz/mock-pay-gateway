# MockPay demo gateway

A demo payment gateway for testing and demonstrations. It uses the same paths, fields and answers as the SSLCommerz v4 API, so an integration only changes the base URL. No real payment happens.

## Run

```bash
npm install
npm run dev      # http://localhost:3000
npm test
```

Open the home page and click "Open checkout" to try the full flow without another app.

## Flow

| Step | Address |
|---|---|
| Create session | `POST /gwprocess/v4/api.php` (form data) |
| Checkout page | the `GatewayPageURL` from the answer |
| Return | the browser posts the result to `success_url`, `fail_url` or `cancel_url` |
| IPN | the server posts the same fields to `ipn_url`, when you send one |
| Validate | `GET /validator/api/validationserverAPI.php?val_id=…&store_id=…&store_passwd=…&format=json` |

`status` is `VALID`, `FAILED` or `CANCELLED`. `verify_sign` / `verify_key` use the SSLCommerz md5 rule.

## Stores

`stores.json` lists the store IDs and passwords that work. Add or change entries there, then deploy again.

## Test cards

| Card number | Result |
|---|---|
| 4111 1111 1111 1111 | Success (VISA) |
| 5111 1111 1111 1111 | Success (Mastercard) |
| 4000 0000 0000 0002 | Declined |

Any `MM/YY` and any CVC. The checkout refuses every other card number, and the card fields are never sent to the server. Every tab has "Pay" (success), "Simulate a declined payment" (failed) and "Cancel and return to the merchant" (cancelled).

## Deploy on Vercel

1. Import the folder as a Next.js project (`vercel` or the dashboard).
2. Set the environment variable `GATEWAY_SECRET` to a long random text. Without it the app uses a public default, and anyone can forge a session.

## Limits

- There is no database. The session key and `val_id` are signed tokens: the session key is about 200 characters (SSLCommerz: 32) and the `val_id` about 65 (SSLCommerz: about 30). Also, a session can be paid more than once, and validation always answers `VALID` (never `VALIDATED`).
- A session expires after 1 hour.
- Not built: refunds, the transaction query by `tran_id`, EMI, the embedded popup script.
