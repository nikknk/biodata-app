/**
 * Cloudflare Worker — Razorpay order creation + payment verification.
 *
 * Secrets (set via `wrangler secret put`, never in the repo):
 *   RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, UNLOCK_SECRET
 * Vars (wrangler.toml): ALLOWED_ORIGIN
 *
 * POST /create-order { amountInr, coupon? }  -> { orderId, keyId, amountPaise }
 * POST /verify { orderId, paymentId, signature } -> { unlock } | 402
 * GET  /pricing -> { amountsInr, minInr, maxInr }  (single source of truth)
 */

const PRICING = {
  amountsInr: [11, 21, 51, 101],
  minInr: 11,
  maxInr: 101,
  /** coupon code -> fractional discount, e.g. 0.5 = half price */
  coupons: {} as Record<string, number>,
};

const TOKEN_TTL_MS = 365 * 24 * 3600 * 1000; // one year unlock

interface Env {
  RAZORPAY_KEY_ID: string;
  RAZORPAY_KEY_SECRET: string;
  UNLOCK_SECRET: string;
  ALLOWED_ORIGIN: string;
}

function cors(env: Env): Record<string, string> {
  return {
    "Access-Control-Allow-Origin": env.ALLOWED_ORIGIN,
    "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  };
}

async function hmacHex(secret: string, payload: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function resolveAmountPaise(amountInr: number, coupon?: string): number | null {
  if (!Number.isFinite(amountInr)) return null;
  const discount = coupon ? PRICING.coupons[coupon.toUpperCase().trim()] : undefined;
  const base = PRICING.amountsInr.includes(amountInr) ? amountInr : null;
  if (base === null) return null;
  const final = discount ? Math.max(PRICING.minInr, Math.round(base * (1 - discount))) : base;
  if (final < PRICING.minInr || final > PRICING.maxInr) return null;
  return final * 100;
}

const handler = {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return new Response(null, { headers: cors(env) });
    const json = (body: unknown, status = 200) =>
      new Response(JSON.stringify(body), {
        status,
        headers: { ...cors(env), "Content-Type": "application/json" },
      });

    if (url.pathname === "/pricing" && request.method === "GET") {
      return json({ amountsInr: PRICING.amountsInr, minInr: PRICING.minInr, maxInr: PRICING.maxInr });
    }

    if (url.pathname === "/create-order" && request.method === "POST") {
      const { amountInr, coupon } = (await request.json().catch(() => ({}))) as {
        amountInr?: number;
        coupon?: string;
      };
      const paise = resolveAmountPaise(Number(amountInr), coupon);
      if (!paise) return json({ error: "invalid amount" }, 400);
      const res = await fetch("https://api.razorpay.com/v1/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Basic ${btoa(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`)}`,
        },
        body: JSON.stringify({
          amount: paise,
          currency: "INR",
          notes: { product: "shubh-biodata-unlock" },
        }),
      });
      if (!res.ok) return json({ error: "order creation failed" }, 502);
      const order = (await res.json()) as { id: string; amount: number };
      return json({ orderId: order.id, keyId: env.RAZORPAY_KEY_ID, amountPaise: order.amount });
    }

    if (url.pathname === "/verify" && request.method === "POST") {
      const { orderId, paymentId, signature } = (await request.json().catch(() => ({}))) as {
        orderId?: string;
        paymentId?: string;
        signature?: string;
      };
      if (!orderId || !paymentId || !signature) return json({ error: "missing fields" }, 400);
      const expected = await hmacHex(env.RAZORPAY_KEY_SECRET, `${orderId}|${paymentId}`);
      if (expected !== signature) return json({ error: "invalid signature" }, 402);
      const expiry = Date.now() + TOKEN_TTL_MS;
      const sig = await hmacHex(env.UNLOCK_SECRET, `${orderId}.${expiry}`);
      return json({ unlock: `${expiry}.${orderId}.${sig}` });
    }

    return json({ error: "not found" }, 404);
  },
};

export default handler;
