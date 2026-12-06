"use client";

import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "@/i18n/navigation";

/** Horizontal scroll-snap template strip with arrow buttons. */
export default function TemplateCarousel({
  items,
}: {
  items: { id: string; name: string }[];
}) {
  const strip = useRef<HTMLDivElement>(null);
  const scrollBy = (dir: number) =>
    strip.current?.scrollBy({ left: dir * strip.current.clientWidth * 0.8, behavior: "smooth" });
  return (
    <div className="relative">
      <button
        type="button"
        aria-label="Scroll templates left"
        onClick={() => scrollBy(-1)}
        className="absolute -left-3 top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-stone-200 bg-white text-stone-600 shadow-md transition hover:bg-orange-50 hover:text-orange-700 sm:flex"
      >
        <ChevronLeft size={20} />
      </button>
      <button
        type="button"
        aria-label="Scroll templates right"
        onClick={() => scrollBy(1)}
        className="absolute -right-3 top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-stone-200 bg-white text-stone-600 shadow-md transition hover:bg-orange-50 hover:text-orange-700 sm:flex"
      >
        <ChevronRight size={20} />
      </button>
      <div
        ref={strip}
        className="flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-smooth px-1 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {items.map((it) => (
          <Link
            key={it.id}
            href="/create"
            className="group w-44 shrink-0 snap-start overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg sm:w-52"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- static export */}
            <img
              src={`/template-previews/${it.id}.webp`}
              alt={it.name}
              loading="lazy"
              className="aspect-[360/509] w-full object-cover object-top"
            />
            <div className="border-t border-stone-100 px-3 py-2.5 text-center text-sm font-semibold text-stone-800 group-hover:text-orange-700">
              {it.name}
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
