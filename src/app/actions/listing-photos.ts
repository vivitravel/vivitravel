"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

/* Fotos que el prestador ya subió: ordenar y borrar. La primera siempre es la portada. */

export type PhotoResult = { error?: string };

const SAVE_FAILED = "No pudimos guardar el cambio. Probá de nuevo.";

async function ownListing(listingId: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase
    .from("listings")
    .select("id, provider_id, providers!inner(owner_id)")
    .eq("id", listingId)
    .eq("providers.owner_id", user.id)
    .maybeSingle();
  if (!data) return null;
  return { supabase, providerId: data.provider_id as string };
}

type Client = Awaited<ReturnType<typeof createClient>>;

async function photoIds(supabase: Client, listingId: string) {
  const { data, error } = await supabase
    .from("listing_media")
    .select("id")
    .eq("listing_id", listingId)
    .order("is_cover", { ascending: false })
    .order("sort_order");
  if (error) throw new Error(error.message);
  return data.map((row) => row.id as string);
}

async function saveOrder(supabase: Client, ids: string[]) {
  // De a una: un upsert pasaría por el control de "máximo de fotos" aunque no agregue nada.
  const results = await Promise.all(
    ids.map((id, i) => supabase.from("listing_media").update({ sort_order: i, is_cover: i === 0 }).eq("id", id)),
  );
  const failed = results.find((r) => r.error);
  if (failed?.error) throw new Error(failed.error.message);
}

// La portada también sale en las tarjetas del inicio, la búsqueda y los destinos.
function refresh() {
  revalidatePath("/", "layout");
}

/** Guarda el orden nuevo. `orderedIds` tiene que traer todas las fotos de la publicación. */
export async function arrangeListingPhotos(listingId: string, orderedIds: string[]): Promise<PhotoResult> {
  const own = await ownListing(listingId);
  if (!own) return { error: SAVE_FAILED };
  try {
    const current = await photoIds(own.supabase, listingId);
    const same =
      current.length === orderedIds.length &&
      new Set(orderedIds).size === orderedIds.length &&
      orderedIds.every((id) => current.includes(id));
    if (!same) {
      refresh();
      return { error: "Las fotos cambiaron. Actualizamos la lista." };
    }
    await saveOrder(own.supabase, orderedIds);
  } catch (error) {
    console.error("arrangeListingPhotos", error);
    return { error: SAVE_FAILED };
  }
  refresh();
  return {};
}

export async function removeListingPhoto(listingId: string, photoId: string): Promise<PhotoResult> {
  const own = await ownListing(listingId);
  if (!own) return { error: SAVE_FAILED };
  try {
    const { data, error } = await own.supabase
      .from("listing_media")
      .delete()
      .eq("id", photoId)
      .eq("listing_id", listingId)
      .select("storage_path");
    if (error) throw new Error(error.message);

    const path = data[0]?.storage_path as string | undefined;
    if (path?.startsWith(`${own.providerId}/`)) {
      const { error: storageError } = await own.supabase.storage.from("listing-media").remove([path]);
      if (storageError) console.error("removeListingPhoto storage", storageError.message);
    }
    await saveOrder(own.supabase, await photoIds(own.supabase, listingId));
  } catch (error) {
    console.error("removeListingPhoto", error);
    return { error: SAVE_FAILED };
  }
  refresh();
  return {};
}
