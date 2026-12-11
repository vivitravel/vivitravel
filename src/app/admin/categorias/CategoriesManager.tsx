"use client";

import { useActionState } from "react";
import { removeCategory, saveCategory } from "@/app/actions/catalog";
import { DeleteForm, field, label, Message } from "../CatalogShared";
import { AttributesManager, type AdminAttribute } from "./AttributesManager";

export type AdminCategory = {
  id: string;
  name: string;
  sort_order: number;
  attributes: AdminAttribute[];
};

function CategoryForm({ category: c }: { category?: AdminCategory }) {
  const [state, action, pending] = useActionState(saveCategory, null);
  return (
    <form action={action} className="space-y-3">
      {c && <input type="hidden" name="id" value={c.id} />}
      <div className="grid gap-3 sm:grid-cols-[1fr_6rem]">
        <label className="block">
          <span className={label}>Nombre</span>
          <input name="name" required defaultValue={c?.name} className={field} />
        </label>
        <label className="block">
          <span className={label}>Orden</span>
          <input name="sort_order" type="number" defaultValue={c?.sort_order ?? 0} className={field} />
        </label>
      </div>
      <Message state={state} />
      <button type="submit" disabled={pending} className={`btn ${c ? "btn-secondary" : "btn-primary"} !py-2 text-sm disabled:opacity-60`}>
        {pending ? "Guardando…" : c ? "Guardar cambios" : "Agregar categoría"}
      </button>
    </form>
  );
}

export function CategoriesManager({ categories }: { categories: AdminCategory[] }) {
  return (
    <div className="space-y-6">
      <h2 className="text-xl font-bold text-navy">Categorías</h2>

      <details className="rounded-card border border-border-soft bg-white p-5">
        <summary className="cursor-pointer font-bold text-turquoise">+ Agregar una categoría</summary>
        <div className="mt-4">
          <CategoryForm />
        </div>
      </details>

      <ul className="space-y-3">
        {categories.map((c) => (
          <li key={c.id} className="rounded-card border border-border-soft bg-white">
            <details>
              <summary className="flex cursor-pointer list-none items-center gap-4 p-4">
                <span className="min-w-0 flex-1">
                  <span className="block font-bold text-navy">{c.name}</span>
                  <span className="block text-sm text-muted">
                    {c.attributes.length ? `Datos: ${c.attributes.map((a) => a.label).join(", ")}` : "Sin datos propios"}
                  </span>
                </span>
                <span className="shrink-0 text-sm font-semibold text-turquoise">Editar</span>
              </summary>
              <div className="space-y-4 border-t border-border-soft p-4">
                <CategoryForm category={c} />
                <AttributesManager categoryId={c.id} attributes={c.attributes} />
                <div className="border-t border-border-soft pt-4">
                  <p className="mb-1 text-sm font-semibold text-navy">Eliminar la categoría</p>
                  <DeleteForm id={c.id} action={removeCategory} question={`¿Eliminar la categoría ${c.name} y todos sus datos?`} />
                </div>
              </div>
            </details>
          </li>
        ))}
      </ul>
    </div>
  );
}
