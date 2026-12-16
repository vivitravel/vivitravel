export const instant = false;

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { ArrowLeft } from "lucide-react";
import { requireAdminClient } from "@/lib/admin-guard";
import { formatPrice, mediaUrl, priceUnitLabel } from "@/lib/format";
import { PublicacionActions } from "../PublicacionActions";
import { ReviewView, type ReviewData } from "./ReviewView";
import { ListingTagsForm } from "./ListingTagsForm";

export const metadata: Metadata = { title: "Revisar publicación — Admin" };

type Params = Promise<{ id: string }>;

export default function ReviewListingPage({ params }: { params: Params }) {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Cargando…</p>}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: { params: Params }) {
  await connection();
  const { id } = await params;
  const supabase = await requireAdminClient();

  const { data } = await supabase
    .from("listings")
    .select(`id, title, slug, status, featured, is_editorial, description, address, locality, province, lat, lng,
             price_from, price_unit, video_url, extra_video_urls, rejection_reason,
             categories(name), destinations(name),
             providers(id, business_name, approved, whatsapp, instagram, facebook, website, email, phone),
             listing_media(storage_path, alt_text, is_cover, sort_order),
             listing_attribute_values(value, attributes(label, sort_order)),
             listing_tags(tag_id)`)
    .eq("id", id)
    .maybeSingle();
  if (!data) notFound();
  const { data: tags } = await supabase.from("tags").select("id, name").order("sort_order");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const l = data as any;

  const media = [...(l.listing_media ?? [])].sort(
    (a, b) => Number(b.is_cover) - Number(a.is_cover) || a.sort_order - b.sort_order,
  );
  const p = l.providers;
  const contacts = p
    ? ([
        ["WhatsApp", p.whatsapp],
        ["Teléfono", p.phone],
        ["Mail", p.email],
        ["Instagram", p.instagram],
        ["Facebook", p.facebook],
        ["Sitio web", p.website],
      ] as const)
        .filter(([, v]) => v)
        .map(([label, value]) => ({ label, value: String(value) }))
    : [];

  const review: ReviewData = {
    title: l.title,
    slug: l.slug,
    status: l.status,
    isEditorial: l.is_editorial,
    category: l.categories?.name ?? null,
    destination: l.destinations?.name ?? null,
    address: l.address,
    locality: l.locality,
    province: l.province,
    lat: l.lat,
    lng: l.lng,
    price: l.price_from != null ? `Desde ${formatPrice(Number(l.price_from))} ${l.price_unit ? priceUnitLabel(l.price_unit) : ""}`.trim() : null,
    description: l.description,
    videoUrls: [l.video_url, ...(l.extra_video_urls ?? [])].filter(Boolean) as string[],
    rejectionReason: l.rejection_reason,
    photos: media.map((m) => ({ src: mediaUrl(m.storage_path)!, alt: m.alt_text ?? l.title })),
    attributes: [...(l.listing_attribute_values ?? [])]
      .sort((a, b) => (a.attributes?.sort_order ?? 0) - (b.attributes?.sort_order ?? 0))
      .map((v) => ({ label: v.attributes?.label ?? "", value: Array.isArray(v.value) ? v.value.join(", ") : String(v.value) })),
    provider: p ? { id: p.id, name: p.business_name, approved: p.approved, contacts } : null,
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link href="/admin/publicaciones" className="inline-flex items-center gap-1 text-sm font-semibold text-turquoise hover:underline">
          <ArrowLeft size={14} aria-hidden /> Publicaciones
        </Link>
        <div className="flex gap-4 text-sm font-semibold text-turquoise">
          <Link href={`/admin/publicaciones/${l.id}/editar`} className="hover:underline">Editar y fotos</Link>
          {l.status === "published" && <Link href={`/publicacion/${l.slug}`} className="hover:underline">Ver en el sitio</Link>}
        </div>
      </div>
      <ReviewView
        data={review}
        actions={
          <PublicacionActions listingId={l.id} currentStatus={l.status} featured={l.featured} isEditorial={l.is_editorial} />
        }
      />
      <ListingTagsForm
        listingId={l.id}
        tags={tags ?? []}
        selected={(l.listing_tags ?? []).map((t: { tag_id: string }) => t.tag_id)}
      />
    </div>
  );
}
