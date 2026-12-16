"use client";

import Image from "next/image";
import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

type Photo = { src: string; alt: string };

// Galería de la ficha: foto grande + miniaturas. Tocar una miniatura la muestra arriba;
// las flechas (o el teclado) permiten pasar de una foto a otra.
export function ListingGallery({ photos }: { photos: Photo[] }) {
  const [current, setCurrent] = useState(0);
  const total = photos.length;
  const go = (i: number) => setCurrent((i + total) % total);
  const photo = photos[current];

  return (
    <div className="grid gap-2">
      <div
        className="group relative aspect-[16/9] overflow-hidden rounded-card bg-surface"
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") go(current - 1);
          if (e.key === "ArrowRight") go(current + 1);
        }}
      >
        <Image
          key={photo.src}
          src={photo.src}
          alt={photo.alt}
          fill
          priority={current === 0}
          sizes="(min-width: 1024px) 60vw, 100vw"
          className="anim-fade-in object-cover"
        />
        {total > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(current - 1)}
              aria-label="Foto anterior"
              className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-navy shadow-md transition hover:bg-white focus-visible:outline-3 focus-visible:outline-cyan"
            >
              <ChevronLeft size={22} aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => go(current + 1)}
              aria-label="Foto siguiente"
              className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-navy shadow-md transition hover:bg-white focus-visible:outline-3 focus-visible:outline-cyan"
            >
              <ChevronRight size={22} aria-hidden />
            </button>
            <span className="absolute bottom-3 right-3 rounded-full bg-navy/75 px-3 py-1 text-xs font-semibold text-white" aria-live="polite">
              {current + 1} / {total}
            </span>
          </>
        )}
      </div>

      {total > 1 && (
        <ul className="flex gap-2 overflow-x-auto pb-1">
          {photos.map((p, i) => (
            <li key={p.src} className="shrink-0">
              <button
                type="button"
                onClick={() => setCurrent(i)}
                aria-label={`Ver foto ${i + 1} de ${total}`}
                aria-current={i === current}
                className={`relative block h-16 w-24 overflow-hidden rounded-xl bg-surface transition duration-300 sm:h-20 sm:w-28 ${
                  i === current ? "ring-3 ring-turquoise" : "opacity-75 hover:-translate-y-0.5 hover:opacity-100"
                }`}
              >
                <Image src={p.src} alt="" fill sizes="112px" className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
