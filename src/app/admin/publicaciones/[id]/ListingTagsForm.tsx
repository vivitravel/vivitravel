"use client";

import { useActionState } from "react";
import { setListingTags } from "@/app/actions/tags";
import { Message } from "../../CatalogShared";

export function ListingTagsForm({
  listingId,
  tags,
  selected,
}: {
  listingId: string;
  tags: { id: string; name: string }[];
  selected: string[];
}) {
  const [state, action, pending] = useActionState(setListingTags, null);
  if (tags.length === 0) return null;

  return (
    // La key vuelve a marcar las casillas con lo guardado después de cada cambio
    <form key={selected.join()} action={action} className="space-y-3 rounded-card border border-border-soft bg-white p-5">
      <input type="hidden" name="listing_id" value={listingId} />
      <div>
        <h3 className="font-bold text-navy">Ejes temáticos</h3>
        <p className="text-sm text-muted">En qué botones de la página de inicio aparece.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {tags.map((t) => (
          <label
            key={t.id}
            className="flex cursor-pointer items-center gap-2 rounded-full border border-border-soft px-4 py-2 text-sm font-semibold text-navy has-checked:border-turquoise has-checked:bg-turquoise/10"
          >
            <input type="checkbox" name="tags" value={t.id} defaultChecked={selected.includes(t.id)} className="h-4 w-4 accent-turquoise" />
            {t.name}
          </label>
        ))}
      </div>
      <Message state={state} />
      <button type="submit" disabled={pending} className="btn btn-secondary !py-2 text-sm disabled:opacity-60">
        {pending ? "Guardando…" : "Guardar ejes"}
      </button>
    </form>
  );
}
