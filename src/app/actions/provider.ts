"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { inArgentina } from "@/lib/geo";
import { attributeRows } from "@/lib/attribute-rows";
import { hasActivePlan, getMyVideoLimit } from "@/lib/provider-data";
import { notifyListingInReview, notifyNewProvider } from "@/lib/notify";

// Mail del prestador: una sola dirección válida y de largo razonable (si no, se descarta).
function cleanEmail(value: FormDataEntryValue | null): string | null {
  const v = String(value ?? "").trim().toLowerCase();
  return v.length <= 120 && /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(v) ? v : null;
}

function generateSlug(title: string): string {
  const base = title
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 50);
  const suffix = Math.random().toString(36).slice(2, 7);
  return `${base}-${suffix}`;
}

export async function upsertProvider(prevState: string | null, formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return "No estás autenticado.";

  const business_name = String(formData.get("business_name") ?? "").trim();
  if (!business_name) return "El nombre del negocio es obligatorio.";

  const fields = {
    business_name,
    description: String(formData.get("description") ?? "").trim() || null,
    province: String(formData.get("province") ?? "").trim() || null,
    locality: String(formData.get("locality") ?? "").trim() || null,
    whatsapp: String(formData.get("whatsapp") ?? "").trim() || null,
    instagram: String(formData.get("instagram") ?? "").trim() || null,
    facebook: String(formData.get("facebook") ?? "").trim() || null,
    website: String(formData.get("website") ?? "").trim() || null,
    email: cleanEmail(formData.get("email")),
    phone: String(formData.get("phone") ?? "").trim() || null,
  };

  // Check if provider exists
  const { data: existing } = await supabase
    .from("providers")
    .select("id")
    .eq("owner_id", user.id)
    .maybeSingle();

  if (existing) {
    const { error } = await supabase.from("providers").update(fields).eq("id", existing.id);
    if (error) return "No pudimos guardar los cambios. Intentá de nuevo.";
  } else {
    const { error: insertError } = await supabase
      .from("providers")
      .insert({ ...fields, owner_id: user.id });
    if (insertError) return "No pudimos crear tu perfil. Intentá de nuevo.";

    // Upgrade role traveler → provider (allowed by trigger once providers row exists)
    await supabase.from("profiles").update({ role: "provider" }).eq("id", user.id);
    notifyNewProvider(user.id);
  }

  revalidatePath("/prestador", "layout");
  redirect("/prestador");
}

export type SaveListingError = {
  error: string;
  /** Viene cuando los datos ya se guardaron y falló un paso posterior: reintentar tiene que editar, no crear. */
  listingId?: string;
  photosSaved?: boolean;
  reason?: "publicaciones" | "fotos" | "otro";
};

// La publicación ya se guardó, pero falló un paso posterior (límite del plan, fotos, etc.).
// Los mensajes de límite de plan vienen en español desde la base y se muestran tal cual.
function partialSave(message: string, listingId: string, photosSaved = false): SaveListingError {
  console.error("saveListing:", message);
  const detalle = /plan/i.test(message) ? message : "Hubo un problema al completar la publicación.";
  const reason = /publicaciones activas/i.test(message) ? "publicaciones" : /fotos por/i.test(message) ? "fotos" : "otro";
  revalidatePath("/", "layout");
  return { error: `${detalle.replace(/\.$/, "")}. Los datos quedaron guardados.`, listingId, photosSaved, reason };
}

