# Razorpay verifier worker

One-time deploy steps (owner):

1. `npm i -g wrangler` then `wrangler login` (free Cloudflare account)
2. `cd workers/razorpay-verify`
3. `wrangler secret put RAZORPAY_KEY_ID` — razorpay key id (test first: rzp_test_...)
4. `wrangler secret put RAZORPAY_KEY_SECRET` — matching secret
5. `wrangler secret put UNLOCK_SECRET` — any long random string you generate
6. `wrangler deploy`
7. Note the worker URL (https://shubh-biodata-pay.<account>.workers.dev)
   and set it as `PAYMENT_WORKER_URL` in src/lib/payments.ts, then flip
   PAYMENTS_ENABLED to true.

Pricing and coupons are edited in worker.ts PRICING — one place to change
amounts or add coupon codes; redeploy with `wrangler deploy` (seconds).

Test end-to-end with razorpay test keys and test card 4111 1111 1111 1111
before switching to live keys.
