import "server-only";
import { createClient } from "@/lib/supabase/server";

export type Provider = {
  id: string;
  owner_id: string;
  business_name: string;
  description: string | null;
  province: string | null;
  locality: string | null;
  whatsapp: string | null;
  instagram: string | null;
  facebook: string | null;
  website: string | null;
  email: string | null;
  phone: string | null;
  approved: boolean;
};

export type ProviderListing = {
  id: string;
  slug: string;
  title: string;
  status: string;
  price_from: number;
  created_at: string;
  category: { name: string; slug: string } | null;
  rejection_reason: string | null;
};

export type ProviderListingDetail = {
  id: string;
  title: string;
  slug: string;
  category_id: string;
  description: string | null;
  province: string;
  locality: string;
  destination_id: string | null;
  address: string | null;
  lat: number | null;
  lng: number | null;
  price_from: number;
  price_unit: string;
  status: string;
  rejection_reason: string | null;
  video_url: string | null;
  extra_video_urls: string[];
  attrValues: Record<string, unknown>;
  media: { id: string; storage_path: string; sort_order: number }[];
};

export async function getMyProvider(): Promise<Provider | null> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase
    .from("providers")
    .select("*")
    .eq("owner_id", user.id)
    .maybeSingle();
  return data as Provider | null;
}

export async function getMyListings(providerId: string): Promise<ProviderListing[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("listings")
    .select("id, slug, title, status, rejection_reason, price_from, created_at, categories(name, slug)")
    .eq("provider_id", providerId)
    .order("created_at", { ascending: false });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (data ?? []).map((row: any) => ({
    id: row.id,
    slug: row.slug,
    title: row.title,
    status: row.status,
    price_from: Number(row.price_from),
    created_at: row.created_at,
    category: row.categories ?? null,
    rejection_reason: row.rejection_reason ?? null,
  }));
}

export async function getMyListingById(listingId: string, providerId: string): Promise<ProviderListingDetail | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("listings")
    .select("id, title, slug, category_id, description, province, locality, destination_id, address, lat, lng, price_from, price_unit, status, rejection_reason, video_url, extra_video_urls, listing_attribute_values(attribute_id, value, attributes(key)), listing_media(id, storage_path, sort_order, is_cover)")
    .eq("id", listingId)
    .eq("provider_id", providerId)
    .maybeSingle();
  if (!data) return null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const row = data as any;
  const attrValues: Record<string, unknown> = {};
  for (const av of row.listing_attribute_values ?? []) {
    if (av.attributes?.key) attrValues[av.attributes.key] = av.value;
  }
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    category_id: row.category_id,
    description: row.description,
    province: row.province,
    locality: row.locality,
    destination_id: row.destination_id,
    address: row.address,
    lat: row.lat,
    lng: row.lng,
    price_from: Number(row.price_from),
    price_unit: row.price_unit,
    status: row.status,
    rejection_reason: row.rejection_reason ?? null,
    video_url: row.video_url ?? null,
    extra_video_urls: row.extra_video_urls ?? [],
    attrValues,
    // La portada primero, igual que en la ficha pública.
    media: (row.listing_media ?? []).sort(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (a: any, b: any) => Number(b.is_cover) - Number(a.is_cover) || a.sort_order - b.sort_order,
    ),
  };
}

/** Si hay un plan vigente (la misma regla que usa la base para dejar publicar). */
export async function hasActivePlan(providerId: string): Promise<boolean> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("provider_has_active_plan", { p_provider: providerId });
  if (error) {
    console.error("hasActivePlan:", error.message);
    return true; // ante la duda no se avisa nada: la base igual controla al publicar
  }
  return Boolean(data);
}

/** Fotos por publicación del plan vigente. Sin plan vigente vale el tope del Gratuito (igual que la base). */
export async function getMyPhotoLimit(providerId: string): Promise<number> {
  return (await getMyMediaLimits(providerId)).photos;
}

/** Videos por publicación del plan vigente (el Gratuito no incluye). */
export async function getMyVideoLimit(providerId: string): Promise<number> {
  return (await getMyMediaLimits(providerId)).videos;
}

export async function getMyMediaLimits(providerId: string): Promise<{ photos: number; videos: number }> {
  const supabase = await createClient();
  const { data: subs } = await supabase
    .from("subscriptions")
    .select("expires_at, plans(reference_price_ars, max_photos_per_listing, max_videos_per_listing)")
    .eq("provider_id", providerId)
    .eq("status", "active");
  const now = Date.now();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const current = ((subs ?? []) as any[])
    .filter((s) => s.plans && (!s.expires_at || new Date(s.expires_at).getTime() > now))
    .sort((a, b) => Number(b.plans.reference_price_ars ?? 0) - Number(a.plans.reference_price_ars ?? 0))[0];
  if (current) return { photos: current.plans.max_photos_per_listing ?? 0, videos: current.plans.max_videos_per_listing ?? 0 };

  const { data: free } = await supabase
    .from("plans")
    .select("max_photos_per_listing, max_videos_per_listing")
    .eq("is_free", true)
    .limit(1)
    .maybeSingle();
  return { photos: free?.max_photos_per_listing ?? 0, videos: free?.max_videos_per_listing ?? 0 };
}
