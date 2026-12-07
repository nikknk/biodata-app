"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Check, Download, FileImage, Link2, RotateCcw, Trash2, Undo2 } from "lucide-react";
import { pdf } from "@react-pdf/renderer";
import PricingModal from "./PricingModal";
import { captureUnlockFromUrl, isUnlocked, paymentsEnabled } from "@/lib/payments";
import QRCode from "qrcode";
import { TEMPLATE_IDS, type OutputLocale } from "@/lib/biodata";
import { draftName, useBiodataStore } from "@/store/biodata-store";
import { buildBiodataDocument } from "@/pdf/document";
import { encodeShareData } from "@/lib/share";
import { cn } from "@/lib/cn";

const ACCENTS = ["#0d9488", "#7c3aed", "#0369a1", "#be123c", "#65a30d"];

export function TemplatePicker() {
  const t = useTranslations();
  const template = useBiodataStore((s) => s.data.template);
  const accent = useBiodataStore((s) => s.data.accent);
  const setTemplate = useBiodataStore((s) => s.setTemplate);
  const setTopLevel = useBiodataStore((s) => s.setTopLevel);

  return (
    <div>
      <p className="mb-2 text-xs font-semibold tracking-wide text-stone-500 uppercase">
        {t("editor.template")}
      </p>
      <div className="grid grid-cols-3 gap-2">
        {TEMPLATE_IDS.map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => setTemplate(id)}
            className={cn(
              "group rounded-xl border-2 p-1.5 text-left transition",
              template === id
                ? "border-orange-500 ring-2 ring-orange-500/20"
                : "border-stone-200 hover:border-stone-300",
            )}
          >
            <div className="mb-1 h-16 w-full overflow-hidden rounded-md">
              <TemplateThumb id={id} />
            </div>
            <span className="block px-0.5 text-xs font-medium text-stone-700">
              {t(`templates.${id}`)}
            </span>
          </button>
        ))}
      </div>
      {template === "modern" && (
        <div className="mt-2 flex items-center gap-1.5">
          {ACCENTS.map((c) => (
            <button
              key={c}
              type="button"
              aria-label={c}
              onClick={() => setTopLevel({ accent: c })}
              className={cn(
                "h-6 w-6 rounded-full border-2",
                accent === c ? "border-stone-800" : "border-white shadow",
              )}
              style={{ backgroundColor: c }}
            />
          ))}
        </div>
      )}
    </div>
  );
}


const THUMB: Record<string, { border: number; header: string; accent: string; dark?: string }> = {
  traditional: { border: 2, header: "diamond", accent: "#b45309" },
  royal: { border: 0, header: "band", accent: "#6d0f2b" },
  modern: { border: 0, header: "bar", accent: "#2563eb" },
  floral: { border: 1, header: "floral", accent: "#f472b6" },
  emerald: { border: 0, header: "sidebar", accent: "#065f46" },
  mandala: { border: 1, header: "mandala", accent: "#d97706" },
  peacock: { border: 2, header: "feather", accent: "#0f766e" },
  jharokha: { border: 2, header: "arch", accent: "#b45309" },
  toran: { border: 0, header: "toran", accent: "#d97706" },
  banarasi: { border: 2, header: "zari", accent: "#4c1d95" },
  kalash: { border: 1, header: "kalash", accent: "#b91c1c" },
  navy: { border: 1, header: "navy", accent: "#1e3a8a" },
  imperial: { border: 1, header: "mandala", accent: "#ecc76f", dark: "#2b1240" },
  sindoor: { border: 1, header: "floral", accent: "#f0cd75", dark: "#4a0d16" },
  firuza: { border: 1, header: "mandala", accent: "#eed489", dark: "#0d3237" },
};

