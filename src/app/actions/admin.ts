"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendApprovalEmail, sendRejectionEmail } from "@/lib/email";
import { resolveProviderEmail } from "@/lib/provider-mail";
import { fiscalUrl } from "@/lib/format";
import { SITE_TEXT_DEFAULTS } from "@/lib/types";

async function requireAdmin() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("No autenticado");
  const { data: p } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (p?.role !== "admin") throw new Error("No autorizado");
  return user;
}

// ── Publicaciones ──────────────────────────────────────────────

// Avisa al prestador que su publicación se aprobó o se rechazó. Si el mail falla, no frena nada.
// Devuelve true si el mail salió, false si no se pudo mandar y null si no correspondía mandar ninguno.
async function notifyProvider(
  supabase: ReturnType<typeof createAdminClient>,
  listingId: string,
  status: string,
  rejectionReason?: string,
): Promise<boolean | null> {
  if (status !== "published" && status !== "rejected") return null;
  const { data: listing } = await supabase
    .from("listings")
    .select("title, slug, providers(email, owner_id)")
    .eq("id", listingId)
    .maybeSingle();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const provider = listing ? (listing as any).providers : null;
  // Publicación editorial (sin prestador): no hay a quién avisar.
  if (!listing || !provider) return null;
  const email = await resolveProviderEmail(supabase, provider);
  if (!email) return false;

  let send;
  if (status === "published") {
    send = sendApprovalEmail({ to: email, listingTitle: listing.title, listingSlug: listing.slug });
  } else if (rejectionReason) {
    send = sendRejectionEmail({ to: email, listingTitle: listing.title, reason: rejectionReason });
  } else {
    return null;
  }
  try {
    const { error } = await send;
    if (error) console.error("notifyProvider:", error.message);
    return !error;
  } catch (e) {
    console.error("notifyProvider:", e);
    return false;
  }
}

/** `warning`: salió bien pero el admin tiene que hacer algo. */
type ListingResult = { ok: boolean; message: string; warning?: boolean };

const STATUS_NAME: Record<string, string> = {
  draft: "como borrador",
  in_review: "en revisión",
  published: "publicada",
  paused: "pausada",
  rejected: "rechazada",
};

export async function setListingStatus(
  listingId: string,
  status: "published" | "paused" | "rejected",
  rejectionReason?: string,
): Promise<ListingResult> {
  await requireAdmin();
  const supabase = createAdminClient();
  const failed = { ok: false, message: "No pudimos hacer el cambio. Probá de nuevo." };
  if (!["published", "paused", "rejected"].includes(status)) return failed;
  const reason = rejectionReason?.trim();
  if (status === "rejected" && !reason) return { ok: false, message: "Escribí el motivo del rechazo." };

  const { data: current, error: readError } = await supabase
    .from("listings")
    .select("is_editorial, providers(owner_id)")
    .eq("id", listingId)
    .maybeSingle();
  if (readError || !current) {
    console.error("setListingStatus:", readError?.message ?? "no existe la publicación");
    return failed;
  }
  if (status === "rejected" && current.is_editorial) {
    return { ok: false, message: "Las publicaciones gratuitas no se rechazan: podés pausarla o eliminarla." };
  }

  // La base deja pausado lo de una cuenta suspendida: mejor avisar antes de tocar nada.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const ownerId = (current as any).providers?.owner_id;
  if (status === "published" && ownerId) {
    const { data: owner } = await supabase.from("profiles").select("suspended_at").eq("id", ownerId).maybeSingle();
    if (owner?.suspended_at) {
      return { ok: false, message: "No se puede publicar porque la cuenta del prestador está suspendida. Reactivala desde Usuarios." };
    }
  }

  // El motivo queda guardado; al cambiar a otro estado se limpia
  const { data: updated, error } = await supabase
    .from("listings")
    .update({
      status,
      rejection_reason: status === "rejected" ? reason : null,
      // Pausada por el admin: el prestador no puede volver a publicarla sin revisión.
      ...(status === "paused" ? { needs_review: true } : {}),
    })
    .eq("id", listingId)
    // La base puede cambiar el estado: se informa el que quedó.
    .select("status")
    .maybeSingle();
  if (error || !updated) {
    console.error("setListingStatus:", error?.message ?? "no se actualizó ninguna fila");
    return failed;
  }

  revalidatePath("/", "layout");
  if (updated.status !== status) {
    return { ok: false, message: `No se pudo: la publicación quedó ${STATUS_NAME[updated.status] ?? updated.status}.` };
  }

  if (status === "paused") return { ok: true, message: "Pausada: ya no se ve en el sitio." };

  const done = status === "published" ? "Listo: ya se ve en el sitio." : "Rechazada: no se ve en el sitio.";
  if (current.is_editorial || !ownerId) return { ok: true, message: done };
  const mailed = await notifyProvider(supabase, listingId, status, reason);
  return {
    ok: true,
    warning: mailed !== true,
    message: `${done} ${mailed === true ? "Le avisamos al prestador por mail." : "No pudimos mandarle el mail al prestador: avisale vos."}`,
  };
}

