"use client";

import { Lock, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { PAYMENT_AMOUNTS, PAYMENT_LINKS } from "@/lib/payments";

/** Paywall modal — pick a shagun amount, pay via Razorpay link, downloads unlock. */
export default function PricingModal({ onClose }: { onClose: () => void }) {
  const t = useTranslations("paywall");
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
            <a
              key={amt}
              href={PAYMENT_LINKS[amt] || "#"}
              target="_blank"
              rel="noreferrer"
              className={`rounded-xl border-2 px-4 py-3 text-center transition ${
                PAYMENT_LINKS[amt]
                  ? "border-orange-200 bg-orange-50 hover:border-orange-500 hover:bg-orange-100"
                  : "pointer-events-none border-stone-200 bg-stone-50 opacity-50"
              }`}
            >
              <span className="block text-xl font-extrabold text-stone-900">₹{amt}</span>
              <span className="mt-0.5 block text-[11px] font-medium text-stone-500">{t("payButton")}</span>
            </a>
          ))}
        </div>
        <p className="mt-4 text-center text-[11px] leading-relaxed text-stone-400">{t("note")}</p>
      </div>
    </div>
  );
}