function TemplateThumb({ id }: { id: string }) {
  const t = THUMB[id] ?? THUMB.traditional;
  const rows = [0, 1, 2, 3, 4].map((i) => (
    <rect key={i} x={8} y={30 + i * 8} width={44} height={2.5} rx={1} fill={t.dark ? "#a5946c" : "#d6d3d1"} />
  ));
  return (
    <svg viewBox="0 0 60 76" className="h-full w-full">
      <rect x={2} y={2} width={56} height={72} rx={2} fill={t.dark ?? "#fffdf8"} stroke={t.accent}
        strokeWidth={t.border || 0.5} strokeOpacity={0.9} />
      {t.border === 2 && (
        <rect x={5} y={5} width={50} height={66} rx={1} fill="none" stroke={t.accent} strokeWidth={0.5} />
      )}
      {t.header === "band" && <rect x={2} y={2} width={56} height={16} rx={2} fill={t.accent} />}
      {t.header === "bar" && <rect x={2} y={2} width={5} height={72} fill={t.accent} />}
      {t.header === "sidebar" && <rect x={2} y={2} width={18} height={72} fill={t.accent} opacity={0.85} />}
      {t.header === "diamond" && <rect x={26} y={7} width={8} height={8} transform="rotate(45 30 11)" fill={t.accent} />}
      {t.header === "floral" && <><circle cx={14} cy={12} r={4} fill={t.accent} opacity={0.6} /><circle cx={46} cy={12} r={4} fill={t.accent} opacity={0.6} /></>}
      {t.header === "mandala" && <circle cx={30} cy={12} r={7} fill="none" stroke={t.accent} strokeWidth={1.5} />}
      {t.header === "feather" && <ellipse cx={30} cy={12} rx={7} ry={5} fill="none" stroke={t.accent} strokeWidth={1.5} />}
      {t.header === "arch" && <rect x={24} y={6} width={12} height={14} rx={6} fill="none" stroke={t.accent} strokeWidth={1.5} />}
      {t.header === "toran" && [0,1,2,3,4,5].map((i) => <circle key={i} cx={8 + i * 9} cy={8} r={3} fill={t.accent} />)}
      {t.header === "zari" && <rect x={8} y={7} width={44} height={4} fill={t.accent} opacity={0.7} />}
      {t.header === "kalash" && <><rect x={24} y={10} width={12} height={9} rx={4} fill={t.accent} /><circle cx={30} cy={7} r={2.5} fill="#92400e" /></>}
      {t.header === "navy" && <rect x={8} y={7} width={20} height={5} fill={t.accent} />}
      <rect x={t.header === "sidebar" ? 24 : 8} y={22} width={30} height={4} rx={1} fill={t.accent} opacity={0.6} />
      <g transform={t.header === "sidebar" ? "translate(16,0)" : ""}>{rows}</g>
    </svg>
  );
}

export function CoverToggle() {
  const t = useTranslations("editor");
  const cover = useBiodataStore((s) => s.data.coverPage ?? false);
  const setTopLevel = useBiodataStore((s) => s.setTopLevel);
  return (
    <label className="flex items-center justify-between">
      <span className="text-xs font-semibold tracking-wide text-stone-500 uppercase">
        {t("coverPage")}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={cover}
        onClick={() => setTopLevel({ coverPage: !cover })}
        className={cn(
          "relative h-5 w-9 rounded-full transition",
          cover ? "bg-orange-600" : "bg-stone-300",
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition",
            cover ? "left-[18px]" : "left-0.5",
          )}
        />
      </button>
    </label>
  );
}

export function PageBgPicker() {
  const t = useTranslations("editor");
  const bg = useBiodataStore((s) => s.data.pageBackground ?? "template");
  const setTopLevel = useBiodataStore((s) => s.setTopLevel);
  const opts = [
    "template",
    "white",
    "ivory",
    "cream",
    "blush",
    "mint",
    "sandal",
  ] as const;
  const swatch: Record<string, string> = {
    template: "conic-gradient(#f0abfc, #93c5fd, #86efac, #fde68a, #f0abfc)",
    white: "#ffffff",
    ivory: "#fefcf3",
    cream: "#fdf6e3",
    blush: "#fdf0ee",
    mint: "#f0f7f0",
    sandal: "#f5ead3",
  };
  return (
    <div>
      <p className="mb-2 text-xs font-semibold tracking-wide text-stone-500 uppercase">
        {t("pageBg")}
      </p>
      <div className="flex flex-wrap gap-1.5">
        {opts.map((o) => (
          <button
            key={o}
            type="button"
            onClick={() => setTopLevel({ pageBackground: o })}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition",
              bg === o
                ? "border-orange-500 bg-orange-50 text-orange-800"
                : "border-stone-300 bg-white text-stone-600 hover:border-orange-300",
            )}
          >
            <span
              className="block h-3.5 w-3.5 rounded-full border border-stone-300"
              style={{ background: swatch[o] }}
            />
            {t(`bgs.${o}`)}
          </button>
        ))}
      </div>
    </div>
  );
}