/** Devuelve null si se guardó todo. La navegación la hace el formulario. */
export async function saveListing(formData: FormData): Promise<SaveListingError | null> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "No estás autenticado." };

  const { data: provider } = await supabase
    .from("providers")
    .select("id")
    .eq("owner_id", user.id)
    .maybeSingle();
  if (!provider) return { error: "Primero completá tu perfil de prestador." };

  const listingId = String(formData.get("listing_id") ?? "").trim() || null;
  const title = String(formData.get("title") ?? "").trim();
  const category_id = String(formData.get("category_id") ?? "").trim();
  const province = String(formData.get("province") ?? "").trim();
  const locality = String(formData.get("locality") ?? "").trim();
  const price_from = Number(formData.get("price_from") ?? 0);

  if (!title) return { error: "El título es obligatorio." };
  if (!category_id) return { error: "Elegí una categoría." };
  if (!province || !locality) return { error: "Provincia y localidad son obligatorias." };
  if (!price_from || price_from < 0) return { error: "El precio es obligatorio." };

  const latText = String(formData.get("lat") ?? "");
  const lngText = String(formData.get("lng") ?? "");
  const coords = latText && lngText ? { lat: Number(latText), lng: Number(lngText) } : null;
  if (coords && !inArgentina(coords)) return { error: "La ubicación del mapa tiene que estar en Argentina." };

  const listingFields: Record<string, unknown> = {
    provider_id: provider.id,
    category_id,
    destination_id: String(formData.get("destination_id") ?? "") || null,
    address: String(formData.get("address") ?? "").trim() || null,
    lat: coords?.lat ?? null,
    lng: coords?.lng ?? null,
    title,
    province,
    locality,
    description: String(formData.get("description") ?? "").trim() || null,
    price_from,
    price_unit: String(formData.get("price_unit") ?? "other"),
    video_url: String(formData.get("video_url") ?? "").trim() || null,
  };
  // Sin video en el plan no se agrega uno nuevo (el que ya tenía se conserva y se puede ver, no cambiar).
  const maxVideos = await getMyVideoLimit(provider.id);
  if (maxVideos < 1) {
    delete listingFields.video_url;
  } else {
    const extras = [...new Set(formData.getAll("extra_video_url").map((v) => String(v).trim()).filter(Boolean))];
    const total = (listingFields.video_url ? 1 : 0) + extras.length;
    if (total > maxVideos) {
      return { error: `Tu plan permite hasta ${maxVideos} video${maxVideos === 1 ? "" : "s"} por publicación.` };
    }
    listingFields.extra_video_urls = extras;
  }

  let savedListingId = listingId;

  if (listingId) {
    const { error } = await supabase
      .from("listings")
      .update(listingFields)
      .eq("id", listingId)
      .eq("provider_id", provider.id);
    if (error) {
      console.error("saveListing update:", error.message);
      return { error: "No pudimos guardar la publicación. Intentá de nuevo." };
    }
  } else {
    const slug = generateSlug(title);
    const { data: newListing, error } = await supabase
      .from("listings")
      .insert({ ...listingFields, slug, status: "draft" })
      .select("id")
      .single();
    if (error || !newListing) {
      console.error("saveListing insert:", error?.message);
      return { error: "No pudimos crear la publicación. Intentá de nuevo." };
    }
    savedListingId = newListing.id as string;
  }
  const id = savedListingId!;

  // Detalles de la categoría (campos attr_[clave]). La misma clave ("tipo", "servicios") existe en
  // varias categorías, así que se buscan solo las de la elegida, y se reemplaza todo lo anterior.
  const { data: attrDefs, error: attrError } = await supabase
    .from("attributes")
    .select("id, key, type, options")
    .eq("category_id", category_id);
  if (attrError) return partialSave(attrError.message, id);

  const { data: previous, error: previousError } = await supabase
    .from("listing_attribute_values")
    .select("attribute_id, value")
    .eq("listing_id", id);
  if (previousError) return partialSave(previousError.message, id);
  const saved = new Map<string, unknown>((previous ?? []).map((v) => [v.attribute_id, v.value]));

  const { error: clearError } = await supabase.from("listing_attribute_values").delete().eq("listing_id", id);
  if (clearError) return partialSave(clearError.message, id);

  const toInsert = attributeRows(formData, attrDefs ?? [], saved).map((row) => ({ ...row, listing_id: id }));
  if (toInsert.length) {
    const { error } = await supabase.from("listing_attribute_values").insert(toInsert);
    if (error) return partialSave(error.message, id);
  }

  // Fotos nuevas, ya subidas desde el navegador a la carpeta del prestador.
  const mediaPaths = formData
    .getAll("media_path")
    .map(String)
    .filter((path) => new RegExp(`^${provider.id}/[A-Za-z0-9._-]+\\.(?:jpe?g|png|webp)$`, "i").test(path));
  if (mediaPaths.length && savedListingId) {
    // Van al final de las que ya están; solo hay portada nueva si no había ninguna.
    const { data: current } = await supabase
      .from("listing_media")
      .select("sort_order, is_cover")
      .eq("listing_id", savedListingId);
    const start = Math.max(-1, ...(current ?? []).map((m) => m.sort_order)) + 1;
    const hasCover = (current ?? []).some((m) => m.is_cover);
    const mediaRows = mediaPaths.map((storage_path, i) => ({
      listing_id: savedListingId,
      storage_path,
      sort_order: start + i,
      is_cover: !hasCover && i === 0,
    }));
    const { error } = await supabase.from("listing_media").insert(mediaRows);
    if (error) return partialSave(error.message, id);
  }

  // Set status to in_review when submitting
  const submit = String(formData.get("submit_action") ?? "");
  if (submit === "publicar" && savedListingId) {
    // Una publicada no se despublica al guardar cambios, y una que ya está en revisión no cambia
    // (así no se avisa dos veces). Solo se avisa si la base la dejó "en revisión".
    const { data: submitted, error } = await supabase
      .from("listings")
      .update({ status: "in_review" })
      .eq("id", savedListingId)
      .eq("provider_id", provider.id)
      .not("status", "in", "(published,in_review)")
      .select("status")
      .maybeSingle();
    if (error) return partialSave(error.message, id, mediaPaths.length > 0);
    if (submitted?.status === "in_review") notifyListingInReview(savedListingId);
  }

  revalidatePath("/", "layout");
  return null;
}

