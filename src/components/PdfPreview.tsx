"use client";

import { useEffect, useMemo, useState } from "react";
import { pdf } from "@react-pdf/renderer";
import { useBiodataStore } from "@/store/biodata-store";
import QRCode from "qrcode";
import { buildBiodataDocument } from "@/pdf/document";
import { encodeShareData } from "@/lib/share";

/** Debounce store changes so the PDF regenerates at most ~every 400ms. */
function useDebounced<T>(value: T, delay = 400): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return v;
}

/**
 * Preview renders rasterized page images rather than the browser PDF viewer:
 * no viewer download button, no copyable document text, no blob-iframe leak —
 * while users still see their live data exactly as it will print.
 */
export default function PdfPreview() {
  const data = useBiodataStore((s) => s.data);
  const debounced = useDebounced(data);
  const [qr, setQr] = useState<string>();
  const [pages, setPages] = useState<string[]>([]);

  useEffect(() => {
    let alive = true;
    const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
    const url = `${location.origin}${base}/en/create/#d=${encodeShareData(debounced)}`;
    QRCode.toDataURL(url, { width: 128, margin: 0 }).then((u) => {
      if (alive) setQr(u);
    });
    return () => {
      alive = false;
    };
  }, [debounced]);

  const doc = useMemo(
    () => buildBiodataDocument(debounced, qr),
    [debounced, qr],
  );

  useEffect(() => {
    let alive = true;
    let pdfDoc: { destroy: () => Promise<void> } | undefined;
    (async () => {
      try {
        const blob = await pdf(doc as never).toBlob();
        const buf = await blob.arrayBuffer();
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = new URL(
          "pdfjs-dist/build/pdf.worker.min.mjs",
          import.meta.url,
        ).toString();
        const d = await pdfjs.getDocument({ data: buf }).promise;
        pdfDoc = d;
        const out: string[] = [];
        for (let n = 1; n <= d.numPages; n++) {
          const page = await d.getPage(n);
          const viewport = page.getViewport({ scale: 1.6 });
          const canvas = document.createElement("canvas");
          canvas.width = viewport.width;
          canvas.height = viewport.height;
          await page.render({
            canvasContext: canvas.getContext("2d")!,
            viewport,
          }).promise;
          out.push(canvas.toDataURL("image/jpeg", 0.85));
        }
        if (alive) setPages(out);
      } catch {
        // transient regeneration race — next debounce cycle repaints
      }
    })();
    return () => {
      alive = false;
      void pdfDoc?.destroy();
    };
  }, [doc]);

  return (
    <div className="h-full w-full overflow-y-auto bg-stone-200 py-4">
      <div className="mx-auto flex w-fit flex-col gap-4">
        {pages.length === 0 && (
          <div className="px-8 py-16 text-sm text-stone-500">…</div>
        )}
        {pages.map((src, i) => (
          // eslint-disable-next-line @next/next/no-img-element -- generated canvas data
          <img
            key={i}
            src={src}
            alt=""
            draggable={false}
            className="block w-[540px] max-w-full select-none shadow-md"
          />
        ))}
      </div>
    </div>
  );
}
