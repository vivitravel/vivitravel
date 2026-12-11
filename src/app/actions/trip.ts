"use server";

import { revalidatePath } from "next/cache";
import { redirect, RedirectType } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { moveStop, renumber, setStopDay, sortStops } from "@/lib/trip-order";

export type TripEditResult = { error?: string };

const SAVE_FAILED = "No pudimos guardar el cambio. Probá de nuevo.";

async function authedClient() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("No autenticado");
  return { supabase, userId: user.id };
}

export async function createTrip(title: string): Promise<string> {
  const { supabase, userId } = await authedClient();
  const { data, error } = await supabase
    .from("trips")
    .insert({ title: title.trim() || "Mi ruta", user_id: userId })
    .select("id")
    .single();
  if (error) throw new Error(error.message);
  revalidatePath("/viajero/mi-ruta");
  return data.id;
}

export async function renameTrip(tripId: string, title: string): Promise<TripEditResult> {
  const { supabase } = await authedClient();
  const { data, error } = await supabase
    .from("trips")
    .update({ title: String(title).trim().slice(0, 80) || "Mi ruta" })
    .eq("id", tripId)
    .select("id");
  if (error || !data?.length) return { error: SAVE_FAILED };
  revalidatePath("/viajero/mi-ruta", "layout");
  return {};
}

/** Con `leave` vuelve a la lista de rutas (para cuando se borra desde adentro de la ruta). */
export async function deleteTrip(tripId: string, { leave = false } = {}): Promise<TripEditResult> {
  const { supabase } = await authedClient();
  const { data, error } = await supabase.from("trips").delete().eq("id", tripId).select("id");
  const failed = { error: "No pudimos eliminar la ruta. Probá de nuevo." };
  if (error) return failed;
  revalidatePath("/viajero/mi-ruta");
  // Sin filas borradas no hubo error, pero tampoco se eliminó nada.
  if (!data.length) return failed;
  if (leave) redirect("/viajero/mi-ruta", RedirectType.replace);
  return {};
}

export async function toggleTripPublic(tripId: string, isPublic: boolean) {
  const { supabase } = await authedClient();
  await supabase.from("trips").update({ is_public: isPublic }).eq("id", tripId);
  revalidatePath(`/viajero/mi-ruta/${tripId}`);
}

export async function addToTrip(tripId: string, listingId: string, day: number) {
  const { supabase } = await authedClient();
  // Calculate next position in that day
  const { data: existing } = await supabase
    .from("trip_items")
    .select("position")
    .eq("trip_id", tripId)
    .eq("day", day)
    .order("position", { ascending: false })
    .limit(1);
  const position = existing?.[0]?.position != null ? existing[0].position + 1 : 0;
  const { error } = await supabase.from("trip_items").insert({ trip_id: tripId, listing_id: listingId, day, position });
  if (error) throw new Error(error.message);
  revalidatePath(`/viajero/mi-ruta/${tripId}`);
}

export type AddToTripResult = { tripId: string } | { error: "login_required" | "failed" };

/**
 * Para el botón "Agregar a mi ruta": suma la publicación a una ruta (o crea una nueva si
 * tripId es null). Devuelve el error en vez de lanzarlo, así la ficha no se rompe.
 */
export async function addListingToTrip(tripId: string | null, listingId: string): Promise<AddToTripResult> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "login_required" };

  let newTripId: string | null = null;
  try {
    const id = tripId ?? (newTripId = await createTrip("Mi ruta"));
    // La parada nueva va al final del último día de la ruta.
    const { data: last } = await supabase
      .from("trip_items")
      .select("day")
      .eq("trip_id", id)
      .order("day", { ascending: false })
      .limit(1);
    await addToTrip(id, listingId, last?.[0]?.day ?? 1);
    return { tripId: id };
  } catch (error) {
    console.error("addListingToTrip", error);
    if (newTripId) await deleteTrip(newTripId); // no dejar una ruta vacía
    return { error: "failed" };
  }
}

/** La parada cambió o ya no existe: se refresca la pantalla y se avisa. */
function stale(): TripEditResult {
  revalidatePath("/viajero/mi-ruta", "layout");
  return { error: "Esa parada ya no está en la ruta. Actualizamos la lista." };
}

const ITEM_COLUMNS = "id, trip_id, listing_id, day, position, time_note, note";

type TripClient = Awaited<ReturnType<typeof createClient>>;

async function tripItems(supabase: TripClient, tripId: string) {
  const { data, error } = await supabase.from("trip_items").select(ITEM_COLUMNS).eq("trip_id", tripId);
  if (error) throw new Error(error.message);
  return data;
}

/**
 * Guarda días y posiciones en una sola operación: la restricción única
 * (ruta, día, posición) se controla al final, así se pueden intercambiar lugares.
 */
async function saveOrder(supabase: TripClient, items: Awaited<ReturnType<typeof tripItems>>) {
  if (!items.length) return;
  const { error } = await supabase.from("trip_items").upsert(items, { onConflict: "id" });
  if (error) throw new Error(error.message);
}

/** Mueve una parada: un lugar arriba o abajo, o a otro día. */
export async function arrangeTripItem(
  tripId: string,
  itemId: string,
  change: { move: -1 | 1 } | { day: number },
): Promise<TripEditResult> {
  const { supabase } = await authedClient();
  try {
    const items = await tripItems(supabase, tripId);
    if (!items.some((i) => i.id === itemId)) return stale();

    let next;
    if ("move" in change) {
      next = moveStop(items, itemId, change.move === -1 ? -1 : 1);
    } else {
      const maxDay = Math.max(...items.map((i) => i.day));
      const day = Math.min(Math.max(Math.trunc(change.day) || 1, 1), maxDay + 1);
      next = setStopDay(items, itemId, day);
    }
    await saveOrder(supabase, next);
  } catch (error) {
    console.error("arrangeTripItem", error);
    return { error: SAVE_FAILED };
  }
  revalidatePath("/viajero/mi-ruta", "layout");
  return {};
}

export async function removeFromTrip(itemId: string): Promise<TripEditResult> {
  const { supabase } = await authedClient();
  const { data, error } = await supabase.from("trip_items").delete().eq("id", itemId).select("trip_id");
  if (error) return { error: SAVE_FAILED };
  if (!data.length) {
    // Ya la habían quitado: alcanza con refrescar.
    revalidatePath("/viajero/mi-ruta", "layout");
    return {};
  }
  try {
    // Si un día quedó vacío, los siguientes se corren para no dejar huecos.
    await saveOrder(supabase, renumber(sortStops(await tripItems(supabase, data[0].trip_id))));
  } catch (orderError) {
    console.error("removeFromTrip", orderError);
  }
  revalidatePath("/viajero/mi-ruta", "layout");
  return {};
}

/** Horario y nota de una parada (los dos opcionales). */
export async function updateTripItem(
  itemId: string,
  fields: { time_note: string; note: string },
): Promise<TripEditResult> {
  const { supabase } = await authedClient();
  const { data, error } = await supabase
    .from("trip_items")
    .update({
      time_note: String(fields.time_note).trim().slice(0, 40) || null,
      note: String(fields.note).trim().slice(0, 500) || null,
    })
    .eq("id", itemId)
    .select("id");
  if (error) return { error: SAVE_FAILED };
  if (!data.length) return stale();
  revalidatePath("/viajero/mi-ruta", "layout");
  return {};
}