export type ListingActionResult = { error?: string; message?: string };

async function myProvider() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase
    .from("providers")
    .select("id")
    .eq("owner_id", user.id)
    .maybeSingle();
  return data ? { supabase, providerId: data.id as string } : null;
}

const STALE = "La publicación cambió. Actualizá la página y probá de nuevo.";

/** Borra la publicación y sus fotos. No se puede deshacer. */
export async function deleteListing(listingId: string): Promise<ListingActionResult> {
  const failed = { error: "No pudimos borrar la publicación. Probá de nuevo." };
  const own = await myProvider();
  if (!own) return failed;
  const { supabase, providerId } = own;

  // Las rutas de las fotos se leen antes: las filas se borran junto con la publicación.
  const { data: media, error: mediaError } = await supabase
    .from("listing_media")
    .select("storage_path")
    .eq("listing_id", listingId);
  if (mediaError) {
    console.error("deleteListing media:", mediaError.message);
    return failed;
  }

  const { data: deleted, error } = await supabase
    .from("listings")
    .delete()
    .eq("id", listingId)
    .eq("provider_id", providerId)
    .select("id");
  if (error || !deleted.length) {
    console.error("deleteListing:", error?.message ?? "no se borró ninguna fila");
    return failed;
  }

  const paths = media.map((m) => m.storage_path as string).filter((path) => path.startsWith(`${providerId}/`));
  if (paths.length) {
    // La publicación ya no existe: si esto falla solo quedan archivos sueltos.
    const { error: storageError } = await supabase.storage.from("listing-media").remove(paths);
    if (storageError) console.error("deleteListing storage:", storageError.message);
  }

  revalidatePath("/", "layout");
  return {};
}

/** Saca del sitio una publicación publicada, sin borrarla. */
export async function pauseListing(listingId: string): Promise<ListingActionResult> {
  const failed = { error: "No pudimos pausar la publicación. Probá de nuevo." };
  const own = await myProvider();
  if (!own) return failed;

  const { data, error } = await own.supabase
    .from("listings")
    // paused_by_owner: al renovar el plan no se vuelve a publicar sola.
    .update({ status: "paused", paused_by_owner: true })
    .eq("id", listingId)
    .eq("provider_id", own.providerId)
    .eq("status", "published")
    .select("status")
    .maybeSingle();
  if (error) {
    console.error("pauseListing:", error.message);
    return failed;
  }

  revalidatePath("/", "layout");
  if (!data) return { error: STALE };
  return { message: "Pausada: ya no se ve en el sitio." };
}

/** Vuelve a publicar una pausada. La base decide si sale directo o pasa antes por revisión. */
export async function republishListing(listingId: string): Promise<ListingActionResult> {
  const failed = { error: "No pudimos volver a publicarla. Probá de nuevo." };
  const own = await myProvider();
  if (!own) return failed;
  if (!(await hasActivePlan(own.providerId))) {
    return { error: "Para volver a publicarla necesitás un plan vigente." };
  }

  const { data, error } = await own.supabase
    .from("listings")
    .update({ status: "published" })
    .eq("id", listingId)
    .eq("provider_id", own.providerId)
    .eq("status", "paused")
    .select("status")
    .maybeSingle();
  if (error) {
    console.error("republishListing:", error.message);
    // El límite del plan viene en español desde la base.
    if (/publicaciones activas/i.test(error.message)) {
      return { error: `${error.message}. Pausá otra o mejorá tu plan.` };
    }
    return failed;
  }

  revalidatePath("/", "layout");
  if (!data) return { error: STALE };
  if (data.status === "published") return { message: "Listo: ya se ve en el sitio." };
  if (data.status === "in_review") {
    notifyListingInReview(listingId);
    return { message: "La enviamos a revisión. Se va a ver en el sitio cuando el equipo de Vivitravels la apruebe." };
  }
  return failed;
}
