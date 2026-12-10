"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "@/app/actions/subscriptions";

// Ejes temáticos (Naturaleza, Aventura...). Con la sesión del usuario: RLS solo deja al admin.
async function adminSession() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: perfil } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  return perfil?.role === "admin" ? supabase : null;
}

const NOT_ADMIN: FormState = { ok: false, message: "Tu sesión no tiene permisos de administrador. Volvé a ingresar." };

function refresh() {
  updateTag("tags");
  revalidatePath("/", "layout");
}

export async function saveTag(_prev: FormState, formData: FormData): Promise<FormState> {
  const supabase = await adminSession();
  if (!supabase) return NOT_ADMIN;

  const id = String(formData.get("id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return { ok: false, message: "Escribí el nombre." };
  const slug = name.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

  let error;
  if (id) {
    ({ error } = await supabase.from("tags").update({ name }).eq("id", id));
  } else {
    const { count } = await supabase.from("tags").select("id", { count: "exact", head: true });
    ({ error } = await supabase.from("tags").insert({ name, slug, sort_order: (count ?? 0) + 1 }));
  }
  if (error) {
    console.error("saveTag:", error.message);
    return { ok: false, message: error.code === "23505" ? "Ya existe un eje con ese nombre." : "No pudimos guardarlo." };
  }
  refresh();
  return { ok: true, message: id ? "Cambios guardados." : "Eje agregado." };
}

export async function removeTag(_prev: FormState, formData: FormData): Promise<FormState> {
  const supabase = await adminSession();
  if (!supabase) return NOT_ADMIN;
  const { error } = await supabase.from("tags").delete().eq("id", String(formData.get("id") ?? ""));
  if (error) {
    console.error("removeTag:", error.message);
    return { ok: false, message: "No pudimos eliminarlo." };
  }
  refresh();
  return { ok: true, message: "Eje eliminado." };
}

/** Reemplaza los ejes de una publicación por los marcados. */
export async function setListingTags(_prev: FormState, formData: FormData): Promise<FormState> {
  const supabase = await adminSession();
  if (!supabase) return NOT_ADMIN;
  const listingId = String(formData.get("listing_id") ?? "");
  const tagIds = formData.getAll("tags").map(String).filter(Boolean);

  // Primero se agregan los nuevos y después se quitan los desmarcados: si algo falla, no se pierde nada.
  if (tagIds.length) {
    const { error } = await supabase
      .from("listing_tags")
      .upsert(tagIds.map((tag_id) => ({ listing_id: listingId, tag_id })), { onConflict: "listing_id,tag_id", ignoreDuplicates: true });
    if (error) {
      console.error("setListingTags:", error.message);
      return { ok: false, message: "No pudimos guardar los ejes." };
    }
  }
  let remove = supabase.from("listing_tags").delete().eq("listing_id", listingId);
  if (tagIds.length) remove = remove.not("tag_id", "in", `(${tagIds.join(",")})`);
  const { error } = await remove;
  if (error) {
    console.error("setListingTags:", error.message);
    return { ok: false, message: "No pudimos quitar los ejes desmarcados." };
  }
  revalidatePath(`/admin/publicaciones/${listingId}`);
  revalidatePath("/", "layout");
  return { ok: true, message: "Ejes guardados." };
}

/** Acción en lote de la lista de publicaciones: suma un eje a todas las marcadas. */
export async function bulkAddTag(formData: FormData) {
  const supabase = await adminSession();
  if (!supabase) redirect("/login");
  const ids = formData.getAll("ids").map(String).filter(Boolean);
  const tagId = String(formData.get("tag_id") ?? "");
  const back = String(formData.get("back") ?? "/admin/publicaciones");
  if (ids.length && tagId) {
    const { error } = await supabase
      .from("listing_tags")
      .upsert(ids.map((listing_id) => ({ listing_id, tag_id: tagId })), { onConflict: "listing_id,tag_id", ignoreDuplicates: true });
    if (error) throw new Error(error.message);
  }
  revalidatePath("/", "layout");
  redirect(back.startsWith("/admin/publicaciones") ? back : "/admin/publicaciones");
}
