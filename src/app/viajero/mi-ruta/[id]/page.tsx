export const instant = false;

import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Link2, MapPin, Trash2 } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getTripById } from "@/lib/trip-data";
import { deleteTrip, toggleTripPublic } from "@/app/actions/trip";
import { mediaUrl } from "@/lib/format";
import { CopyButton } from "./CopyButton";
import { PrintButton } from "./PrintButton";
import { TripMap } from "@/components/TripMap";
import { Itinerary } from "./Itinerary";
import { TripTitle } from "./TripTitle";

export const metadata: Metadata = { title: "Mi ruta | Vivitravels" };

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://vivitravel.vercel.app";

export default async function TripDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/viajero/mi-ruta");

  const { id } = await params;
  const trip = await getTripById(id);
  if (!trip) notFound();

  const shareUrl = `${SITE_URL}/ruta/${trip.share_token}`;

  const dayCount = new Set(trip.items.map((item) => item.day)).size;

  // El número de cada parada es su lugar en todo el recorrido, igual en el mapa y en la lista.
  const mapStops = trip.items.flatMap((item, idx) =>
    item.listing.lat != null && item.listing.lng != null
      ? [{ id: item.id, lat: item.listing.lat, lng: item.listing.lng, title: item.listing.title, index: idx + 1 }]
      : [],
  );

  const stops = trip.items.map((item) => ({
    id: item.id,
    day: item.day,
    position: item.position,
    time_note: item.time_note,
    note: item.note,
    // Si la publicación se pausó, la base ya no la devuelve: la parada queda para poder quitarla.
    ...(item.listing.id
      ? {
          title: item.listing.title,
          slug: item.listing.slug,
          place: [`${item.listing.locality}, ${item.listing.province}`, item.listing.category?.name]
            .filter(Boolean)
            .join(" · "),
        }
      : { title: "Publicación no disponible", slug: null, place: "Ya no está publicada en Vivitravels." }),
    cover: mediaUrl(item.listing.cover),
  }));

  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/viajero/mi-ruta" className="mb-6 inline-flex items-center gap-2 text-sm text-muted hover:text-navy print:hidden">
        <ArrowLeft size={16} /> Mis rutas
      </Link>

      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1 basis-64">
          <TripTitle tripId={trip.id} title={trip.title} />
          <p className="mt-1 text-sm text-muted">
            {trip.items.length} {trip.items.length === 1 ? "parada" : "paradas"}
            {dayCount > 1 && ` · ${dayCount} días`}
          </p>
        </div>
        <div className="flex gap-2 print:hidden">
          <form action={toggleTripPublic.bind(null, trip.id, !trip.is_public)}>
            <button
              type="submit"
              className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold transition-colors ${
                trip.is_public
                  ? "border-turquoise bg-turquoise/10 text-turquoise"
                  : "border-border-soft text-muted hover:border-turquoise hover:text-turquoise"
              }`}
            >
              <Link2 size={15} />
              {trip.is_public ? "Pública" : "Compartir"}
            </button>
          </form>
          <PrintButton />
          <form action={async () => { "use server"; await deleteTrip(id); redirect("/viajero/mi-ruta"); }}>
            <button type="submit" aria-label="Eliminar ruta" title="Eliminar ruta" className="h-full rounded-xl border border-border-soft px-3 py-2 text-sm text-muted hover:border-red-300 hover:text-red-600 transition-colors">
              <Trash2 size={15} />
            </button>
          </form>
        </div>
      </div>

      {trip.is_public && (
        <div className="mb-6 flex items-center gap-3 rounded-xl border border-turquoise/30 bg-turquoise/5 px-4 py-3 print:hidden">
          <Link2 size={16} className="shrink-0 text-turquoise" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-turquoise">Link para compartir</p>
            <p className="truncate text-sm text-navy">{shareUrl}</p>
          </div>
          <CopyButton text={shareUrl} />
        </div>
      )}

      {mapStops.length > 0 && (
        <div className="mb-6 print:hidden">
          <TripMap stops={mapStops} />
        </div>
      )}

      {trip.items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border-soft p-12 text-center">
          <MapPin size={36} className="mx-auto mb-3 text-muted/40" />
          <p className="font-semibold text-navy">La ruta está vacía</p>
          <p className="mt-1 text-sm text-muted">Buscá propuestas y agregálas acá con el botón "Agregar a mi ruta".</p>
          <Link href="/buscar" className="btn-secondary mt-4 inline-block rounded-xl px-6 py-2.5 text-sm font-bold">
            Explorar propuestas
          </Link>
        </div>
      ) : (
        <Itinerary tripId={trip.id} stops={stops} />
      )}
    </div>
  );
}

