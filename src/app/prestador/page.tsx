export const instant = false;

import { redirect } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { PlusCircle } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getMyProvider, getMyListings, hasActivePlan } from "@/lib/provider-data";
import { formatPrice } from "@/lib/format";
import { ListingActions } from "./ListingActions";

export const metadata: Metadata = { title: "Mis publicaciones | Portal del prestador" };

const statusLabel: Record<string, { text: string; cls: string }> = {
  draft:     { text: "Borrador",    cls: "bg-gray-100 text-gray-600" },
  in_review: { text: "En revisión", cls: "bg-yellow-100 text-yellow-700" },
  published: { text: "Publicada",   cls: "bg-green-100 text-green-700" },
  paused:    { text: "Pausada",     cls: "bg-orange-100 text-orange-700" },
  rejected:  { text: "Rechazada",   cls: "bg-red-100 text-red-700" },
  expired:   { text: "Vencida",     cls: "bg-red-100 text-red-700" },
};

export default async function PrestadorPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const provider = await getMyProvider();
  if (!provider) redirect(user.rol === "admin" ? "/admin" : "/prestador/onboarding");

  const [listings, activePlan] = await Promise.all([getMyListings(provider.id), hasActivePlan(provider.id)]);
  const inReview = listings.some((l) => l.status === "in_review");
  const onlyDrafts = listings.length > 0 && listings.every((l) => l.status === "draft");

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h2 className="text-xl font-bold text-navy">Mis publicaciones</h2>
        <Link href="/prestador/publicaciones/nueva" className="btn-secondary flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold">
          <PlusCircle size={16} />
          Nueva publicación
        </Link>
      </div>

      {!activePlan && (
        <div className="mb-5 rounded-xl border border-orange bg-orange/10 px-4 py-3 text-sm text-navy">
          <p>
            <strong>No tenés un plan vigente.</strong> Sin plan, tus publicaciones quedan pausadas y no se ven en el sitio.
          </p>
          <Link href="/prestador/plan" className="inline-flex min-h-11 items-center font-semibold underline">
            Ver planes y renovar
          </Link>
        </div>
      )}

      {!provider.approved && inReview && (
        <div className="mb-5 rounded-xl border border-yellow-200 bg-yellow-50 px-4 py-3 text-sm text-yellow-800">
          <strong>Tu primera publicación está en revisión.</strong> El equipo de Vivitravels la revisará y te notificará por mail.
        </div>
      )}

      {!provider.approved && onlyDrafts && (
        <div className="mb-5 rounded-xl border border-border-soft bg-surface px-4 py-3 text-sm text-navy">
          <strong>Todavía no enviaste ninguna publicación a revisión.</strong> Tocá “Editar”, avanzá hasta el último paso y elegí “Enviar para revisión”.
        </div>
      )}

      {listings.length === 0 ? (
        <div className="rounded-card border border-dashed border-border-soft p-12 text-center">
          <p className="mb-4 text-muted">Todavía no tenés publicaciones.</p>
          <Link href="/prestador/publicaciones/nueva" className="btn-secondary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold">
            <PlusCircle size={16} />
            Crear mi primera publicación
          </Link>
        </div>
      ) : (
        <ul className="space-y-3">
          {listings.map((l) => {
            const st = statusLabel[l.status] ?? statusLabel.draft;
            return (
              <li key={l.id} className="rounded-card border border-border-soft bg-white p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-x-4">
                  <div className="min-w-0 sm:flex-1">
                    <div className="flex items-center gap-2">
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${st.cls}`}>{st.text}</span>
                      {l.category && <span className="text-xs text-muted">{l.category.name}</span>}
                    </div>
                    <p className="mt-1 truncate font-semibold text-navy">{l.title}</p>
                    <p className="text-sm text-muted">{formatPrice(l.price_from)}</p>
                  </div>
                  <ListingActions id={l.id} slug={l.slug} title={l.title} status={l.status} canRepublish={activePlan} />
                </div>
                {l.status === "rejected" && (
                  <div className="mt-3 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">
                    <p className="whitespace-pre-line break-words">
                      <strong>Por qué no se aprobó:</strong> {l.rejection_reason || "No se indicó un motivo. Escribinos para saber más."}
                    </p>
                    <Link href={`/prestador/publicaciones/${l.id}/editar`} className="mt-1 inline-block font-semibold underline">
                      Corregir y volver a enviar
                    </Link>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
