import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

// Páginas a mostrar: la primera, la última y las vecinas de la actual, con "…" en los saltos.
function pageList(current: number, total: number): (number | "gap")[] {
  const wanted = new Set([1, total, current - 1, current, current + 1]);
  const pages = [...wanted].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
  const out: (number | "gap")[] = [];
  pages.forEach((p, i) => {
    if (i > 0 && p - pages[i - 1] > 1) out.push("gap");
    out.push(p);
  });
  return out;
}

export function Pagination({
  current,
  total,
  hrefFor,
}: {
  current: number;
  total: number;
  hrefFor: (page: number) => string;
}) {
  if (total <= 1) return null;
  const base = "flex h-10 min-w-10 items-center justify-center rounded-lg border px-3 text-sm font-semibold transition-colors";
  const idle = "border-border-soft text-navy hover:bg-surface";
  return (
    <nav aria-label="Paginación de resultados" className="mt-8 flex flex-wrap items-center justify-center gap-2">
      {current > 1 ? (
        <Link href={hrefFor(current - 1)} rel="prev" className={`${base} ${idle} gap-1`}>
          <ChevronLeft size={16} aria-hidden /> Anterior
        </Link>
      ) : null}
      {pageList(current, total).map((p, i) =>
        p === "gap" ? (
          <span key={`g${i}`} aria-hidden className="px-1 text-muted">…</span>
        ) : (
          <Link
            key={p}
            href={hrefFor(p)}
            aria-current={p === current ? "page" : undefined}
            aria-label={`Página ${p}`}
            className={`${base} ${p === current ? "border-turquoise bg-turquoise text-white" : idle}`}
          >
            {p}
          </Link>
        ),
      )}
      {current < total ? (
        <Link href={hrefFor(current + 1)} rel="next" className={`${base} ${idle} gap-1`}>
          Siguiente <ChevronRight size={16} aria-hidden />
        </Link>
      ) : null}
    </nav>
  );
}