export function PageBorderPicker() {
  const t = useTranslations("editor");
  const pageBorder = useBiodataStore((s) => s.data.pageBorder ?? "template");
  const setTopLevel = useBiodataStore((s) => s.setTopLevel);
  const opts = [
    "template",
    "none",
    "line",
    "double",
    "ornate",
    "floral",
  ] as const;
  return (
    <div>
      <p className="mb-2 text-xs font-semibold tracking-wide text-stone-500 uppercase">
        {t("pageBorder")}
      </p>
      <div className="flex flex-wrap gap-1.5">
        {opts.map((o) => (
          <button
            key={o}
            type="button"
            onClick={() => setTopLevel({ pageBorder: o })}
            className={cn(
              "rounded-lg border px-3 py-1.5 text-xs font-medium transition",
              pageBorder === o
                ? "border-orange-500 bg-orange-600 text-white"
                : "border-stone-300 bg-white text-stone-600 hover:border-orange-300",
            )}
          >
            {t(`borders.${o}`)}
          </button>
        ))}
      </div>
    </div>
  );
}

export function OutputLocaleToggle() {
  const t = useTranslations("editor");
  const outputLocale = useBiodataStore((s) => s.data.outputLocale);
  const setOutputLocale = useBiodataStore((s) => s.setOutputLocale);
  const opts: { v: OutputLocale; l: string }[] = [
    { v: "en", l: "English" },
    { v: "hi", l: "हिन्दी" },
  ];
  return (
    <div>
      <p className="mb-2 text-xs font-semibold tracking-wide text-stone-500 uppercase">
        {t("outputLanguage")}
      </p>
      <div className="inline-flex rounded-lg border border-stone-300 bg-white p-0.5">
        {opts.map((o) => (
          <button
            key={o.v}
            type="button"
            onClick={() => setOutputLocale(o.v)}
            className={cn(
              "rounded-md px-4 py-1.5 text-sm font-medium transition",
              outputLocale === o.v
                ? "bg-orange-600 text-white"
                : "text-stone-600 hover:bg-stone-100",
            )}
          >
            {o.l}
          </button>
        ))}
      </div>
      <p className="mt-1 text-xs text-stone-500">{t("outputLanguageHint")}</p>
    </div>
  );
}

