/**
 * Payment gating configuration.
 *
 * PAYMENTS_ENABLED stays false until the Razorpay payment links exist —
 * flipping it on without working payment URLs would lock every user out
 * with no way to pay. Fill the links, flip the flag, deploy.
 */
export const PAYMENTS_ENABLED = false;

/** Razorpay payment links per shagun amount (INR). Empty until created. */
export const PAYMENT_LINKS: Record<number, string> = {
  11: "",
  21: "",
  51: "",
  101: "",
};

export const PAYMENT_AMOUNTS = [11, 21, 51, 101];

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
