export const instant = false;
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { CheckCircle2 } from "lucide-react";
import { requireAdminClient } from "@/lib/admin-guard";
import { updateListing } from "@/app/actions/admin";
import { MediaManager } from "./MediaManager";

export const metadata: Metadata = { title: "Editar publicación — Admin" };

const inp = "w-full rounded-xl border border-border-soft bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-turquoise";
const lbl = "block text-sm font-semibold text-navy mb-1";

type Params = Promise<{ id: string }>;
type SP = Promise<Record<string, string | string[] | undefined>>;

export default function EditarPublicacionPage({ params, searchParams }: { params: Params; searchParams: SP }) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-card bg-surface" />}>
      <Editor params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Editor({ params, searchParams }: { params: Params; searchParams: SP }) {
  await connection();
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const supabase = await requireAdminClient();
  const [{ data: l }, { data: categories }, { data: destinations }, { data: media }] = await Promise.all([
    supabase.from("listings").select("*").eq("id", id).maybeSingle(),
    supabase.from("categories").select("id, name").order("sort_order"),
    supabase.from("destinations").select("id, name, province").order("name"),
    supabase.from("listing_media").select("id, storage_path, is_cover, sort_order").eq("listing_id", id).order("sort_order"),
  ]);
  if (!l) notFound();
  const save = updateListing.bind(null, id);

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <Link href={`/admin/publicaciones/${id}`} className="text-sm text-muted hover:underline">← Volver a la publicación</Link>
        <h2 className="text-xl font-bold text-navy">Editar: {l.title}</h2>
        {l.status === "published" && (
          <Link href={`/publicacion/${l.slug}`} target="_blank" className="text-sm font-semibold text-turquoise hover:underline">
            Ver en la web ↗
          </Link>
        )}
      </div>

      {sp.guardado === "1" && (
        <p className="flex items-center gap-2 rounded-xl bg-success/10 px-4 py-3 text-sm font-semibold text-success" role="status">
          <CheckCircle2 size={18} aria-hidden /> Cambios guardados.
        </p>
      )}
      {sp.sinmail === "1" && (
        <p className="rounded-xl bg-orange/10 px-4 py-3 text-sm text-navy" role="status">
          No pudimos mandarle el mail de aviso al prestador: avisale vos, o revisá que el envío de mails esté bien configurado.
        </p>
      )}

      <MediaManager listingId={id} title={l.title} media={media ?? []} />

      <form key={`${l.status}-${l.updated_at}`} action={save} className="space-y-5 rounded-card border border-border-soft p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className={lbl} htmlFor="title">Título</label>
            <input id="title" name="title" required defaultValue={l.title} className={inp} />
          </div>
          <div>
            <label className={lbl} htmlFor="category_id">Categoría</label>
            <select id="category_id" name="category_id" defaultValue={l.category_id} className={inp}>
              {(categories ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className={lbl} htmlFor="destination_id">Destino</label>
            <select id="destination_id" name="destination_id" defaultValue={l.destination_id ?? ""} className={inp}>
              <option value="">Sin destino específico</option>
              {(destinations ?? []).map((d) => <option key={d.id} value={d.id}>{d.name} — {d.province}</option>)}
            </select>
          </div>
          <div>
            <label className={lbl} htmlFor="locality">Localidad</label>
            <input id="locality" name="locality" required defaultValue={l.locality} className={inp} />
          </div>
          <div>
            <label className={lbl} htmlFor="province">Provincia</label>
            <input id="province" name="province" required defaultValue={l.province} className={inp} />
          </div>
          <div className="sm:col-span-2">
            <label className={lbl} htmlFor="description">Descripción</label>
            <textarea id="description" name="description" rows={5} defaultValue={l.description ?? ""} className={inp} />
          </div>
          <div className="sm:col-span-2">
            <label className={lbl} htmlFor="address">Dirección</label>
            <input id="address" name="address" defaultValue={l.address ?? ""} className={inp} />
          </div>
          <div>
            <label className={lbl} htmlFor="lat">Latitud</label>
            <input id="lat" name="lat" type="number" step="any" defaultValue={l.lat ?? ""} className={inp} />
          </div>
          <div>
            <label className={lbl} htmlFor="lng">Longitud</label>
            <input id="lng" name="lng" type="number" step="any" defaultValue={l.lng ?? ""} className={inp} />
          </div>
          <p className="-mt-2 text-xs text-muted sm:col-span-2">
            Para sacar las coordenadas exactas: en Google Maps, clic derecho sobre el lugar y copiá los dos números (el primero es la latitud).
          </p>
          <div>
            <label className={lbl} htmlFor="official_url">Sitio oficial</label>
            <input id="official_url" name="official_url" type="url" defaultValue={l.official_url ?? ""} className={inp} />
          </div>
          <div>
            <label className={lbl} htmlFor="hours">Horarios</label>
            <input id="hours" name="hours" defaultValue={l.hours ?? ""} className={inp} />
          </div>
          <div className="sm:col-span-2">
            <label className={lbl} htmlFor="how_to_get_there">Cómo llegar</label>
            <textarea id="how_to_get_there" name="how_to_get_there" rows={2} defaultValue={l.how_to_get_there ?? ""} className={inp} />
          </div>
          <div className="sm:col-span-2">
            <label className={lbl} htmlFor="video_url">Video (YouTube o Instagram)</label>
            <input id="video_url" name="video_url" type="url" defaultValue={l.video_url ?? ""} className={inp} />
            <label className={lbl} htmlFor="extra_video_urls">Otros videos (uno por línea)</label>
            <textarea id="extra_video_urls" name="extra_video_urls" rows={2} defaultValue={(l.extra_video_urls ?? []).join("\n")} className={inp} />
          </div>
          <div>
            <label className={lbl} htmlFor="status">Estado</label>
            <select id="status" name="status" defaultValue={l.status} className={inp}>
              {/* Sin estas opciones, guardar una publicación en revisión la publicaría sin querer. */}
              {l.status === "in_review" && <option value="in_review">En revisión (sin cambios)</option>}
              {l.status === "rejected" && <option value="rejected">Rechazada (sin cambios)</option>}
              <option value="published">Publicada</option>
              <option value="draft">Borrador</option>
              <option value="paused">Pausada</option>
            </select>
          </div>
        </div>
        <div className="flex gap-3 pt-2">
          <button type="submit" className="btn btn-primary">Guardar cambios</button>
          <Link href={`/admin/publicaciones/${id}`} className="btn btn-ghost">Volver</Link>
        </div>
      </form>
    </div>
  );
}
