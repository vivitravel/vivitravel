import { Search } from "lucide-react";
import { getCategories, getSearchLocations } from "@/lib/data";
import { LocationSelects } from "./LocationSelects";

const field =
  "w-full rounded-xl border border-border-soft bg-white px-3 py-2.5 text-sm text-navy focus:outline-none focus:ring-2 focus:ring-cyan";

// Formulario GET: deja los filtros en la URL. Provincia → localidad → categoría.
export async function SearchForm({
  values = {},
  compact = false,
}: {
  values?: { provincia?: string; localidad?: string; categoria?: string };
  compact?: boolean;
}) {
  const [locations, categories] = await Promise.all([getSearchLocations(), getCategories()]);

  return (
    <form action="/buscar" className={`grid gap-3 ${compact ? "md:grid-cols-4" : "md:grid-cols-[1fr_1fr_1fr_auto]"}`}>
      <LocationSelects locations={locations} provincia={values.provincia} localidad={values.localidad} className={field} />
      <label className="block">
        <span className="sr-only">Categoría</span>
        <select name="categoria" defaultValue={values.categoria ?? ""} className={field}>
          <option value="">Todas las categorías</option>
          {categories.map((c) => (
            <option key={c.id} value={c.slug}>{c.name}</option>
          ))}
        </select>
      </label>
      <button type="submit" className="btn btn-secondary">
        <Search size={18} aria-hidden /> Buscar
      </button>
    </form>
  );
}
