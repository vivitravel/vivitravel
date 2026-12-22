export const instant = false;
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { requireAdminClient } from "@/lib/admin-guard";
import { formatPrice } from "@/lib/format";
import { PublicacionActions } from "./PublicacionActions";
import { bulkSetListingStatus } from "@/app/actions/admin";
import { SelectAll } from "./SelectAll";
import { bulkAddTag } from "@/app/actions/tags";
import { Pagination } from "@/components/Pagination";
import { paginate } from "@/lib/paginate";
import { SearchBar } from "../SearchBar";
import { fetchAll, listHref, matches, searchQuery } from "../search";

export const metadata: Metadata = { title: "Publicaciones — Admin" };

const PATH = "/admin/publicaciones";
// Las que se muestran de una vez; el resto se encuentra con el buscador.
const PAGE_SIZE = 50;

const STATUS_LABEL: Record<string, { label: string; cls: string }> = {
  draft:     { label: "Borrador",    cls: "bg-gray-100 text-gray-700" },
  in_review: { label: "En revisión", cls: "bg-orange/15 text-orange" },
  published: { label: "Publicada",   cls: "bg-turquoise/15 text-turquoise" },
  paused:    { label: "Pausada",     cls: "bg-yellow-100 text-yellow-700" },
  rejected:  { label: "Rechazada",   cls: "bg-red-100 text-red-700" },
};

async function getListings(status: string | undefined, q: string) {
  const supabase = await requireAdminClient();
  const listings = await fetchAll((from, to) => {
    let query = supabase
      .from("listings")
      .select(`id, title, slug, status, featured, is_editorial, price_from, created_at, province, locality,
               categories(name), destinations(name, province),
               providers(business_name)`)
      .order("created_at", { ascending: false })
      .order("id")
      .range(from, to);
    if (status === "editorial") query = query.eq("is_editorial", true);
    else if (status) query = query.eq("status", status);
    return query;
  });
  if (!q) return listings;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return listings.filter((l: any) =>
    matches(q, [l.title, l.providers?.business_name, l.destinations?.name, l.destinations?.province, l.province, l.locality]),
  );
}

type Props = { searchParams: Promise<{ status?: string; q?: string; omitidas?: string; sinmail?: string; pagina?: string }> };