export async function setListingFeatured(listingId: string, featured: boolean): Promise<ListingResult> {
  await requireAdmin();
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("listings")
    .update({ featured })
    .eq("id", listingId)
    .select("featured")
    .maybeSingle();
  if (error || !data) {
    console.error("setListingFeatured:", error?.message ?? "no se actualizó ninguna fila");
    return { ok: false, message: "No pudimos cambiar el destacado. Probá de nuevo." };
  }
  revalidatePath("/", "layout");
  // Las publicaciones de una cuenta suspendida no se pueden destacar.
  if (data.featured !== featured) {
    return { ok: false, message: "No se pudo destacar: la cuenta del prestador está suspendida." };
  }
  return { ok: true, message: featured ? "Marcada como destacada." : "Ya no está destacada." };
}

/** Con `goToList` vuelve a la lista: la pantalla de la publicación borrada ya no existe. */
export async function deleteListingAdmin(listingId: string, goToList = false): Promise<ListingResult> {
  await requireAdmin();
  const supabase = createAdminClient();
  const { error } = await supabase.from("listings").delete().eq("id", listingId);
  if (error) {
    console.error("deleteListingAdmin:", error.message);
    return { ok: false, message: "No pudimos eliminar la publicación. Probá de nuevo." };
  }
  revalidatePath("/", "layout");
  if (goToList) redirect("/admin/publicaciones");
  return { ok: true, message: "Publicación eliminada." };
}

export async function createEditorialListing(formData: FormData) {
  await requireAdmin();
  const supabase = createAdminClient();

  const categoryId = formData.get("category_id") as string;
  const destinationId = formData.get("destination_id") as string || null;
  const title = formData.get("title") as string;
  const province = formData.get("province") as string;
  const locality = formData.get("locality") as string;
  const description = formData.get("description") as string || null;
  const address = formData.get("address") as string || null;
  const lat = formData.get("lat") ? Number(formData.get("lat")) : null;
  const lng = formData.get("lng") ? Number(formData.get("lng")) : null;
  const official_url = formData.get("official_url") as string || null;
  const hours = formData.get("hours") as string || null;
  const how_to_get_there = formData.get("how_to_get_there") as string || null;
  const video_url = formData.get("video_url") as string || null;
  const status = formData.get("status") as string || "draft";

  const slug = title.toLowerCase()
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

  const { data, error } = await supabase.from("listings").insert({
    is_editorial: true,
    category_id: categoryId,
    destination_id: destinationId,
    title,
    slug: `${slug}-${Date.now().toString(36)}`,
    province,
    locality,
    description,
    address,
    lat,
    lng,
    official_url,
    hours,
    how_to_get_there,
    video_url,
    status,
    provider_id: null,
    price_from: null,
    price_unit: null,
  }).select("id").single();

  if (error) throw new Error(error.message);
  redirect(`/admin/publicaciones`);
}

