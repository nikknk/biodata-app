"use client";

import { useState } from "react";
import { Lock, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { PAYMENT_AMOUNTS, payAndUnlock } from "@/lib/payments";

/** Paywall modal — pick a shagun amount, pay in razorpay checkout, downloads unlock. */
export default function PricingModal({
  onClose,
  onUnlocked,
}: {
  onClose: () => void;
  onUnlocked: () => void;
}) {
  const t = useTranslations("paywall");
  const [coupon, setCoupon] = useState("");
  const [busyAmount, setBusyAmount] = useState<number | null>(null);
  const [error, setError] = useState("");

  async function pay(amountInr: number) {
    setBusyAmount(amountInr);
    setError("");
    try {
      await payAndUnlock(amountInr, {
        coupon: coupon.trim() || undefined,
        onUnlocked: () => onUnlocked(),
      });
    } catch (e) {
      if ((e as Error).message !== "dismissed") setError(t("error"));
    } finally {
      setBusyAmount(null);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/50 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-100 text-orange-600">
            <Lock size={20} />
          </div>
          <button type="button" onClick={onClose} aria-label={t("close")}
            className="rounded-lg p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700">
            <X size={18} />
          </button>
        </div>
        <h2 className="mt-3 text-lg font-bold text-stone-900">{t("title")}</h2>
        <p className="mt-1 text-sm text-stone-600">{t("text")}</p>
        <div className="mt-5 grid grid-cols-2 gap-3">
          {PAYMENT_AMOUNTS.map((amt) => (
            <button
              key={amt}
              type="button"
              disabled={busyAmount !== null}
              onClick={() => void pay(amt)}
              className="rounded-xl border-2 border-orange-200 bg-orange-50 px-4 py-3 text-center transition hover:border-orange-500 hover:bg-orange-100 disabled:opacity-60"
            >
              <span className="block text-xl font-extrabold text-stone-900">₹{amt}</span>
              <span className="mt-0.5 block text-[11px] font-medium text-stone-500">
                {busyAmount === amt ? "…" : t("payButton")}
              </span>
            </button>
          ))}
        </div>
        <input
          type="text"
          value={coupon}
          onChange={(e) => setCoupon(e.target.value)}
          placeholder={t("couponHint")}
          className="mt-3 w-full rounded-lg border border-stone-200 px-3 py-2 text-sm text-stone-700 placeholder:text-stone-400"
        />
        {error && <p className="mt-2 text-center text-xs text-red-600">{error}</p>}
        <p className="mt-4 text-center text-[11px] leading-relaxed text-stone-400">{t("note")}</p>
      </div>
    </div>
  );
}