export default async function PublicacionesPage({ searchParams }: Props) {
  await connection();
  const params = await searchParams;
  const { status } = params;
  const q = searchQuery(params.q);
  const sinMail = Number.parseInt(params.sinmail ?? "", 10) || 0;
  const found = await getListings(status, q);
  const { items: listings, page, pages } = paginate(found, params.pagina, PAGE_SIZE);
  const { data: tags } = await (await requireAdminClient()).from("tags").select("id, name").order("sort_order");
  // Cada búsqueda o filtro tiene su propio formulario: Next deja ocultas en la página las
  // vistas anteriores, y sus casillas marcadas no tienen que entrar en las acciones en lote.
  const view = listHref(PATH, { status, q });
  const formId = `bulk-${encodeURIComponent(view)}`;

  const tabs = [
    { label: "Todas", value: undefined },
    { label: "En revisión", value: "in_review" },
    { label: "Publicadas", value: "published" },
    { label: "Pausadas", value: "paused" },
    { label: "Borradores", value: "draft" },
    { label: "Gratuitas", value: "editorial" },
    { label: "Rechazadas", value: "rejected" },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-bold text-navy">Publicaciones</h2>
        <Link href="/admin/publicaciones/nueva" className="btn btn-primary text-sm">
          + Nueva editorial
        </Link>
      </div>

      <SearchBar path={PATH} q={q} params={{ status }} placeholder="Buscar por título, prestador o lugar" />

      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <Link
            key={t.label}
            href={listHref(PATH, { status: t.value, q })}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
              status === t.value
                ? "bg-navy text-white"
                : "border border-border-soft text-navy hover:bg-surface"
            }`}
          >
            {t.label}
          </Link>
        ))}
      </div>

      {Number(params.omitidas) > 0 && (
        <p role="status" className="rounded-xl bg-orange/10 px-4 py-3 text-sm text-navy">
          No se {Number(params.omitidas) === 1 ? "publicó 1 borrador" : `publicaron ${params.omitidas} borradores`} de prestadores:
          todavía no los enviaron a revisión. Las demás sí se publicaron.
        </p>
      )}

      {sinMail > 0 && (
        <p role="status" className="rounded-xl bg-orange/10 px-4 py-3 text-sm text-navy">
          Se publicaron, pero no pudimos mandar el mail de aviso a {sinMail === 1 ? "1 prestador" : `${sinMail} prestadores`}.
          Avisales vos, o revisá que el envío de mails esté bien configurado.
        </p>
      )}

      <p role="status" className="text-sm text-muted">
        {found.length} {found.length === 1 ? "publicación" : "publicaciones"}
        {q && ` para “${q}”`}
        {pages > 1 && ` · página ${page} de ${pages}`}
      </p>

      {listings.length > 0 && (
      <form
        key={`barra-${formId}`}
        id={formId}
        action={bulkSetListingStatus}
        className="flex flex-wrap items-center gap-2 rounded-xl bg-surface px-4 py-3 text-sm"
      >
        <input type="hidden" name="back" value={view} />
        <span className="font-semibold text-navy">Con las marcadas:</span>
        <button name="bulk_status" value="published" className="rounded-lg bg-turquoise px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90">
          Publicar
        </button>
        <button name="bulk_status" value="draft" className="rounded-lg border border-border-soft bg-white px-3 py-1.5 text-xs font-semibold text-navy hover:bg-white/70">
          Pasar a borrador
        </button>
        <button name="bulk_status" value="paused" className="rounded-lg border border-border-soft bg-white px-3 py-1.5 text-xs font-semibold text-navy hover:bg-white/70">
          Pausar
        </button>
        <span className="flex items-center gap-2">
          <select name="tag_id" aria-label="Eje temático" defaultValue="" className="rounded-lg border border-border-soft bg-white px-2 py-1.5 text-xs text-navy">
            <option value="">Eje temático…</option>
            {(tags ?? []).map((t) => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
          <button formAction={bulkAddTag} className="rounded-lg border border-turquoise bg-white px-3 py-1.5 text-xs font-semibold text-turquoise hover:bg-turquoise hover:text-white">
            Agregar eje
          </button>
        </span>
      </form>
      )}

      {listings.length === 0 ? (
        <div className="rounded-card border border-dashed border-border-soft p-10 text-center text-muted">
          <p className="break-words">
            {q ? `No encontramos publicaciones para “${q}”${status ? " con este filtro" : ""}.` : "No hay publicaciones con este filtro."}
          </p>
          {q && status && (
            <Link href={listHref(PATH, { q })} className="mt-2 inline-block text-sm font-semibold text-turquoise hover:underline">
              Buscar en todas
            </Link>
          )}
        </div>
      ) : (
        <div key={`tabla-${formId}`} className="overflow-x-auto rounded-card border border-border-soft">
          <table className="w-full text-sm">
            <thead className="bg-surface text-xs font-semibold uppercase tracking-wide text-muted">
              <tr>
                <th className="w-10 px-4 py-3 text-left">
                  <SelectAll />
                </th>
                <th className="px-4 py-3 text-left">Título</th>
                <th className="hidden px-4 py-3 text-left lg:table-cell">Destino / Categoría</th>
                <th className="hidden px-4 py-3 text-left lg:table-cell">Prestador</th>
                <th className="hidden px-4 py-3 text-left lg:table-cell">Estado</th>
                <th className="px-4 py-3 text-left">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-soft">
              {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
              {listings.map((l: any) => {
                const st = STATUS_LABEL[l.status] ?? { label: l.status, cls: "bg-gray-100 text-gray-700" };
                return (
                  <tr key={l.id} className="hover:bg-surface/50">
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        name="ids"
                        value={l.id}
                        form={formId}
                        aria-label={`Marcar ${l.title}`}
                        className="h-4 w-4 accent-turquoise"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <Link href={`/admin/publicaciones/${l.id}`} className="font-semibold text-navy hover:text-turquoise hover:underline">
                        {l.title}
                      </Link>
                      <span className="block text-xs text-turquoise">
                        {l.is_editorial && "Editorial gratuita · "}
                        <Link href={`/admin/publicaciones/${l.id}/editar`} className="font-semibold underline">
                          Editar y fotos
                        </Link>
                      </span>
                      {l.featured && (
                        <span className="ml-2 rounded-full bg-orange/15 px-2 py-0.5 text-xs font-semibold text-orange">★ Destacada</span>
                      )}
                      {/* En pantallas chicas, el resto de los datos va debajo del título */}
                      <div className="mt-1.5 space-y-1 text-xs text-muted lg:hidden">
                        <p>{[l.destinations?.name, l.categories?.name].filter(Boolean).join(" · ") || "—"}</p>
                        <p>{l.providers?.business_name ?? "—"}</p>
                        <span className={`inline-block rounded-full px-2 py-0.5 font-semibold ${st.cls}`}>{st.label}</span>
                      </div>
                    </td>
                    <td className="hidden px-4 py-3 text-muted lg:table-cell">
                      <p>{l.destinations?.name ?? "—"}</p>
                      <p className="text-xs">{l.categories?.name ?? "—"}</p>
                    </td>
                    <td className="hidden px-4 py-3 text-muted lg:table-cell">
                      {l.providers?.business_name ?? <span className="italic">—</span>}
                    </td>
                    <td className="hidden px-4 py-3 lg:table-cell">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${st.cls}`}>
                        {st.label}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <PublicacionActions
                        listingId={l.id}
                        currentStatus={l.status}
                        featured={l.featured}
                        isEditorial={l.is_editorial}
                        showReview
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Pagination current={page} total={pages} hrefFor={(n) => listHref("/admin/publicaciones", { status, q, pagina: n > 1 ? String(n) : undefined })} />
    </div>
  );
}