export async function updateListing(listingId: string, formData: FormData) {
  await requireAdmin();
  const supabase = createAdminClient();

  const fields: Record<string, unknown> = {};
  for (const key of ["title", "description", "address", "province", "locality", "official_url", "hours", "how_to_get_there", "video_url", "status"]) {
    const v = formData.get(key);
    if (v !== null) fields[key] = v || null;
  }
  const extraVideos = formData.get("extra_video_urls");
  if (extraVideos !== null) {
    fields.extra_video_urls = [...new Set(String(extraVideos).split(/\s+/).map((v) => v.trim()).filter(Boolean))];
  }
  const lat = formData.get("lat");
  const lng = formData.get("lng");
  if (lat !== null) fields.lat = lat ? Number(lat) : null;
  if (lng !== null) fields.lng = lng ? Number(lng) : null;
  const categoryId = formData.get("category_id");
  if (categoryId) fields.category_id = categoryId;
  const destinationId = formData.get("destination_id");
  fields.destination_id = destinationId || null;
  const priceFrom = formData.get("price_from");
  if (priceFrom !== null) fields.price_from = priceFrom ? Number(priceFrom) : null;
  const priceUnit = formData.get("price_unit");
  if (priceUnit !== null) fields.price_unit = priceUnit || null;

  const { data: current } = await supabase
    .from("listings")
    .select("status, category_id")
    .eq("id", listingId)
    .maybeSingle();
  const statusChanged = typeof fields.status === "string" && fields.status !== current?.status;
  if (statusChanged) {
    fields.rejection_reason = null;
    if (fields.status === "paused") fields.needs_review = true;
  }

  const { error } = await supabase.from("listings").update(fields).eq("id", listingId);
  if (error) throw new Error(error.message);

  // Al cambiar de categoría se van los detalles de la anterior ("Tipo de alojamiento" en un bar).
  if (categoryId && current && categoryId !== current.category_id) {
    const { data: own } = await supabase.from("attributes").select("id").eq("category_id", String(categoryId));
    let stale = supabase.from("listing_attribute_values").delete().eq("listing_id", listingId);
    if (own?.length) stale = stale.not("attribute_id", "in", `(${own.map((a) => a.id).join(",")})`);
    const { error: staleError } = await stale;
    if (staleError) throw new Error(staleError.message);
  }

  const mailed = statusChanged ? await notifyProvider(supabase, listingId, String(fields.status)) : null;
  revalidatePath("/admin/publicaciones");
  redirect(`/admin/publicaciones/${listingId}/editar?guardado=1${mailed === false ? "&sinmail=1" : ""}`);
}

// Cambia el estado de varias publicaciones a la vez (checkboxes de la lista del admin).
export async function bulkSetListingStatus(formData: FormData) {
  await requireAdmin();
  const ids = formData.getAll("ids").map(String).filter(Boolean);
  const status = String(formData.get("bulk_status") ?? "");
  const back = String(formData.get("back") ?? "/admin/publicaciones");
  let skipped = 0;
  let mailFailed = 0;
  if (ids.length && ["published", "draft", "paused"].includes(status)) {
    const supabase = createAdminClient();
    let target = ids;
    let toNotify: string[] = [];
    if (status === "published") {
      // Un borrador de un prestador es algo que todavía no envió a revisión: publicarlo
      // en tanda lo aprobaría sin que él lo pida ni se le avise. Se saltea.
      const { data: rows, error: readError } = await supabase.from("listings").select("id, status, provider_id").in("id", ids);
      if (readError) throw new Error(readError.message);
      toNotify = (rows ?? []).filter((r) => r.provider_id && r.status !== "draft" && r.status !== "published").map((r) => r.id);
      const unsent = new Set((rows ?? []).filter((r) => r.provider_id && r.status === "draft").map((r) => r.id));
      skipped = unsent.size;
      target = ids.filter((id) => !unsent.has(id));
    }
    if (target.length) {
      const { error } = await supabase
        .from("listings")
        .update({ status, ...(status === "paused" ? { needs_review: true } : {}), ...(status === "published" ? { rejection_reason: null } : {}) })
        .in("id", target);
      if (error) throw new Error(error.message);
      // Mismo mail de "aprobada" que al publicar de a una: solo a prestadores a los que se les aprueba algo en revisión o pausado.
      const sent = await Promise.all(toNotify.map((id) => notifyProvider(supabase, id, "published")));
      mailFailed = sent.filter((ok) => ok === false).length;
    }
  }
  revalidatePath("/admin/publicaciones");
  revalidatePath("/admin");
  const dest = back.startsWith("/admin/publicaciones") ? back : "/admin/publicaciones";
  const extra = [skipped ? `omitidas=${skipped}` : "", mailFailed ? `sinmail=${mailFailed}` : ""].filter(Boolean).join("&");
  redirect(extra ? `${dest}${dest.includes("?") ? "&" : "?"}${extra}` : dest);
}

// ── Fotos de publicaciones (editoriales) ──────────────────────

