"use client";

import { useActionState, useState } from "react";
import { removeDestination, saveDestination, setDestinationPhoto } from "@/app/actions/catalog";
import type { FormState } from "@/app/actions/subscriptions";
import { createClient } from "@/lib/supabase/client";
import { DeleteForm, field, label, Message } from "../CatalogShared";

export type AdminDestination = {
  id: string;
  name: string;
  slug: string;
  province: string;
  featured: boolean;
  sort_order: number;
  photo: string | null;
};

function DestinationForm({ destination: d }: { destination?: AdminDestination }) {
  const [state, action, pending] = useActionState(saveDestination, null);
  return (
    <form action={action} className="space-y-3">
      {d && <input type="hidden" name="id" value={d.id} />}
      <div className="grid gap-3 sm:grid-cols-[1fr_1fr_6rem]">
        <label className="block">
          <span className={label}>Nombre</span>
          <input name="name" required defaultValue={d?.name} className={field} />
        </label>
        <label className="block">
          <span className={label}>Provincia</span>
          <input name="province" required defaultValue={d?.province} className={field} />
        </label>
        <label className="block">
          <span className={label}>Orden</span>
          <input name="sort_order" type="number" defaultValue={d?.sort_order ?? 0} className={field} />
        </label>
      </div>
      <label className="flex items-center gap-2 text-sm text-navy">
        <input name="featured" type="checkbox" defaultChecked={d?.featured} className="h-4 w-4 accent-turquoise" />
        Mostrar en la página de inicio
      </label>
      <Message state={state} />
      <button type="submit" disabled={pending} className={`btn ${d ? "btn-secondary" : "btn-primary"} !py-2 text-sm disabled:opacity-60`}>
        {pending ? "Guardando…" : d ? "Guardar cambios" : "Agregar destino"}
      </button>
    </form>
  );
}

function PhotoUpload({ destination: d }: { destination: AdminDestination }) {
  const [state, setState] = useState<FormState>(null);
  const [uploading, setUploading] = useState(false);

  async function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      setState({ ok: false, message: "La foto pesa más de 10 MB." });
      return;
    }
    setUploading(true);
    setState(null);
    const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
    const path = `destinos/${d.slug}-${Date.now()}.${ext}`;
    const { error } = await createClient().storage.from("site-assets").upload(path, file, { contentType: file.type });
    setState(error ? { ok: false, message: "No pudimos subir la foto. Probá de nuevo." } : await setDestinationPhoto(d.id, path));
    setUploading(false);
  }

  return (
    <div className="space-y-2">
      <label className="btn btn-ghost cursor-pointer !py-2 text-sm">
        {uploading ? "Subiendo…" : d.photo ? "Cambiar foto" : "Subir foto"}
        <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={uploading} onChange={onChange} />
      </label>
      <Message state={state} />
    </div>
  );
}

export function DestinationsManager({ destinations }: { destinations: AdminDestination[] }) {
  return (
    <div className="space-y-6">
      <h2 className="text-xl font-bold text-navy">Destinos</h2>

      <details className="rounded-card border border-border-soft bg-white p-5">
        <summary className="cursor-pointer font-bold text-turquoise">+ Agregar un destino</summary>
        <div className="mt-4">
          <DestinationForm />
        </div>
      </details>

      <ul className="space-y-3">
        {destinations.map((d) => (
          <li key={d.id} className="rounded-card border border-border-soft bg-white">
            <details>
              <summary className="flex cursor-pointer list-none items-center gap-4 p-3">
                {d.photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={d.photo} alt="" loading="lazy" className="h-14 w-20 shrink-0 rounded-lg object-cover" />
                ) : (
                  <span className="flex h-14 w-20 shrink-0 items-center justify-center rounded-lg bg-surface text-xs text-muted">Sin foto</span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="block break-words font-bold text-navy">{d.name}</span>
                  <span className="block break-words text-sm text-muted">{d.province}</span>
                </span>
                {d.featured && (
                  <span className="hidden rounded-full bg-orange/15 px-2 py-0.5 text-xs font-semibold text-navy sm:inline">En inicio</span>
                )}
                <span className="shrink-0 text-sm font-semibold text-turquoise">Editar</span>
              </summary>
              <div className="space-y-4 border-t border-border-soft p-4">
                <PhotoUpload destination={d} />
                <DestinationForm destination={d} />
                <DeleteForm id={d.id} action={removeDestination} question={`¿Eliminar ${d.name}?`} />
              </div>
            </details>
          </li>
        ))}
      </ul>
    </div>
  );
}
