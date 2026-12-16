import { Search } from "lucide-react";
import { getCategories, getSearchLocations } from "@/lib/data";
import { LocationSelects } from "./LocationSelects";

const field =
  "w-full rounded-xl border border-border-soft bg-white py-2.5 pr-3 text-navy focus:outline-none focus:ring-2 focus:ring-cyan";
const select = `${field} pl-3 text-sm`;

// Formulario GET: deja los filtros en la URL. Texto libre y, debajo, provincia → localidad → categoría.
export async function SearchForm({
  values = {},
  compact = false,
}: {
  values?: { q?: string; provincia?: string; localidad?: string; categoria?: string };
  compact?: boolean;
}) {
  const [locations, categories] = await Promise.all([getSearchLocations(), getCategories()]);

  return (
    <form action="/buscar" className={`grid gap-3 ${compact ? "sm:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto]"}`}>
      <label className="relative col-span-full block">
        <span className="sr-only">¿Qué estás buscando?</span>
        <Search size={18} aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
        {/* text-base en celular: con letra más chica el iPhone hace zoom al tocar el campo */}
        <input
          type="search"
          name="q"
          defaultValue={values.q ?? ""}
          placeholder="¿Qué estás buscando?"
          maxLength={80}
          enterKeyHint="search"
          className={`${field} pl-10 text-base md:text-sm`}
        />
      </label>
      <LocationSelects locations={locations} provincia={values.provincia} localidad={values.localidad} className={select} />
      <label className="block">
        <span className="sr-only">Categoría</span>
        <select name="categoria" defaultValue={values.categoria ?? ""} className={select}>
          <option value="">Todas las categorías</option>
          {categories.map((c) => (
            <option key={c.id} value={c.slug}>{c.name}</option>
          ))}
        </select>
      </label>
      <button type="submit" className={`btn btn-secondary ${compact ? "sm:col-span-full" : "sm:col-span-full lg:col-span-1"}`}>
        <Search size={18} aria-hidden /> Buscar
      </button>
    </form>
  );
}
