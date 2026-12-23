import { DEFAULT_OG_IMAGES } from "@/lib/site";
export const instant = false;

import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Pagination } from "@/components/Pagination";
import { Suspense } from "react";
import { LayoutGrid, List } from "lucide-react";
import { ListingCard } from "@/components/ListingCard";
import { SearchForm } from "@/components/SearchForm";
import { getCategoryAttributes, searchListings, SEARCH_PAGE_SIZE } from "@/lib/data";
import type { AttributeDef, SearchFilters } from "@/lib/types";
import { getMyFavoriteIds } from "@/lib/user-data";

const BUSCAR_DESC =
  "Buscá alojamientos, actividades, gastronomía y servicios turísticos en toda la Argentina. Filtrá por destino, categoría y tema y contactá directo.";

// Todas las variantes con filtros o página apuntan a /buscar. Las búsquedas de texto libre (?q=)
// no se indexan, pero sí se siguen los links que tienen.
export async function generateMetadata({ searchParams }: PageProps<"/buscar">): Promise<Metadata> {
  const sp = await searchParams;
  return {
    title: "Buscar propuestas",
    description: BUSCAR_DESC,
    // Las búsquedas con texto no se indexan: no llevan canonical para no mandar señales contradictorias.
    alternates: { canonical: one(sp.q) ? null : "/buscar" },
    openGraph: {
      images: DEFAULT_OG_IMAGES,
      title: "Buscar propuestas",
      description: BUSCAR_DESC,
      url: "/buscar",
      siteName: "Vivitravels",
      locale: "es_AR",
      type: "website",
    },
    ...(one(sp.q) ? { robots: { index: false, follow: true } } : {}),
  };
}

type Params = { [key: string]: string | string[] | undefined };

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;
const num = (v: string | string[] | undefined) => {
  const s = one(v);
  if (!s) return undefined;
  const n = Number(s);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
};