export function ActionBar({ compact = false }: { compact?: boolean }) {
  const t = useTranslations("editor");
  const uiLocale = useLocale();
  const data = useBiodataStore((s) => s.data);
  const undo = useBiodataStore((s) => s.undo);
  const hasPast = useBiodataStore((s) => s.past.length > 0);
  const [busy, setBusy] = useState(false);
  const [imgBusy, setImgBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showPricing, setShowPricing] = useState(false);
  const [unlocked, setUnlocked] = useState(() => !paymentsEnabled());

  useEffect(() => {
    captureUnlockFromUrl();
    // deferred — react forbids synchronous setState inside effects
    queueMicrotask(() => setUnlocked(!paymentsEnabled() || isUnlocked()));
  }, []);

  /** Payment gate: run the action only when unlocked, else open pricing. */
  function gated(action: () => void) {
    if (unlocked) action();
    else setShowPricing(true);
  }

  async function download() {
    setBusy(true);
    try {
      const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
      const shareUrl = `${location.origin}${base}/${uiLocale}/create/#d=${encodeShareData(data)}`;
      const qr = await QRCode.toDataURL(shareUrl, { width: 128, margin: 0 });
      const blob = await pdf(buildBiodataDocument(data, qr)).toBlob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      const name = data.personal.name.trim() || "biodata";
      a.href = url;
      a.download = `${name.replace(/\s+/g, "-").toLowerCase()}-biodata.pdf`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    } finally {
      setBusy(false);
    }
  }

  async function downloadPng() {
    setImgBusy(true);
    try {
      const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
      const shareUrl = `${location.origin}${base}/${uiLocale}/create/#d=${encodeShareData(data)}`;
      const qr = await QRCode.toDataURL(shareUrl, { width: 128, margin: 0 });
      const blob = await pdf(buildBiodataDocument(data, qr)).toBlob();
      const buf = await blob.arrayBuffer();
      const pdfjs = await import("pdfjs-dist");
      pdfjs.GlobalWorkerOptions.workerSrc = new URL(
        "pdfjs-dist/build/pdf.worker.min.mjs",
        import.meta.url,
      ).toString();
      const doc = await pdfjs.getDocument({ data: buf }).promise;
      const page = await doc.getPage(1);
      const scale = 2;
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement("canvas");
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      await page.render({
        canvasContext: canvas.getContext("2d")!,
        viewport,
      }).promise;
      canvas.toBlob((b) => {
        if (!b) return;
        const url = URL.createObjectURL(b);
        const a = document.createElement("a");
        const name = data.personal.name.trim() || "biodata";
        a.href = url;
        a.download = `${name.replace(/\s+/g, "-").toLowerCase()}-biodata.png`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
      }, "image/png");
    } finally {
      setImgBusy(false);
    }
  }

  async function share() {
    const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
    const url = `${location.origin}${base}/${uiLocale}/create/#d=${encodeShareData(data)}`;
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  const pad = compact ? "px-3 py-1.5" : "px-4 py-2";
  const sz = compact ? "text-xs" : "text-sm";
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={() => gated(() => void download())}
        disabled={busy}
        className={`inline-flex items-center gap-1.5 rounded-lg bg-orange-600 ${pad} ${sz} font-semibold text-white shadow-sm hover:bg-orange-700 disabled:opacity-60`}
      >
        <Download size={compact ? 14 : 16} />
        {busy ? t("downloading") : t("download")}
      </button>
      <button
        type="button"
        onClick={() => gated(() => void downloadPng())}
        disabled={imgBusy}
        title={t("downloadPngHint")}
        className={`inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white ${pad} ${sz} font-medium text-stone-700 hover:bg-stone-100 disabled:opacity-60`}
      >
        <FileImage size={compact ? 14 : 16} /> {imgBusy ? t("downloading") : t("downloadPng")}
      </button>
      <button
        type="button"
        onClick={() => gated(() => void share())}
        title={t("shareHint")}
        className={`inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white ${pad} ${sz} font-medium text-stone-700 hover:bg-stone-100`}
      >
        {copied ? <Check size={compact ? 14 : 16} className="text-green-600" /> : <Link2 size={compact ? 14 : 16} />}
        {copied ? t("copied") : t("share")}
      </button>
      <button
        type="button"
        onClick={undo}
        disabled={!hasPast}
        title="Ctrl+Z"
        className={`inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 ${compact ? "py-1.5" : "py-2"} ${sz} text-stone-600 hover:bg-stone-100 disabled:opacity-40`}
      >
        <Undo2 size={compact ? 13 : 15} /> {t("undo")}
      </button>
      {showPricing && (
        <PricingModal
          onClose={() => setShowPricing(false)}
          onUnlocked={() => {
            setUnlocked(true);
            setShowPricing(false);
          }}
        />
      )}
    </div>
  );
}

/** Draft switcher + reset — lives inside the Details tab. */
export function DraftRow() {
  const t = useTranslations("editor");
  const reset = useBiodataStore((s) => s.reset);
  return (
    <div className="flex items-center gap-2">
      <DraftPicker />
      <button
        type="button"
        onClick={() => {
          if (window.confirm(t("resetConfirm"))) reset();
        }}
        className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs text-stone-600 hover:bg-stone-100"
      >
        <RotateCcw size={13} /> {t("reset")}
      </button>
    </div>
  );
}

export function DraftPicker() {
  const t = useTranslations("editor");
  const drafts = useBiodataStore((s) => s.drafts);
  const data = useBiodataStore((s) => s.data);
  const activeId = useBiodataStore((s) => s.activeId);
  const switchDraft = useBiodataStore((s) => s.switchDraft);
  const newDraft = useBiodataStore((s) => s.newDraft);
  const deleteDraft = useBiodataStore((s) => s.deleteDraft);
  const ids = Object.keys(drafts);
  const all = ids.includes(activeId)
    ? ids
    : [activeId, ...ids];

  const label = (id: string, i: number) =>
    draftName(drafts[id] ?? { data, updatedAt: 0 }, i);

  return (
    <div className="flex items-center gap-1.5">
      <select
        value={activeId}
        onChange={(e) => switchDraft(e.target.value)}
        className="max-w-[160px] rounded-lg border border-stone-300 bg-white px-2 py-1.5 text-xs text-stone-700"
        title={t("drafts")}
      >
        {all.map((id, i) => (
          <option key={id} value={id}>
            {label(id, i)}
          </option>
        ))}
      </select>
      <button
        type="button"
        onClick={newDraft}
        title={t("newDraft")}
        className="rounded-lg border border-stone-300 bg-white px-2 py-1.5 text-xs font-medium text-stone-600 hover:bg-stone-100"
      >
        + {t("newDraft")}
      </button>
      {all.length > 1 && (
        <button
          type="button"
          onClick={() => {
            if (window.confirm(t("deleteDraftConfirm"))) deleteDraft(activeId);
          }}
          title={t("deleteDraft")}
          className="rounded-lg border border-stone-200 bg-white p-1.5 text-stone-400 hover:border-red-300 hover:text-red-600"
        >
          <Trash2 size={13} />
        </button>
      )}
    </div>
  );
}

