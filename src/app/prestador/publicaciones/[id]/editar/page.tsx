export const instant = false;

import { redirect, notFound } from "next/navigation";
import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth";
import { getMyProvider, getMyListingById, getMyMediaLimits } from "@/lib/provider-data";
import { mediaUrl } from "@/lib/format";
import { getCategories, getDestinations } from "@/lib/data";
import { PublicacionForm } from "../../PublicacionForm";

export const metadata: Metadata = { title: "Editar publicación | Portal del prestador" };

// Llega acá quien creó una publicación que se guardó a medias.
const AVISOS: Record<string, string> = {
  publicaciones: "Guardamos tu publicación como borrador, pero no se envió a revisión: ya usaste todas las publicaciones activas de tu plan.",
  fotos: "Guardamos tu publicación como borrador, pero las fotos no se guardaron porque superan el límite de tu plan.",
  otro: "Guardamos tu publicación como borrador, pero algo falló al completarla. Revisala y volvé a enviarla.",
};

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ aviso?: string }>;
};

export default async function EditarPage({ params, searchParams }: Props) {
  const { id } = await params;
  const { aviso } = await searchParams;
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const provider = await getMyProvider();
  if (!provider) redirect("/prestador/onboarding");

  const [listing, categories, destinations, limits] = await Promise.all([
    getMyListingById(id, provider.id),
    getCategories(),
    getDestinations(),
    getMyMediaLimits(provider.id),
  ]);

  if (!listing) notFound();

  const initial = {
    id: listing.id,
    status: listing.status,
    title: listing.title,
    category_id: listing.category_id,
    description: listing.description,
    province: listing.province,
    locality: listing.locality,
    destination_id: listing.destination_id,
    address: listing.address,
    lat: listing.lat,
    lng: listing.lng,
    price_from: listing.price_from,
    price_unit: listing.price_unit,
    video_url: listing.video_url ?? null,
    extra_video_urls: listing.extra_video_urls,
    attrValues: listing.attrValues,
    photos: listing.media.map((m) => ({ id: m.id, url: mediaUrl(m.storage_path)! })),
  };

  return (
    <div className="max-w-2xl">
      <h2 className="mb-5 text-xl font-bold text-navy">Editar publicación</h2>
      {aviso && Object.hasOwn(AVISOS, aviso) && (
        <p role="alert" className="mb-5 rounded-xl border border-orange bg-orange/10 px-4 py-3 text-sm text-navy">{AVISOS[aviso]}</p>
      )}
      {listing.status === "rejected" && (
        <div className="mb-5 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">
          <p className="whitespace-pre-line break-words">
            <strong>Por qué no se aprobó:</strong> {listing.rejection_reason || "No se indicó un motivo. Escribinos para saber más."}
          </p>
          <p className="mt-1">Hacé los cambios y tocá “Enviar para revisión” en el último paso.</p>
        </div>
      )}
      <PublicacionForm categories={categories} destinations={destinations} providerId={provider.id} maxPhotos={limits.photos} maxVideos={limits.videos} initial={initial} />
    </div>
  );
}