export default function BuscarPage({ searchParams }: PageProps<"/buscar">) {
  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="mb-4 text-3xl font-bold">Buscar propuestas</h1>
      <Suspense fallback={<div className="min-h-screen"><div className="h-40 animate-pulse rounded-card bg-surface" /></div>}>
        <Results searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Results({ searchParams }: { searchParams: Promise<Params> }) {
  const sp = await searchParams;
  const orden = one(sp.orden);
  const categoria = one(sp.categoria);

  // Datos filtrables de la categoría elegida. Lo que venga en la URL de otro dato se ignora.
  const catAttrs: AttributeDef[] = categoria ? await getCategoryAttributes(categoria) : [];
  const attrs: Record<string, string | string[]> = {};
  const attrMin: Record<string, number> = {};
  for (const attr of catAttrs) {
    const v = sp[`attr_${attr.key}`];
    if (attr.type === "number") {
      const min = num(v);
      if (min !== undefined) attrMin[attr.key] = min;
    } else if (v) {
      attrs[attr.key] = Array.isArray(v) ? v.filter(Boolean) : v;
    }
  }

  const filters: SearchFilters = {
    q: one(sp.q),
    destino: one(sp.destino),
    provincia: one(sp.provincia),
    localidad: one(sp.localidad),
    categoria,
    tema: one(sp.tema),
    min: num(sp.min),
    max: num(sp.max),
    orden: orden === "precio_asc" || orden === "precio_desc" ? orden : "recomendados",
    attrs: Object.keys(attrs).length ? attrs : undefined,
    attrMin: Object.keys(attrMin).length ? attrMin : undefined,
  };
  const vista = one(sp.vista) === "galeria" ? "galeria" : "listado";
  // Next reutiliza la página al cambiar los parámetros y los campos conservan lo que tenían.
  // Con esta key los formularios se vuelven a crear y muestran siempre lo que dice la URL.
  const urlKey = JSON.stringify(sp);

  const page = Math.max(1, Math.floor(num(sp.pagina) ?? 1));
  const [{ items: listings, total }, favoriteIds] = await Promise.all([searchListings(filters, page), getMyFavoriteIds()]);
  const totalPages = Math.max(1, Math.ceil(total / SEARCH_PAGE_SIZE));

  // Una página que no existe (por ejemplo, de una búsqueda vieja) lleva a la última.
  const buildUrl = (overrides: Record<string, string | null>) => {
    const p = new URLSearchParams();
    for (const [k, val] of Object.entries(sp)) {
      const s = one(val);
      if (s) p.set(k, s);
    }
    for (const [k, v] of Object.entries(overrides)) {
      if (v === null) p.delete(k);
      else p.set(k, v);
    }
    const qs = p.toString();
    return qs ? `/buscar?${qs}` : "/buscar";
  };
  if (page > totalPages) redirect(buildUrl({ pagina: totalPages > 1 ? String(totalPages) : null }));

  // Al cambiar de vista se vuelve a la primera página.
  const withView = (v: string) => buildUrl({ vista: v, pagina: null });

  const input =
    "w-full rounded-xl border border-border-soft bg-white px-3 py-2 text-sm transition-shadow focus:outline-none focus:ring-2 focus:ring-cyan";

  return (
    <div className="grid gap-x-6 gap-y-5 lg:grid-cols-[260px_1fr] lg:grid-rows-[auto_1fr]">
      <div key={`buscador-${urlKey}`} className="rounded-card bg-surface p-3 lg:col-start-2 lg:row-start-1">
        <SearchForm
          compact
          values={{
            q: filters.q,
            provincia: filters.provincia,
            localidad: filters.localidad,
            categoria: filters.categoria,
          }}
        />
      </div>

      <aside className="space-y-4 lg:col-start-1 lg:row-span-2 lg:row-start-1">
        <form key={urlKey} action="/buscar" className="space-y-4 rounded-card border border-border-soft p-4">
          {/* Mantiene los filtros que no se editan en este panel */}
          {filters.q && <input type="hidden" name="q" value={filters.q} />}
          {filters.destino && <input type="hidden" name="destino" value={filters.destino} />}
          {filters.provincia && <input type="hidden" name="provincia" value={filters.provincia} />}
          {filters.localidad && <input type="hidden" name="localidad" value={filters.localidad} />}
          {filters.categoria && <input type="hidden" name="categoria" value={filters.categoria} />}
          {filters.tema && <input type="hidden" name="tema" value={filters.tema} />}
          <input type="hidden" name="vista" value={vista} />

          <p className="font-bold">Filtros</p>

          {/* Atributos por categoría */}
          {catAttrs.map((attr) => {
            if (attr.type === "number") {
              return (
                <label key={attr.key} className="block space-y-1">
                  <span className="text-sm font-semibold">{attr.label}</span>
                  <input
                    name={`attr_${attr.key}`}
                    type="number"
                    min={0}
                    step="any"
                    defaultValue={attrMin[attr.key]}
                    placeholder="Desde…"
                    className={input}
                  />
                </label>
              );
            }
            if (!attr.options || (attr.type !== "select" && attr.type !== "multiselect")) return null;
            return (
            <fieldset key={attr.key} className="space-y-2">
              <legend className="mb-1 text-sm font-semibold">{attr.label}</legend>
              {attr.type === "select" && attr.options ? (
                <select
                  name={`attr_${attr.key}`}
                  defaultValue={typeof attrs[attr.key] === "string" ? (attrs[attr.key] as string) : ""}
                  className={input}
                >
                  <option value="">Cualquiera</option>
                  {attr.options.map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              ) : attr.type === "multiselect" && attr.options ? (
                <div className="space-y-1.5">
                  {attr.options.map((opt) => {
                    const selected = Array.isArray(attrs[attr.key])
                      ? (attrs[attr.key] as string[]).includes(opt)
                      : attrs[attr.key] === opt;
                    return (
                      <label key={opt} className="flex cursor-pointer items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          name={`attr_${attr.key}`}
                          value={opt}
                          defaultChecked={selected}
                          className="h-4 w-4 rounded border-border-soft accent-turquoise"
                        />
                        {opt}
                      </label>
                    );
                  })}
                </div>
              ) : null}
            </fieldset>
          )})}


          <fieldset className="space-y-2">
            <legend className="mb-1 text-sm font-semibold">Precio desde (ARS)</legend>
            <div className="grid grid-cols-2 gap-2">
              <label>
                <span className="sr-only">Mínimo</span>
                <input name="min" type="number" min={0} defaultValue={filters.min} placeholder="Mín." className={input} />
              </label>
              <label>
                <span className="sr-only">Máximo</span>
                <input name="max" type="number" min={0} defaultValue={filters.max} placeholder="Máx." className={input} />
              </label>
            </div>
          </fieldset>
          <label className="block space-y-1">
            <span className="text-sm font-semibold">Ordenar por</span>
            <select name="orden" defaultValue={filters.orden} className={input}>
              <option value="recomendados">Recomendados</option>
              <option value="precio_asc">Menor precio</option>
              <option value="precio_desc">Mayor precio</option>
            </select>
          </label>
          <div className="flex gap-2">
            <button type="submit" className="btn btn-secondary flex-1 !py-2 text-sm">Aplicar</button>
            <Link
              href={filters.categoria ? `/buscar?categoria=${filters.categoria}` : "/buscar"}
              className="btn btn-ghost !py-2 text-sm"
            >
              Limpiar
            </Link>
          </div>
        </form>
      </aside>

      <section className="lg:col-start-2">
        <div className="mb-4 flex items-center justify-between">
          <p className="text-sm text-muted" aria-live="polite">
            {total} {total === 1 ? "resultado" : "resultados"}
            {totalPages > 1 && ` · página ${page} de ${totalPages}`}
          </p>
          <div className="flex gap-1" role="group" aria-label="Vista de resultados">
            <Link
              href={withView("listado")}
              aria-current={vista === "listado"}
              className={`flex items-center gap-1 rounded-lg px-3 py-1.5 text-sm transition-colors duration-200 ${vista === "listado" ? "bg-turquoise text-white" : "border border-border-soft"}`}
            >
              <List size={16} aria-hidden /> Listado
            </Link>
            <Link
              href={withView("galeria")}
              aria-current={vista === "galeria"}
              className={`flex items-center gap-1 rounded-lg px-3 py-1.5 text-sm transition-colors duration-200 ${vista === "galeria" ? "bg-turquoise text-white" : "border border-border-soft"}`}
            >
              <LayoutGrid size={16} aria-hidden /> Galería
            </Link>
          </div>
        </div>

        {listings.length ? (
          <ul className={vista === "galeria" ? "grid gap-5 sm:grid-cols-2 xl:grid-cols-3" : "space-y-4"}>
            {listings.map((l, i) => (
              <li
                key={l.id}
                className={`flex ${i < (vista === "galeria" ? 6 : 3) ? "anim-fade-up" : "reveal"}`}
                style={{ "--d": i } as React.CSSProperties}
              >
                <ListingCard listing={l} layout={vista === "galeria" ? "grid" : "row"} isFavorited={favoriteIds.has(l.id)} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="anim-fade-in rounded-card border border-dashed border-border-soft p-10 text-center text-muted">
            No encontramos propuestas con esos filtros. Probá ampliar la búsqueda.
          </p>
        )}
        <Pagination current={page} total={totalPages} hrefFor={(n) => buildUrl({ pagina: n > 1 ? String(n) : null })} />
      </section>
    </div>
  );
}
