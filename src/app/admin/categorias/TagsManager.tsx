"use client";

import { useActionState } from "react";
import { removeTag, saveTag } from "@/app/actions/tags";
import { DeleteForm, field, Message } from "../CatalogShared";

export type AdminTag = { id: string; name: string; count: number };

function TagForm({ tag }: { tag?: AdminTag }) {
  const [state, action, pending] = useActionState(saveTag, null);
  return (
    <form action={action} className="space-y-2">
      {tag && <input type="hidden" name="id" value={tag.id} />}
      <div className="flex flex-col gap-2 sm:flex-row">
        <input name="name" required defaultValue={tag?.name} placeholder="Ej.: Nieve" aria-label="Nombre del eje" className={field} />
        <button type="submit" disabled={pending} className={`btn ${tag ? "btn-secondary" : "btn-primary"} shrink-0 !py-2 text-sm disabled:opacity-60`}>
          {pending ? "Guardando…" : tag ? "Guardar" : "Agregar"}
        </button>
      </div>
      <Message state={state} />
    </form>
  );
}

export function TagsManager({ tags }: { tags: AdminTag[] }) {
  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-xl font-bold text-navy">Ejes temáticos</h2>
        <p className="text-sm text-muted">
          Los botones “Experiencias para cada viajero” de la página de inicio. Se asignan desde cada publicación o marcando
          varias en Publicaciones.
        </p>
      </div>
      <ul className="space-y-3">
        {tags.map((t) => (
          <li key={t.id} className="rounded-card border border-border-soft bg-white">
            <details>
              <summary className="flex cursor-pointer list-none items-center gap-4 p-4">
                <span className="min-w-0 flex-1">
                  <span className="block font-bold text-navy">{t.name}</span>
                  <span className="block text-sm text-muted">
                    {t.count === 0 ? "Sin publicaciones" : `${t.count} ${t.count === 1 ? "publicación" : "publicaciones"}`}
                  </span>
                </span>
                <span className="shrink-0 text-sm font-semibold text-turquoise">Editar</span>
              </summary>
              <div className="space-y-4 border-t border-border-soft p-4">
                <TagForm tag={t} />
                <DeleteForm id={t.id} action={removeTag} question={`¿Eliminar ${t.name}?`} />
              </div>
            </details>
          </li>
        ))}
      </ul>
      <div className="rounded-card border border-border-soft bg-white p-4">
        <p className="mb-2 text-sm font-semibold text-navy">Agregar un eje</p>
        <TagForm />
      </div>
    </section>
  );
}
