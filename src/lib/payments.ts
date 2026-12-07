/**
 * Payment gating configuration.
 *
 * PAYMENTS_ENABLED stays false until the Razorpay payment links exist —
 * flipping it on without working payment URLs would lock every user out
 * with no way to pay. Fill the links, flip the flag, deploy.
 */
export const PAYMENTS_ENABLED = false;

/**
 * Cloudflare worker that creates razorpay orders and verifies payments.
 * Deployed instance — see workers/razorpay-verify/README.md.
 */
export const PAYMENT_WORKER_URL =
  "https://shubh-biodata-pay.nimansoftware.workers.dev";

/**
 * Effective gate state. Beyond the compile-time flag there is a test-only
 * localStorage override (`shubh-biodata-paytest=1`) used to exercise the live
 * payment flow before public activation. The override can only turn the gate
 * ON, never off — it cannot bypass payment, so it is safe to ship.
 */
export function paymentsEnabled(): boolean {
  if (PAYMENTS_ENABLED) return true;
  try {
    if (typeof window === "undefined") return false;
    // `?paytest` in the URL arms the override so testers need no devtools.
    if (new URLSearchParams(window.location.search).has("paytest")) {
      localStorage.setItem("shubh-biodata-paytest", "1");
    }
    return localStorage.getItem("shubh-biodata-paytest") === "1";
  } catch {
    return false;
  }
}

export const PAYMENT_AMOUNTS = [11, 21, 51, 101];

export interface RazorpaySuccess {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

declare global {
  interface Window {
    Razorpay?: new (opts: Record<string, unknown>) => { open: () => void };
  }
}

let checkoutLoading: Promise<void> | null = null;
/** Lazy-load razorpay's checkout.js once. */
export function loadRazorpayCheckout(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (window.Razorpay) return Promise.resolve();
  if (!checkoutLoading) {
    checkoutLoading = new Promise((resolve, reject) => {
      const el = document.createElement("script");
      el.src = "https://checkout.razorpay.com/v1/checkout.js";
      el.onload = () => resolve();
      el.onerror = () => reject(new Error("razorpay checkout failed to load"));
      document.head.appendChild(el);
    });
  }
  return checkoutLoading;
}

/** create-order -> razorpay checkout modal -> verify -> unlock token. */
export async function payAndUnlock(
  amountInr: number,
  opts: { coupon?: string; name?: string; onUnlocked: (token: string) => void },
): Promise<void> {
  const res = await fetch(`${PAYMENT_WORKER_URL}/create-order`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ amountInr, coupon: opts.coupon }),
  });
  if (!res.ok) throw new Error("order failed");
  const { orderId, keyId, amountPaise } = (await res.json()) as {
    orderId: string;
    keyId: string;
    amountPaise: number;
  };
  await loadRazorpayCheckout();
  if (!window.Razorpay) throw new Error("checkout unavailable");
  await new Promise<void>((resolve, reject) => {
    const rzp = new window.Razorpay!({
      key: keyId,
      amount: amountPaise,
      currency: "INR",
      name: "Shubh Biodata",
      description: `Download unlock — ₹${amountPaise / 100}`,
      order_id: orderId,
      prefill: opts.name ? { name: opts.name } : undefined,
      theme: { color: "#ea580c" },
      modal: { ondismiss: () => reject(new Error("dismissed")) },
      handler: async (resp: RazorpaySuccess) => {
        try {
          const vr = await fetch(`${PAYMENT_WORKER_URL}/verify`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              orderId: resp.razorpay_order_id,
              paymentId: resp.razorpay_payment_id,
              signature: resp.razorpay_signature,
            }),
          });
          if (!vr.ok) throw new Error("verify failed");
          const { unlock } = (await vr.json()) as { unlock: string };
          storeUnlock(unlock);
          opts.onUnlocked(unlock);
          resolve();
        } catch (e) {
          reject(e instanceof Error ? e : new Error("verify failed"));
        }
      },
    });
    rzp.open();
  });
}

const KEY = "shubh-biodata-unlock";

/** Unlock token shape: `<expiryEpochMs>.<signature>` — issued by the verifier worker. */
export function storeUnlock(token: string): void {
  try {
    localStorage.setItem(KEY, token);
  } catch {
    /* private mode — session-only unlock */
  }
}

export function readUnlock(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

/**
 * Deterrent-level unlock check: a non-expired token must be present.
 * Cryptographic verification happens at issue time on the worker; like all
 * client-side gates this is bypassable by determined technical users, which
 * is an accepted tradeoff for the non-technical family audience.
 */
export function isUnlocked(): boolean {
  const t = readUnlock();
  if (!t) return false;
  const expiry = Number(t.split(".")[0]);
  return Number.isFinite(expiry) && expiry > Date.now();
}

/** Payment return handling: verifier redirects back with ?unlock=<token>. */
export function captureUnlockFromUrl(): boolean {
  if (typeof window === "undefined") return false;
  const params = new URLSearchParams(window.location.search);
  const token = params.get("unlock");
  if (!token) return false;
  storeUnlock(token);
  params.delete("unlock");
  const q = params.toString();
  window.history.replaceState(null, "", window.location.pathname + (q ? `?${q}` : "") + window.location.hash);
  return true;
}
