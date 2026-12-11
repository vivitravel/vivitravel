"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendApprovalEmail, sendRejectionEmail } from "@/lib/email";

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
async function notifyProvider(
  supabase: ReturnType<typeof createAdminClient>,
  listingId: string,
  status: string,
  rejectionReason?: string,
) {
  if (status !== "published" && status !== "rejected") return;
  const { data: listing } = await supabase
    .from("listings")
    .select("title, slug, providers(email, owner_id)")
    .eq("id", listingId)
    .maybeSingle();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const provider = listing ? (listing as any).providers : null;
  // El mail de contacto del perfil es opcional: si no está, va al de la cuenta.
  let email: string | null = provider?.email ?? null;
  if (!email && provider?.owner_id) {
    const { data: owner } = await supabase.auth.admin.getUserById(provider.owner_id);
    email = owner.user?.email ?? null;
  }
  if (!listing || !email) return;

  if (status === "published") {
    await sendApprovalEmail({ to: email, listingTitle: listing.title, listingSlug: listing.slug }).catch(console.error);
  } else if (rejectionReason) {
    await sendRejectionEmail({ to: email, listingTitle: listing.title, reason: rejectionReason }).catch(console.error);
  }
}

export async function setListingStatus(
  listingId: string,
  status: string,
  rejectionReason?: string,
) {
  await requireAdmin();
  const supabase = createAdminClient();
  // El motivo queda guardado; al cambiar a otro estado se limpia
  const { error } = await supabase
    .from("listings")
    .update({
      status,
      rejection_reason: status === "rejected" ? (rejectionReason ?? null) : null,
      // Pausada por el admin: el prestador no puede volver a publicarla sin revisión.
      ...(status === "paused" ? { needs_review: true } : {}),
    })
    .eq("id", listingId);
  if (error) throw new Error(error.message);

  await notifyProvider(supabase, listingId, status, rejectionReason);

  revalidatePath("/admin/publicaciones");
  revalidatePath(`/admin/publicaciones/${listingId}`);
  revalidatePath("/admin");
}

export async function setListingFeatured(listingId: string, featured: boolean) {
  await requireAdmin();
  const supabase = createAdminClient();
  const { error } = await supabase.from("listings").update({ featured }).eq("id", listingId);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/publicaciones");
}

export async function deleteListingAdmin(listingId: string) {
  await requireAdmin();
  const supabase = createAdminClient();
  const { error } = await supabase.from("listings").delete().eq("id", listingId);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/publicaciones");
  revalidatePath("/admin");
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

  if (statusChanged) await notifyProvider(supabase, listingId, String(fields.status));
  revalidatePath("/admin/publicaciones");
  redirect(`/admin/publicaciones/${listingId}/editar?guardado=1`);
}

// Cambia el estado de varias publicaciones a la vez (checkboxes de la lista del admin).
export async function bulkSetListingStatus(formData: FormData) {
  await requireAdmin();
  const ids = formData.getAll("ids").map(String).filter(Boolean);
  const status = String(formData.get("bulk_status") ?? "");
  const back = String(formData.get("back") ?? "/admin/publicaciones");
  if (ids.length && ["published", "draft", "paused"].includes(status)) {
    const supabase = createAdminClient();
    const { error } = await supabase
      .from("listings")
      .update({ status, ...(status === "paused" ? { needs_review: true } : {}) })
      .in("id", ids);
    if (error) throw new Error(error.message);
  }
  revalidatePath("/admin/publicaciones");
  revalidatePath("/admin");
  redirect(back.startsWith("/admin/publicaciones") ? back : "/admin/publicaciones");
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

// ── Sitio (portada, contacto, redes y datos fiscales) ─────────

const SITE_KEYS = [
  "hero_title",
  "hero_subtitle",
  "contact_email",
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
  const rows = SITE_KEYS.map((key) => {
    let value = String(formData.get(key) ?? "").trim();
    if (key === "whatsapp_number") value = value.replace(/\D/g, "");
    return { key, value };
  });
  const { error } = await supabase.from("site_settings").upsert(rows, { onConflict: "key" });
  if (error) throw new Error(error.message);
  updateTag("site-settings");
  revalidatePath("/", "layout");
  redirect("/admin/sitio?guardado=1");
}