function ChipRow<K extends string>({
  label,
  value,
  opts,
  onPick,
  swatch,
}: {
  label: string;
  value: K;
  opts: readonly K[];
  onPick: (v: K) => void;
  swatch?: Record<string, string>;
}) {
  const t = useTranslations("editor");
  return (
    <div className="mb-3">
      <p className="mb-1.5 text-xs font-medium text-stone-600">{label}</p>
      <div className="flex flex-wrap gap-1.5">
        {opts.map((o) => (
          <button
            key={o}
            type="button"
            onClick={() => onPick(o)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition",
              value === o
                ? "border-orange-500 bg-orange-50 text-orange-800"
                : "border-stone-300 bg-white text-stone-600 hover:border-stone-400",
            )}
          >
            {swatch?.[o] && (
              <span
                className="h-3.5 w-3.5 rounded-full border border-stone-300"
                style={{ background: swatch[o] }}
              />
            )}
            {t(`opt.${o}` as never)}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Design-studio card — per-template editable options. */
export function CustomizeCard() {
  const t = useTranslations("editor");
  const data = useBiodataStore((s) => s.data);
  const setTopLevel = useBiodataStore((s) => s.setTopLevel);
  const PAL: Record<string, string> = {
    template: "conic-gradient(#9f1239,#ea580c,#0f766e,#1e3a5f,#6d28d9,#9f1239)",
    maroonGold: "linear-gradient(135deg,#9f1239 50%,#b45309 50%)",
    saffron: "linear-gradient(135deg,#ea580c 50%,#9a3412 50%)",
    tealGold: "linear-gradient(135deg,#0f766e 50%,#b45309 50%)",
    navyGold: "linear-gradient(135deg,#1e3a5f 50%,#b45309 50%)",
    plum: "linear-gradient(135deg,#6d28d9 50%,#a21caf 50%)",
    forest: "linear-gradient(135deg,#166534 50%,#b45309 50%)",
    charcoal: "linear-gradient(135deg,#334155 50%,#64748b 50%)",
  };
  return (
    <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm">
      <p className="mb-3 text-xs font-semibold tracking-wide text-stone-500 uppercase">
        {t("customize")}
      </p>
      <ChipRow
        label={t("accentPalette")}
        value={data.accentPalette ?? "template"}
        opts={["template","maroonGold","saffron","tealGold","navyGold","plum","forest","charcoal"]}
        swatch={PAL}
        onPick={(v) => setTopLevel({ accentPalette: v })}
      />
      <ChipRow
        label={t("density")}
        value={data.density ?? "comfortable"}
        opts={["compact","comfortable","spacious"]}
        onPick={(v) => setTopLevel({ density: v })}
      />
      <ChipRow
        label={t("bgTexture")}
        value={data.bgTexture ?? "none"}
        opts={["none","dots","buttis","paisley","weave"]}
        onPick={(v) => setTopLevel({ bgTexture: v })}
      />
      <ChipRow
        label={t("fontPair")}
        value={data.fontPair ?? "serif"}
        opts={["serif","modern","devanagari"]}
        onPick={(v) => setTopLevel({ fontPair: v })}
      />
      <ChipRow
        label={t("photoSize")}
        value={data.photoSize ?? "regular"}
        opts={["small","regular","large"]}
        onPick={(v) => setTopLevel({ photoSize: v })}
      />
      <label className="flex items-center justify-between">
        <span className="text-xs font-medium text-stone-600">
          {t("bilingualLabels")}
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={data.bilingualLabels ?? false}
          onClick={() =>
            setTopLevel({ bilingualLabels: !(data.bilingualLabels ?? false) })
          }
          className={cn(
            "relative h-5 w-9 rounded-full transition",
            data.bilingualLabels ? "bg-orange-600" : "bg-stone-300",
          )}
        >
          <span
            className={cn(
              "absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition",
              data.bilingualLabels ? "left-[18px]" : "left-0.5",
            )}
          />
        </button>
      </label>
    </div>
  );
}
