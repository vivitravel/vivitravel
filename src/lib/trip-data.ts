"use server";

import { createClient } from "@/lib/supabase/server";

export type TripSummary = {
  id: string;
  title: string;
  is_public: boolean;
  share_token: string;
  item_count: number;
  created_at: string;
};

export type TripItem = {
  id: string;
  day: number;
  position: number;
  time_note: string | null;
  note: string | null;
  listing: {
    id: string;
    title: string;
    slug: string;
    locality: string;
    province: string;
    lat: number | null;
    lng: number | null;
    cover: string | null;
    category: { name: string; slug: string } | null;
  };
};

export type TripDetail = {
  id: string;
  title: string;
  is_public: boolean;
  share_token: string;
  items: TripItem[];
};

export async function getMyTrips(): Promise<TripSummary[]> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];
  const { data } = await supabase
    .from("trips")
    .select("id, title, is_public, share_token, created_at, trip_items(id)")
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false });
  return (data ?? []).map((t: any) => ({
    id: t.id,
    title: t.title,
    is_public: t.is_public,
    share_token: t.share_token,
    item_count: (t.trip_items ?? []).length,
    created_at: t.created_at,
  }));
}

export async function getTripById(tripId: string): Promise<TripDetail | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("trips")
    .select(`id, title, is_public, share_token,
      trip_items(id, day, position, time_note, note,
        listings(id, title, slug, locality, province, lat, lng,
          categories(name, slug),
          listing_media(storage_path, is_cover, sort_order)))`)
    .eq("id", tripId)
    .maybeSingle();
  if (!data) return null;
  const row: any = data;
  const items: TripItem[] = (row.trip_items ?? [])
    .sort((a: any, b: any) => a.day - b.day || a.position - b.position)
    .map((item: any) => {
      const l = item.listings;
      const media = [...(l?.listing_media ?? [])].sort(
        (a: any, b: any) => Number(b.is_cover) - Number(a.is_cover) || a.sort_order - b.sort_order,
      );
      return {
        id: item.id,
        day: item.day,
        position: item.position,
        time_note: item.time_note,
        note: item.note,
        listing: {
          id: l?.id,
          title: l?.title,
          slug: l?.slug,
          locality: l?.locality,
          province: l?.province,
          lat: l?.lat ?? null,
          lng: l?.lng ?? null,
          cover: media[0]?.storage_path ?? null,
          category: l?.categories ?? null,
        },
      };
    });
  return { id: row.id, title: row.title, is_public: row.is_public, share_token: row.share_token, items };
}

/** Ruta compartida por link. La función de la base solo la entrega a quien tiene el token. */
export async function getTripByToken(token: string): Promise<TripDetail | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_shared_trip", { p_token: token });
  if (error) console.error("getTripByToken", error.message);
  if (!data) return null;
  const trip: any = data;

  // Las publicaciones que ya no están publicadas no vuelven: se muestran como "no disponible".
  const ids = [...new Set(trip.items.map((i: any) => i.listing_id))];
  const { data: listings } = ids.length
    ? await supabase
        .from("listings")
        .select(`id, title, slug, locality, province, lat, lng,
          categories(name, slug),
          listing_media(storage_path, is_cover, sort_order)`)
        .in("id", ids)
    : { data: [] };
  const byId = new Map<string, any>((listings ?? []).map((l: any) => [l.id, l]));

  const items: TripItem[] = trip.items.map((item: any) => {
    const l = byId.get(item.listing_id);
    const media = [...(l?.listing_media ?? [])].sort(
      (a: any, b: any) => Number(b.is_cover) - Number(a.is_cover) || a.sort_order - b.sort_order,
    );
    return {
      id: item.id,
      day: item.day,
      position: item.position,
      time_note: item.time_note,
      note: item.note,
      listing: {
        id: l?.id,
        title: l?.title,
        slug: l?.slug,
        locality: l?.locality,
        province: l?.province,
        lat: l?.lat ?? null,
        lng: l?.lng ?? null,
        cover: media[0]?.storage_path ?? null,
        category: l?.categories ?? null,
      },
    };
  });
  return { id: trip.id, title: trip.title, is_public: trip.is_public, share_token: trip.share_token, items };
}