export async function addListingMedia(listingId: string, paths: string[], altText: string) {
  await requireAdmin();
  const supabase = createAdminClient();
  const { data: current } = await supabase
    .from("listing_media")
    .select("sort_order, is_cover")
    .eq("listing_id", listingId);
  const start = Math.max(-1, ...(current ?? []).map((m) => m.sort_order)) + 1;
  const hasCover = (current ?? []).some((m) => m.is_cover);
  const rows = paths.map((storage_path, i) => ({
    listing_id: listingId,
    storage_path,
    sort_order: start + i,
    is_cover: !hasCover && i === 0,
    alt_text: altText,
  }));
  const { error } = await supabase.from("listing_media").insert(rows);
  if (error) throw new Error(error.message);
  revalidatePath(`/admin/publicaciones/${listingId}/editar`);
}

export async function deleteListingMedia(mediaId: string) {
  await requireAdmin();
  const supabase = createAdminClient();
  const { data: media } = await supabase
    .from("listing_media")
    .select("listing_id, storage_path, is_cover")
    .eq("id", mediaId)
    .single();
  if (!media) return;
  await supabase.from("listing_media").delete().eq("id", mediaId);
  await supabase.storage.from("listing-media").remove([media.storage_path]);
  if (media.is_cover) {
    const { data: next } = await supabase
      .from("listing_media")
      .select("id")
      .eq("listing_id", media.listing_id)
      .order("sort_order")
      .limit(1)
      .maybeSingle();
    if (next) await supabase.from("listing_media").update({ is_cover: true }).eq("id", next.id);
  }
  revalidatePath(`/admin/publicaciones/${media.listing_id}/editar`);
}

export async function setListingCover(mediaId: string) {
  await requireAdmin();
  const supabase = createAdminClient();
  const { data: media } = await supabase.from("listing_media").select("listing_id").eq("id", mediaId).single();
  if (!media) return;
  await supabase.from("listing_media").update({ is_cover: false }).eq("listing_id", media.listing_id);
  await supabase.from("listing_media").update({ is_cover: true, sort_order: -1 }).eq("id", mediaId);
  revalidatePath(`/admin/publicaciones/${media.listing_id}/editar`);
}

// ── Prestadores ────────────────────────────────────────────────

export async function approveProvider(providerId: string) {
  await requireAdmin();
  const supabase = createAdminClient();
  const { error } = await supabase.from("providers").update({ approved: true }).eq("id", providerId);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/prestadores");
  revalidatePath("/admin");
}

// ── Usuarios ───────────────────────────────────────────────────

export async function setUserRole(
  _prev: { ok: boolean; message: string } | null,
  formData: FormData,
) {
  const me = await requireAdmin();
  const userId = String(formData.get("user_id") ?? "");
  const role = String(formData.get("role") ?? "");
  if (userId === me.id) return { ok: false, message: "No podés cambiar tu propio rol." };
  if (!["traveler", "provider", "admin"].includes(role)) return { ok: false, message: "Rol no válido." };

  const supabase = createAdminClient();
  const { error } = await supabase.from("profiles").update({ role }).eq("id", userId);
  if (error) {
    console.error("setUserRole:", error.message);
    const known = /Primero reactivá|al menos un administrador/.test(error.message);
    return { ok: false, message: known ? error.message : "No pudimos cambiar el rol." };
  }
  revalidatePath("/admin/usuarios");
  return { ok: true, message: "Rol actualizado." };
}

// ── Sitio (textos, contacto, redes y datos fiscales) ──────────

// Además de estas, se guardan los textos de SITE_TEXT_DEFAULTS.
const SITE_KEYS = [
  "contact_email",
  "admin_notify_email",
  "whatsapp_number",
  "instagram_url",
  "facebook_url",
  "tiktok_url",
  "youtube_url",
  "legal_name",
  "cuit",
  "legal_address",
  "legal_updated",
  "afip_data_fiscal_url",
] as const;

export async function updateSiteSettings(formData: FormData) {
  await requireAdmin();
  const supabase = createAdminClient();
  // Solo se guarda lo que vino en el formulario: un campo ausente no pisa lo que ya está.
  const keys = [...SITE_KEYS, ...Object.keys(SITE_TEXT_DEFAULTS)].filter((key) => formData.has(key));
  const rows = keys.map((key) => {
    let value = String(formData.get(key) ?? "").trim();
    if (key === "whatsapp_number") value = value.replace(/\D/g, "");
    if (key === "afip_data_fiscal_url") value = fiscalUrl(value);
    return { key, value };
  });
  const { error } = await supabase.from("site_settings").upsert(rows, { onConflict: "key" });
  if (error) throw new Error(error.message);
  updateTag("site-settings");
  revalidatePath("/", "layout");
  redirect("/admin/sitio?guardado=1");
}
